import { round } from './format.ts'

export interface Domain {
  min: number
  max: number
  ticks: number[]
}

function niceStep(range: number, count: number): number {
  const raw = range / count
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const normalized = raw / magnitude
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
  return nice * magnitude
}

/**
 * A value axis that always includes 0 (bars must start at zero to be honest)
 * and ends on round numbers.
 */
export function niceDomain(values: number[], tickCount = 5): Domain {
  let min = Math.min(0, ...values)
  let max = Math.max(0, ...values)
  if (min === max) max = 1

  const step = niceStep(max - min, tickCount)
  min = Math.floor(min / step) * step
  max = Math.ceil(max / step) * step

  const ticks: number[] = []
  for (let t = min; t <= max + step / 2; t += step) ticks.push(round(t, 10))
  return { min: round(min, 10), max: round(max, 10), ticks }
}

export function linear(domain: Domain, from: number, to: number): (v: number) => number {
  return (v) => from + ((v - domain.min) / (domain.max - domain.min)) * (to - from)
}
