/**
 * Mock chain + keeper. Stands in for the Anchor program, the Private ER and the Express API
 * until the real routes land (contracts turn "ready" in the Progress tab).
 * Hands and picks live in `secret` below and are never put in UI state before the reveal.
 */
export interface Token { id: number; symbol: string; name: string; hue: number; base: number; vol: number }

export const TOKENS: Token[] = [
  { id: 0, symbol: 'BONK', name: 'Bonk', hue: 28, base: 0.0000231, vol: 0.0075 },
  { id: 1, symbol: 'WIF', name: 'dogwifhat', hue: 20, base: 1.84, vol: 0.006 },
  { id: 2, symbol: 'POPCAT', name: 'Popcat', hue: 200, base: 0.62, vol: 0.0065 },
  { id: 3, symbol: 'MEW', name: 'cat in a dogs world', hue: 330, base: 0.0041, vol: 0.0085 },
  { id: 4, symbol: 'MYRO', name: 'Myro', hue: 160, base: 0.093, vol: 0.007 },
  { id: 5, symbol: 'BOME', name: 'Book of Meme', hue: 265, base: 0.0072, vol: 0.0095 },
  { id: 6, symbol: 'SLERF', name: 'Slerf', hue: 12, base: 0.15, vol: 0.0085 },
  { id: 7, symbol: 'PNUT', name: 'Peanut', hue: 40, base: 0.31, vol: 0.008 },
  { id: 8, symbol: 'GOAT', name: 'Goatseus', hue: 100, base: 0.087, vol: 0.0095 },
  { id: 9, symbol: 'MOODENG', name: 'Moo Deng', hue: 305, base: 0.21, vol: 0.0075 },
  { id: 10, symbol: 'FWOG', name: 'Fwog', hue: 140, base: 0.14, vol: 0.009 },
  { id: 11, symbol: 'GIGA', name: 'Gigachad', hue: 225, base: 0.052, vol: 0.0085 },
  { id: 12, symbol: 'MICHI', name: 'Michi', hue: 350, base: 0.038, vol: 0.008 },
  { id: 13, symbol: 'ZEREBRO', name: 'Zerebro', hue: 185, base: 0.045, vol: 0.0095 },
  { id: 14, symbol: 'SAMO', name: 'Samoyedcoin', hue: 55, base: 0.0068, vol: 0.006 },
  { id: 15, symbol: 'WEN', name: 'Wen', hue: 285, base: 0.00011, vol: 0.007 },
  { id: 16, symbol: 'TNSR', name: 'Tensor', hue: 240, base: 0.34, vol: 0.0055 },
  { id: 17, symbol: 'KMNO', name: 'Kamino', hue: 175, base: 0.061, vol: 0.006 },
  { id: 18, symbol: 'DRIFT', name: 'Drift', hue: 320, base: 0.52, vol: 0.0055 },
  { id: 19, symbol: 'ORCA', name: 'Orca', hue: 195, base: 1.42, vol: 0.005 },
]

export const BOT_NAMES = ['Vex', 'Moxie', 'Kairo', 'Nyx', 'Orin', 'Zed', 'Lyra', 'Brutus']
export const PAYOUT: Record<number, number[]> = { 2: [100, 0], 3: [70, 30, 0], 4: [60, 30, 10, 0] }

export const gauss = () => {
  const u = 1 - Math.random(), v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/** Fisher-Yates over crypto randomness (stands in for the VRF output). */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  const buf = new Uint32Array(a.length)
  crypto.getRandomValues(buf)
  for (let i = a.length - 1; i > 0; i--) {
    const j = buf[i] % (i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const makeProof = () => {
  const c = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  const b = new Uint8Array(44)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => c[x % c.length]).join('')
}

export const makeWallet = makeProof

export function stepPrices(prices: number[], pool: number[], scale: number): number[] {
  return prices.map((p, i) => {
    const t = TOKENS[pool[i]]
    let r = gauss() * t.vol * scale
    if (Math.random() < 0.012) r += (Math.random() < 0.5 ? -1 : 1) * (0.015 + Math.random() * 0.02) * scale
    return Math.max(p * (1 + r), t.base * 0.2)
  })
}

/** score_bps = sum over 3 picks of ((end - start) * 10_000 / start) / 3  (integer math on chain) */
export function scoreBps(picks: number[], start: number[], now: number[]): number {
  const sum = picks.reduce((s, p) => s + Math.trunc(((now[p] - start[p]) * 10_000) / start[p]), 0)
  return Math.trunc(sum / 3)
}

export const perPickBps = (picks: number[], start: number[], now: number[]) =>
  picks.map((p) => Math.trunc(((now[p] - start[p]) * 10_000) / start[p]))

export const OPEN_LISTINGS = [
  { id: 'blood-moon', code: 'BLOOD7', name: 'Blood Moon Night', host: 'Nyx', fee: 25, max: 4, seated: 2, event: true },
  { id: 'open-a', code: 'ARENA1', name: 'Arena table', host: 'Kairo', fee: 5, max: 3, seated: 1, event: false },
  { id: 'open-b', code: 'ARENA2', name: 'Arena table', host: 'Orin', fee: 10, max: 2, seated: 1, event: false },
  { id: 'open-c', code: 'ARENA3', name: 'Arena table', host: 'Lyra', fee: 2, max: 4, seated: 3, event: false },
] as const

/** Opponent hands and picks. Module-private on purpose: the UI never reads this before Settled. */
export interface Secret {
  hands: Record<string, number[]>
  picks: Record<string, number[]>
  submit: Record<string, number>
  botLockAt: Record<string, number>
}
export const secrets = new Map<string, Secret>()
