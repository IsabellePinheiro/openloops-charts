import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { Tool } from 'openloops/tools'
import { chartTool, createChartHandler, type ChartToolParams } from '../src/index.ts'

const call: ChartToolParams = {
  type: 'line',
  title: 'Signups',
  labels: ['Mon', 'Tue', 'Wed'],
  series: [{ name: 'Signups', values: [4, 9, 7] }],
  actor: { id: 'user-1' },
  sessionId: 'session-1',
  answerId: 'answer-1',
} as unknown as ChartToolParams

describe('chartTool', () => {
  it('is an openloops Tool', () => {
    assert.ok(chartTool instanceof Tool)
  })
})

describe('createChartHandler', () => {
  it('returns the summary and the SVG by default', async () => {
    const { data } = await createChartHandler()(call)
    assert.match(data.summary, /^Line chart "Signups"/)
    assert.match(data.svg!, /^<svg/)
  })

  it('hands the chart to onRender and returns its reference instead of the SVG', async () => {
    let seenContext: unknown
    const handler = createChartHandler({
      onRender: async (chart, context) => {
        seenContext = context
        assert.match(chart.svg, /^<svg/)
        return { chartId: 'chart-42' }
      },
    })
    const { data } = await handler(call)
    assert.equal(data.chartId, 'chart-42')
    assert.equal(data.svg, undefined)
    assert.equal((seenContext as { sessionId: string }).sessionId, 'session-1')
  })

  it('passes size options to the renderer', async () => {
    const handler = createChartHandler({ width: 800, height: 300 })
    const { data } = await handler(call)
    assert.match(data.svg!, /viewBox="0 0 800 300"/)
  })

  it('does not pass BaseParams into the chart', async () => {
    const { data } = await createChartHandler()(call)
    assert.doesNotMatch(data.svg!, /session-1|user-1/)
  })
})
