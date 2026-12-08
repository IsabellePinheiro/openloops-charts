# Changelog

All notable changes to this package are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-08

### Added

- `chartTool` and `createChartTool()`: a `render_chart` tool for openloops agents that draws bar, line and pie charts as SVG.
- A plain-text summary with every chart, so the model answers from real numbers.
- `onRender` option to store charts outside the conversation and return a reference to the model.
- `openloops-charts/render` entry point with no openloops import.
- Input validation with error messages the model can act on.
