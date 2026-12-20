/** Token medallion: silver ring, hue-seeded core, symbol glyph. */
import { useUid } from './useUid'

export function TokenIcon({ symbol, hue, size = 56 }: { symbol: string; hue: number; size?: number }) {
  const u = useUid()
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" className="absolute inset-0" aria-hidden>
        <defs>
          <linearGradient id={`${u}r`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#CFCBE6" /><stop offset="1" stopColor="#7C7799" />
          </linearGradient>
          <radialGradient id={`${u}f`} cx=".35" cy=".28" r=".95">
            <stop offset="0" stopColor={`hsl(${hue} 85% 68%)`} />
            <stop offset=".6" stopColor={`hsl(${hue} 70% 40%)`} />
            <stop offset="1" stopColor={`hsl(${hue} 70% 18%)`} />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill={`url(#${u}r)`} />
        <circle cx="32" cy="32" r="25.5" fill={`url(#${u}f)`} />
        <circle cx="32" cy="32" r="25.5" fill="none" stroke="#fff" strokeOpacity=".3" />
        <path d="M13 23A22 22 0 0 1 32 9" stroke="#fff" strokeOpacity=".55" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <span className="relative font-display font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,.6)]" style={{ fontSize: size * (symbol.length > 5 ? 0.17 : symbol.length > 4 ? 0.2 : symbol.length > 3 ? 0.24 : 0.3) }}>
        {symbol}
      </span>
    </div>
  )
}
