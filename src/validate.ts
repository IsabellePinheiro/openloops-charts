import type { ChartSpec } from './types.ts'

export const LIMITS = {
  maxLabels: 100,
  maxSeries: 8,
  maxPieSlices: 8,
  maxTextLength: 120,
} as const

/** Thrown when a chart spec can't be drawn. The message is written so the model can fix its call. */
export class ChartInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ChartInputError'
  }
}

function fail(message: string): never {
  throw new ChartInputError(message)
}

function checkText(value: unknown, field: string, required: boolean): void {
  if (value === undefined && !required) return
  if (typeof value !== 'string') fail(`${field} must be a string.`)
  if (required && value.trim() === '') fail(`${field} must not be empty.`)
  if (value.length > LIMITS.maxTextLength) {
    fail(`${field} is longer than ${LIMITS.maxTextLength} characters. Shorten it.`)
  }
}

/**
 * Checks everything the JSON schema can't express: matching lengths, finite numbers and
 * chart-specific rules. The harness already checks types and required fields, but
 * `renderChart` is also public, so it validates on its own.
 */
export function validateSpec(spec: ChartSpec): void {
  if (spec === null || typeof spec !== 'object') fail('The chart spec must be an object.')
  if (!['bar', 'line', 'pie'].includes(spec.type)) fail('type must be "bar", "line" or "pie".')
  checkText(spec.title, 'title', true)
  checkText(spec.xLabel, 'xLabel', false)
  checkText(spec.yLabel, 'yLabel', false)

  if (!Array.isArray(spec.labels) || spec.labels.length === 0) fail('labels must have at least one item.')
  if (spec.labels.length > LIMITS.maxLabels) {
    fail(`labels has ${spec.labels.length} items; the limit is ${LIMITS.maxLabels}. Aggregate the data first.`)
  }
  spec.labels.forEach((label, i) => checkText(label, `labels[${i}]`, false))

  if (!Array.isArray(spec.series) || spec.series.length === 0) fail('series must have at least one item.')
  if (spec.series.length > LIMITS.maxSeries) {
    fail(`series has ${spec.series.length} items; the limit is ${LIMITS.maxSeries}.`)
  }

  spec.series.forEach((s, i) => {
    checkText(s?.name, `series[${i}].name`, true)
    if (!Array.isArray(s.values)) fail(`series[${i}].values must be an array of numbers.`)
    if (s.values.length !== spec.labels.length) {
      fail(
        `series[${i}] ("${s.name}") has ${s.values.length} values but there are ` +
          `${spec.labels.length} labels. Give one value per label.`,
      )
    }
    s.values.forEach((v, j) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        fail(`series[${i}].values[${j}] must be a finite number.`)
      }
    })
  })

  if (spec.type === 'pie') {
    if (spec.series.length !== 1) fail('A pie chart takes exactly one series. Use a bar chart to compare several.')
    if (spec.labels.length > LIMITS.maxPieSlices) {
      fail(`A pie chart with ${spec.labels.length} slices is hard to read; the limit is ${LIMITS.maxPieSlices}. Use a bar chart.`)
    }
    const values = spec.series[0]!.values
    if (values.some((v) => v < 0)) fail('Pie chart values must not be negative. Use a bar chart.')
    if (values.reduce((a, b) => a + b, 0) === 0) fail('Pie chart values add up to 0, so there is nothing to draw.')
  }
}
