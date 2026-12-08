import { formatExact as formatNumber } from './format.ts'
import type { ChartSpec } from './types.ts'

function percent(part: number, total: number): string {
  return `${Math.round((part / total) * 100)}%`
}

function describeSeries(spec: ChartSpec, values: number[]): string {
  let minIdx = 0
  let maxIdx = 0
  values.forEach((v, i) => {
    if (v < values[minIdx]!) minIdx = i
    if (v > values[maxIdx]!) maxIdx = i
  })
  const total = values.reduce((a, b) => a + b, 0)
  const parts = [
    `highest ${formatNumber(values[maxIdx]!)} (${spec.labels[maxIdx]})`,
    `lowest ${formatNumber(values[minIdx]!)} (${spec.labels[minIdx]})`,
    `total ${formatNumber(total)}`,
  ]

  if (spec.type === 'line' && values.length > 1) {
    const first = values[0]!
    const last = values[values.length - 1]!
    const change = first === 0 ? '' : ` (${last >= first ? '+' : ''}${Math.round(((last - first) / Math.abs(first)) * 100)}%)`
    parts.push(`from ${formatNumber(first)} to ${formatNumber(last)}${change}`)
  }
  return parts.join(', ')
}

/**
 * The model can't see the SVG, so this text is what it reads back. It should let the model
 * talk about the chart without inventing numbers.
 */
export function summarize(spec: ChartSpec): string {
  if (spec.type === 'pie') {
    const values = spec.series[0]!.values
    const total = values.reduce((a, b) => a + b, 0)
    const slices = spec.labels
      .map((label, i) => ({ label, value: values[i]! }))
      .sort((a, b) => b.value - a.value)
      .map((s) => `${s.label} ${percent(s.value, total)} (${formatNumber(s.value)})`)
    return `Pie chart "${spec.title}" of ${spec.series[0]!.name}, total ${formatNumber(total)}: ${slices.join('; ')}.`
  }

  const kind = spec.type === 'bar' ? 'Bar chart' : 'Line chart'
  const n = spec.labels.length
  const range = n > 1 ? ` from ${spec.labels[0]} to ${spec.labels[n - 1]}` : ` (${spec.labels[0]})`
  const head = `${kind} "${spec.title}" with ${n} ${n === 1 ? 'category' : 'categories'}${range}.`
  const body = spec.series.map((s) => `${s.name}: ${describeSeries(spec, s.values)}.`)
  return [head, ...body].join(' ')
}
