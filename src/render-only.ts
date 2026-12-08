// Entry point without the openloops import, for code that only needs to draw charts
// (for example a frontend that re-renders a chart from a stored spec).
export { renderChart, PALETTE } from './render.ts'
export { summarize } from './summary.ts'
export { validateSpec, ChartInputError, LIMITS } from './validate.ts'
export type { ChartSpec, ChartType, Series, RenderOptions, RenderedChart } from './types.ts'
