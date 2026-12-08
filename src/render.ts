import { escapeXml, formatNumber, hash, round, truncate } from './format.ts'
import { linear, niceDomain } from './scale.ts'
import { summarize } from './summary.ts'
import type { ChartSpec, RenderedChart, RenderOptions } from './types.ts'
import { validateSpec } from './validate.ts'

/** Okabe–Ito palette: distinguishable with the common forms of colour blindness. */
export const PALETTE = ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#56B4E9', '#D55E00', '#F0E442', '#000000']

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
const TEXT = '#1f2937'
const MUTED = '#6b7280'
const GRID = '#e5e7eb'
const CHAR_WIDTH = 7 // rough width of one 12px character, used for layout only

interface Frame {
  left: number
  right: number
  top: number
  bottom: number
}

function text(x: number, y: number, content: string, attrs = ''): string {
  return `<text x="${round(x)}" y="${round(y)}" ${attrs}>${escapeXml(content)}</text>`
}

function legend(names: string[], y: number, left: number): string {
  let x = left
  return names
    .map((name, i) => {
      const label = truncate(name, 24)
      const item =
        `<rect x="${round(x)}" y="${round(y - 9)}" width="10" height="10" rx="2" fill="${PALETTE[i]}"/>` +
        text(x + 15, y, label, `font-size="12" fill="${TEXT}"`)
      x += 30 + label.length * CHAR_WIDTH
      return item
    })
    .join('')
}

function cartesian(spec: ChartSpec, width: number, height: number): string {
  const showLegend = spec.series.length > 1
  const frame: Frame = {
    top: 48,
    left: spec.yLabel ? 72 : 56,
    right: width - 20,
    bottom: height - 36 - (spec.xLabel ? 20 : 0) - (showLegend ? 24 : 0),
  }
  const plotWidth = frame.right - frame.left
  const n = spec.labels.length

  const domain = niceDomain(spec.series.flatMap((s) => s.values))
  const y = linear(domain, frame.bottom, frame.top)
  const parts: string[] = []

  // Grid and value axis.
  for (const tick of domain.ticks) {
    const ty = round(y(tick))
    const stroke = tick === 0 && domain.min < 0 ? MUTED : GRID
    parts.push(`<line x1="${frame.left}" x2="${frame.right}" y1="${ty}" y2="${ty}" stroke="${stroke}"/>`)
    parts.push(text(frame.left - 8, ty + 4, formatNumber(tick), `font-size="11" fill="${MUTED}" text-anchor="end"`))
  }

  // Category axis: skip labels when they would overlap.
  const band = plotWidth / n
  // Lines keep an inset so the first and last points and labels aren't cut at the edges.
  const inset = 20
  const xCenter = (i: number) =>
    spec.type === 'bar'
      ? frame.left + band * (i + 0.5)
      : n === 1
        ? frame.left + plotWidth / 2
        : frame.left + inset + (i * (plotWidth - 2 * inset)) / (n - 1)
  const longest = Math.min(12, Math.max(...spec.labels.map((l) => l.length)))
  const every = Math.max(1, Math.ceil(((longest * CHAR_WIDTH + 8) * n) / plotWidth))
  spec.labels.forEach((label, i) => {
    if (i % every !== 0) return
    parts.push(text(xCenter(i), frame.bottom + 18, truncate(label, 12), `font-size="11" fill="${MUTED}" text-anchor="middle"`))
  })

  if (spec.type === 'bar') {
    const groupWidth = band * 0.8
    const barWidth = groupWidth / spec.series.length
    const zero = y(0)
    spec.series.forEach((s, si) => {
      s.values.forEach((v, i) => {
        const x = frame.left + band * i + (band - groupWidth) / 2 + barWidth * si
        const top = Math.min(y(v), zero)
        const h = Math.abs(y(v) - zero)
        parts.push(
          `<rect x="${round(x)}" y="${round(top)}" width="${round(Math.max(barWidth - 1, 1))}" height="${round(h)}" fill="${PALETTE[si]}">` +
            `<title>${escapeXml(`${s.name} · ${spec.labels[i]}: ${formatNumber(v)}`)}</title></rect>`,
        )
      })
    })
  } else {
    spec.series.forEach((s, si) => {
      const points = s.values.map((v, i) => `${round(xCenter(i))},${round(y(v))}`).join(' ')
      parts.push(`<polyline points="${points}" fill="none" stroke="${PALETTE[si]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`)
      if (n <= 40) {
        s.values.forEach((v, i) => {
          parts.push(
            `<circle cx="${round(xCenter(i))}" cy="${round(y(v))}" r="3.5" fill="${PALETTE[si]}">` +
              `<title>${escapeXml(`${s.name} · ${spec.labels[i]}: ${formatNumber(v)}`)}</title></circle>`,
          )
        })
      }
    })
  }

  // Axis titles and legend.
  if (spec.xLabel) {
    parts.push(text(frame.left + plotWidth / 2, frame.bottom + 38, spec.xLabel, `font-size="12" fill="${TEXT}" text-anchor="middle"`))
  }
  if (spec.yLabel) {
    const cy = (frame.top + frame.bottom) / 2
    parts.push(text(16, cy, spec.yLabel, `font-size="12" fill="${TEXT}" text-anchor="middle" transform="rotate(-90 16 ${round(cy)})"`))
  }
  if (showLegend) parts.push(legend(spec.series.map((s) => s.name), height - 14, frame.left))

  return parts.join('')
}

function pie(spec: ChartSpec, width: number, height: number): string {
  const values = spec.series[0]!.values
  const total = values.reduce((a, b) => a + b, 0)
  const top = 48
  const cx = width * 0.32
  const cy = top + (height - top) / 2 - 8
  const r = Math.min(width * 0.28, (height - top) / 2 - 16)
  const parts: string[] = []

  let angle = -Math.PI / 2
  values.forEach((v, i) => {
    if (v === 0) return
    const label = escapeXml(`${spec.labels[i]}: ${formatNumber(v)} (${Math.round((v / total) * 100)}%)`)
    if (v === total) {
      parts.push(`<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r)}" fill="${PALETTE[i]}"><title>${label}</title></circle>`)
      return
    }
    const end = angle + (v / total) * Math.PI * 2
    const large = end - angle > Math.PI ? 1 : 0
    const p = (a: number) => `${round(cx + r * Math.cos(a))} ${round(cy + r * Math.sin(a))}`
    parts.push(
      `<path d="M ${round(cx)} ${round(cy)} L ${p(angle)} A ${round(r)} ${round(r)} 0 ${large} 1 ${p(end)} Z" ` +
        `fill="${PALETTE[i]}" stroke="#ffffff" stroke-width="1.5"><title>${label}</title></path>`,
    )
    angle = end
  })

  // Legend with percentages, so the chart still works without hovering.
  const lx = width * 0.64
  const rowHeight = 22
  const ly = cy - ((values.length - 1) * rowHeight) / 2
  spec.labels.forEach((name, i) => {
    const y = ly + i * rowHeight
    parts.push(`<rect x="${round(lx)}" y="${round(y - 9)}" width="10" height="10" rx="2" fill="${PALETTE[i]}"/>`)
    parts.push(text(lx + 16, y, `${truncate(name, 20)} · ${Math.round((values[i]! / total) * 100)}%`, `font-size="12" fill="${TEXT}"`))
  })
  return parts.join('')
}

/** Draws a chart as a standalone SVG string. Has no dependencies and runs anywhere JavaScript runs. */
export function renderChart(spec: ChartSpec, options: RenderOptions = {}): RenderedChart {
  validateSpec(spec)
  const width = Math.min(Math.max(options.width ?? 640, 240), 2000)
  const height = Math.min(Math.max(options.height ?? 400, 200), 2000)

  const summary = summarize(spec)
  const id = `olc-${hash(JSON.stringify(spec))}`
  const body = spec.type === 'pie' ? pie(spec, width, height) : cartesian(spec, width, height)

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" ` +
    `role="img" aria-labelledby="${id}-title ${id}-desc" font-family="${FONT}">` +
    `<title id="${id}-title">${escapeXml(spec.title)}</title>` +
    `<desc id="${id}-desc">${escapeXml(summary)}</desc>` +
    `<rect width="${width}" height="${height}" fill="#ffffff"/>` +
    text(20, 28, truncate(spec.title, Math.floor((width - 40) / 9)), `font-size="16" font-weight="600" fill="${TEXT}"`) +
    body +
    `</svg>`

  return { svg, summary, width, height }
}
