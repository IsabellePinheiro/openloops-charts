# openloops-charts

[![CI](https://github.com/IsabellePinheiro/openloops-charts/actions/workflows/ci.yml/badge.svg)](https://github.com/IsabellePinheiro/openloops-charts/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/openloops-charts)](https://www.npmjs.com/package/openloops-charts)
[![license](https://img.shields.io/npm/l/openloops-charts)](./LICENSE)

A chart tool for [openloops](https://github.com/jbarcosdev/openloops) agents. The agent passes data it already has and gets back a bar, line or pie chart as an accessible SVG, plus a plain-text summary it can read.

![Bar chart example](https://raw.githubusercontent.com/IsabellePinheiro/openloops-charts/main/examples/bar.svg)

- **No dependencies.** The SVG is built as a string, so it runs in Node, edge runtimes and the browser.
- **Made for the model.** The model can't see images, so every chart comes with a summary of the real numbers (highest, lowest, totals, trend, pie shares). The model answers from that summary instead of guessing.
- **Errors the model can fix.** Bad input, such as a series with fewer values than labels, raises an error that says exactly what to change.
- **Safe to inline.** Labels often come from web pages or user input, so all text is escaped. A label like `<script>` stays text.
- **Accessible.** Every chart has `role="img"`, a `<title>`, a `<desc>` holding the summary, and tooltips on each bar, point and slice. The palette (Okabe–Ito) is readable with common forms of colour blindness.
- **Keeps SVG out of the context window.** With `onRender`, you store the chart where your interface can show it, and the model only gets a small reference back.

## Install

```sh
npm install openloops openloops-charts
```

## Usage

```ts
import { Agent } from 'openloops/core'
import { AgiLoop } from 'openloops/loops'
import { chartTool } from 'openloops-charts'

const agent = new Agent({ loop: new AgiLoop() })
agent.addTool(chartTool)
```

The model can now call `render_chart`:

```json
{
  "type": "line",
  "title": "Daily LLM cost",
  "labels": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  "series": [{ "name": "Cost (USD)", "values": [42.1, 47.8, 51.3, 49.9, 58.2, 31.4, 28.7] }],
  "yLabel": "USD"
}
```

and gets back:

```js
{
  data: {
    summary: 'Line chart "Daily LLM cost" with 7 categories from Mon to Sun. Cost (USD): highest 58.2 (Fri), lowest 28.7 (Sun), total 309.4, from 42.1 to 28.7 (-32%).',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" ...'
  }
}
```

![Line chart example](https://raw.githubusercontent.com/IsabellePinheiro/openloops-charts/main/examples/line.svg)

### Store charts outside the conversation

An SVG is several kilobytes of markup the model doesn't need. In a real product, save the chart where your interface can show it and give the model a reference:

```ts
import { createChartTool } from 'openloops-charts'

agent.addTool(
  createChartTool({
    width: 720,
    height: 360,
    async onRender(chart, { actor, sessionId }) {
      const id = await charts.save({ owner: actor, sessionId, svg: chart.svg })
      return { chartId: id } // the model receives { summary, chartId }
    },
  }),
)
```

`onRender` receives the call's `BaseParams` (`actor`, `sessionId`, `answerId`), so you can save each chart for the right tenant.

### Without an agent

`openloops-charts/render` has no openloops import. You can use it to draw charts anywhere, for example to redraw a stored chart in the browser:

```ts
import { renderChart } from 'openloops-charts/render'

const { svg, summary } = renderChart({
  type: 'pie',
  title: 'Tool calls by tool',
  labels: ['fetch_url', 'web_search', 'render_chart', 'send_slack_message'],
  series: [{ name: 'Calls', values: [512, 341, 198, 74] }],
})
```

![Pie chart example](https://raw.githubusercontent.com/IsabellePinheiro/openloops-charts/main/examples/pie.svg)

## API

| Export | What it does |
| --- | --- |
| `chartTool` | Ready-made tool named `render_chart`, with default options. |
| `createChartTool(options)` | Builds a tool. Options: `name`, `width` (240–2000, default 640), `height` (200–2000, default 400), `onRender`. |
| `createChartHandler(options)` | The handler on its own, for tests or for wrapping in your own `Tool`. |
| `chartParameters` | The JSON schema the model sees. |
| `renderChart(spec, { width, height })` | Draws a chart. Returns `{ svg, summary, width, height }`. |
| `validateSpec(spec)` / `ChartInputError` | The checks `renderChart` runs, and the error it throws. |
| `LIMITS` | 100 labels, 8 series, 8 pie slices, 120 characters per text field. |

### Chart spec

| Field | Type | Notes |
| --- | --- | --- |
| `type` | `'bar' \| 'line' \| 'pie'` | Bars for comparing categories, lines for change over time, pie for parts of one whole. |
| `title` | `string` | Required. |
| `labels` | `string[]` | Categories on the x axis, or slice names. |
| `series` | `{ name: string, values: number[] }[]` | One value per label. A pie takes exactly one series, with no negative values. |
| `xLabel`, `yLabel` | `string` | Optional axis titles. |

The value axis always starts at zero, so bar heights can be compared honestly. Negative values are drawn below the zero line.

## Development

```sh
npm install
npm test           # node:test, no extra runner
npm run typecheck
npm run build
npm run examples   # regenerates the SVGs in examples/
```

Tests run the TypeScript source directly with Node's type stripping (Node 22.6 or later).

## Releases

Pushing a `v*` tag runs `.github/workflows/publish.yml`. It checks that the tag matches `package.json`, runs the checks, and publishes to npm from GitHub Actions with a [provenance statement](https://docs.npmjs.com/generating-provenance-statements). That statement links each version to the commit and workflow run that built it.

```sh
npm version patch
git push --follow-tags
```

## License

Apache-2.0, like openloops.
