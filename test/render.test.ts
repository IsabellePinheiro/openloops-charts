import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { ChartInputError, renderChart, type ChartSpec } from '../src/render-only.ts'
import { niceDomain } from '../src/scale.ts'

const revenue: ChartSpec = {
  type: 'bar',
  title: 'Revenue by month',
  labels: ['Jan', 'Feb', 'Mar'],
  series: [{ name: 'Revenue', values: [10, 30, 20] }],
}

describe('renderChart', () => {
  it('draws one bar per value', () => {
    const { svg } = renderChart(revenue)
    assert.equal(svg.match(/<rect x=/g)?.length, 3)
    assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/)
  })

  it('draws grouped bars and a legend for several series', () => {
    const { svg } = renderChart({
      ...revenue,
      series: [
        { name: 'Revenue', values: [10, 30, 20] },
        { name: 'Costs', values: [5, 12, 18] },
      ],
    })
    // 6 bars + 2 legend swatches
    assert.equal(svg.match(/<rect x=/g)?.length, 8)
    assert.match(svg, />Costs</)
  })

  it('handles negative values with bars on both sides of zero', () => {
    const { svg } = renderChart({ ...revenue, series: [{ name: 'Profit', values: [-10, 5, 20] }] })
    assert.match(svg, />-10</)
  })

  it('draws a line chart with points', () => {
    const { svg } = renderChart({ ...revenue, type: 'line' })
    assert.equal(svg.match(/<polyline/g)?.length, 1)
    assert.equal(svg.match(/<circle/g)?.length, 3)
  })

  it('draws a pie chart, including a single 100% slice', () => {
    const pie = renderChart({ ...revenue, type: 'pie' })
    assert.equal(pie.svg.match(/<path/g)?.length, 3)

    const whole = renderChart({ ...revenue, type: 'pie', series: [{ name: 'Revenue', values: [0, 7, 0] }] })
    assert.equal(whole.svg.match(/<circle/g)?.length, 1)
  })

  it('escapes text so labels cannot inject markup', () => {
    const { svg } = renderChart({
      ...revenue,
      title: '<script>alert(1)</script>',
      labels: ['a & b', '"quoted"', "it's"],
    })
    assert.doesNotMatch(svg, /<script/)
    assert.match(svg, /&lt;script&gt;/)
    assert.match(svg, /a &amp; b/)
  })

  it('is accessible: role, title and description', () => {
    const { svg, summary } = renderChart(revenue)
    assert.match(svg, /role="img"/)
    assert.match(svg, /<title id="olc-[a-z0-9]+-title">Revenue by month<\/title>/)
    // The summary quotes the title, so it appears escaped inside <desc>.
    assert.ok(svg.includes(`>${summary.replaceAll('"', '&quot;')}</desc>`))
  })

  it('is deterministic', () => {
    assert.equal(renderChart(revenue).svg, renderChart(revenue).svg)
  })

  it('clamps the size', () => {
    const chart = renderChart(revenue, { width: 10, height: 99_999 })
    assert.equal(chart.width, 240)
    assert.equal(chart.height, 2000)
  })
})

describe('summary', () => {
  it('gives the model the numbers it needs', () => {
    const { summary } = renderChart(revenue)
    assert.equal(
      summary,
      'Bar chart "Revenue by month" with 3 categories from Jan to Mar. ' +
        'Revenue: highest 30 (Feb), lowest 10 (Jan), total 60.',
    )
  })

  it('describes the trend of a line chart', () => {
    const { summary } = renderChart({ ...revenue, type: 'line' })
    assert.match(summary, /from 10 to 20 \(\+100%\)/)
  })

  it('lists pie slices from largest to smallest', () => {
    const { summary } = renderChart({ ...revenue, type: 'pie' })
    assert.match(summary, /Feb 50% \(30\); Mar 33% \(20\); Jan 17% \(10\)/)
  })
})

describe('validation', () => {
  const bad: Array<[string, Partial<ChartSpec>, RegExp]> = [
    ['mismatched lengths', { series: [{ name: 'R', values: [1, 2] }] }, /has 2 values but there are 3 labels/],
    ['NaN', { series: [{ name: 'R', values: [1, Number.NaN, 3] }] }, /finite number/],
    ['empty title', { title: ' ' }, /title must not be empty/],
    ['unknown type', { type: 'radar' as never }, /type must be/],
    ['pie with two series', { type: 'pie', series: [{ name: 'A', values: [1, 2, 3] }, { name: 'B', values: [1, 2, 3] }] }, /exactly one series/],
    ['negative pie', { type: 'pie', series: [{ name: 'A', values: [1, -2, 3] }] }, /must not be negative/],
    ['empty pie', { type: 'pie', series: [{ name: 'A', values: [0, 0, 0] }] }, /add up to 0/],
  ]

  for (const [name, patch, message] of bad) {
    it(`rejects ${name} with a message the model can act on`, () => {
      assert.throws(() => renderChart({ ...revenue, ...patch }), (err: unknown) => {
        assert.ok(err instanceof ChartInputError)
        assert.match(err.message, message)
        return true
      })
    })
  }
})

describe('niceDomain', () => {
  it('starts at zero and ends on a round number', () => {
    assert.deepEqual(niceDomain([3, 47]), { min: 0, max: 50, ticks: [0, 10, 20, 30, 40, 50] })
  })

  it('covers negative values', () => {
    const d = niceDomain([-12, 8])
    assert.ok(d.min <= -12 && d.max >= 8 && d.ticks.includes(0))
  })

  it('does not divide by zero when every value is 0', () => {
    assert.deepEqual(niceDomain([0, 0]).max > 0, true)
  })
})
