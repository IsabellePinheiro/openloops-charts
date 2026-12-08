export type ChartType = 'bar' | 'line' | 'pie'

export interface Series {
  /** Shown in the legend and in the text summary. */
  name: string
  /** One value per label, in the same order as `labels`. */
  values: number[]
}

export interface ChartSpec {
  type: ChartType
  title: string
  /** Categories on the x axis (bar, line) or slice names (pie). */
  labels: string[]
  /** Bar and line charts accept several series. Pie charts use exactly one. */
  series: Series[]
  xLabel?: string
  yLabel?: string
}

export interface RenderOptions {
  width?: number
  height?: number
}

export interface RenderedChart {
  /** Self-contained, accessible SVG markup. Safe to inline: all text is escaped. */
  svg: string
  /** Plain-text description of the chart, written for the model and for screen readers. */
  summary: string
  width: number
  height: number
}
