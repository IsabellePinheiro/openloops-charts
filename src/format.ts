const XML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

/** Labels come from the model, which may have read them from untrusted pages. Escape everything. */
export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => XML_ESCAPES[ch]!)
}

export function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`
}

const plain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

/** Short form for axis ticks: 12,500 becomes 12.5K. */
export function formatNumber(n: number): string {
  return Math.abs(n) >= 10_000 ? compact.format(n) : plain.format(n)
}

/** Full form for anything the model reads, so it never has to guess a rounded number. */
export function formatExact(n: number): string {
  return plain.format(n)
}

/** Rounds away float noise such as 0.30000000000000004 in coordinates and ticks. */
export function round(n: number, digits = 2): number {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

/** Small deterministic hash, used to give each SVG unique element ids. */
export function hash(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}
