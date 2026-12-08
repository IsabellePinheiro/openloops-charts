import { Tool, type BaseParams } from 'openloops/tools'
import { renderChart } from './render.ts'
import type { ChartSpec, RenderedChart, RenderOptions } from './types.ts'
import { LIMITS } from './validate.ts'

export interface ChartToolOptions extends RenderOptions {
  /** Tool name the model sees. Defaults to `render_chart`. */
  name?: string
  /**
   * Called with every chart the agent draws. Use it to store the SVG somewhere your
   * interface can show it (a chat attachment, object storage, your database) and return a
   * small reference such as `{ chartId }` or `{ url }`. The reference goes back to the model
   * instead of the SVG, which keeps several kilobytes of markup out of the context window.
   * `context` holds the per-call `actor`, `sessionId` and `answerId`, so storage can be
   * scoped to the right tenant.
   */
  onRender?: (
    chart: RenderedChart,
    context: BaseParams,
  ) => Promise<Record<string, unknown> | void> | Record<string, unknown> | void
}

export type ChartToolParams = BaseParams & ChartSpec

export interface ChartToolOutput {
  data: { summary: string; svg?: string } & Record<string, unknown>
}

const DESCRIPTION =
  'Draws a bar, line or pie chart from data you already have and returns it as an SVG image ' +
  'with a text summary. Use bar to compare categories, line for values over time, and pie ' +
  'only for parts of one whole (one series, up to 8 slices, no negative values). ' +
  'Give one value per label in every series. Answer the user from the returned summary; ' +
  'do not invent numbers that are not in it.'

/** The schema type openloops expects, read from the Tool constructor so it stays in sync. */
type InputSchema = ConstructorParameters<typeof Tool>[0]['parameters']

export const chartParameters: InputSchema = {
  type: 'object',
  properties: {
    type: { type: 'string', enum: ['bar', 'line', 'pie'], description: 'Kind of chart.' },
    title: { type: 'string', description: 'Short title shown above the chart.' },
    labels: {
      type: 'array',
      items: { type: 'string' },
      description: `Categories on the x axis, or slice names for a pie chart. At most ${LIMITS.maxLabels}.`,
    },
    series: {
      type: 'array',
      description: `One or more data series (exactly one for pie). At most ${LIMITS.maxSeries}.`,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Series name for the legend, e.g. "Revenue".' },
          values: { type: 'array', items: { type: 'number' }, description: 'One number per label, in label order.' },
        },
        required: ['name', 'values'],
      },
    },
    xLabel: { type: 'string', description: 'Optional x axis title.' },
    yLabel: { type: 'string', description: 'Optional y axis title, e.g. the unit.' },
  },
  required: ['type', 'title', 'labels', 'series'],
}

/** The handler on its own, exported so it can be tested without an agent. */
export function createChartHandler(options: ChartToolOptions = {}) {
  return async (params: ChartToolParams): Promise<ChartToolOutput> => {
    const { type, title, labels, series, xLabel, yLabel } = params
    const chart = renderChart({ type, title, labels, series, xLabel, yLabel }, options)

    if (!options.onRender) return { data: { summary: chart.summary, svg: chart.svg } }

    const reference = await options.onRender(chart, params)
    return { data: { summary: chart.summary, ...(reference ?? {}) } }
  }
}

/** Builds a chart tool with your own options. */
export function createChartTool(options: ChartToolOptions = {}): Tool {
  return new Tool({
    name: options.name ?? 'render_chart',
    description: DESCRIPTION,
    destructive: false,
    parameters: chartParameters,
    handler: createChartHandler(options),
  })
}

/** Ready-made tool with default options. The SVG is returned to the model in `data.svg`. */
export const chartTool = createChartTool()
