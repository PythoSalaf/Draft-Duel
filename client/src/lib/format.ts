export const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')
export const fmtUsd = (n: number, d = 2) =>
  n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const fmtPct = (bps: number) => {
  const p = bps / 100
  return `${p >= 0 ? '+' : '\u2212'}${Math.abs(p).toFixed(2)}%`
}
export const fmtPrice = (n: number) => {
  if (n >= 100) return n.toFixed(2)
  if (n >= 1) return n.toFixed(3)
  if (n >= 0.01) return n.toFixed(4)
  return n.toFixed(6)
}
export const fmtClock = (secs: number) => {
  const s = Math.max(0, Math.ceil(secs))
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
export const shortAddr = (a: string) => `${a.slice(0, 4)}\u2026${a.slice(-4)}`
