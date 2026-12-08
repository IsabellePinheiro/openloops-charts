// Renders the charts shown in the README: npm run examples
import { writeFileSync } from 'node:fs'
import { renderChart, type ChartSpec } from '../src/render-only.ts'

const examples: Record<string, ChartSpec> = {
  bar: {
    type: 'bar',
    title: 'Agent runs per plan',
    labels: ['Free', 'Starter', 'Team', 'Enterprise'],
    series: [
      { name: 'October', values: [1240, 3180, 5420, 2210] },
      { name: 'November', values: [1490, 3620, 6870, 2950] },
    ],
    yLabel: 'Runs',
  },
  line: {
    type: 'line',
    title: 'Daily LLM cost',
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    series: [{ name: 'Cost (USD)', values: [42.1, 47.8, 51.3, 49.9, 58.2, 31.4, 28.7] }],
    yLabel: 'USD',
  },
  pie: {
    type: 'pie',
    title: 'Tool calls by tool',
    labels: ['fetch_url', 'web_search', 'render_chart', 'send_slack_message'],
    series: [{ name: 'Calls', values: [512, 341, 198, 74] }],
  },
}

for (const [name, spec] of Object.entries(examples)) {
  const chart = renderChart(spec)
  writeFileSync(new URL(`./${name}.svg`, import.meta.url), chart.svg)
  console.log(`${name}.svg  ${chart.summary}`)
}
