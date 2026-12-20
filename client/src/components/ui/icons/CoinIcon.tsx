/** ref: img4, img7 (Gold card). Original coin: star-and-laurel emblem, no phoenix. */
import { useUid } from './useUid'

export function CoinIcon({ size = 72, className }: { size?: number; className?: string }) {
  const u = useUid()
  const leaf = (cx: number, cy: number, r: number) => (
    <ellipse cx={cx} cy={cy} rx="3.2" ry="1.7" transform={`rotate(${r} ${cx} ${cy})`} fill={`url(#${u}l)`} />
  )
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden>
      <defs>
        <linearGradient id={`${u}r`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF4CC" />
          <stop offset=".35" stopColor="#F0C25A" />
          <stop offset=".7" stopColor="#B77A14" />
          <stop offset="1" stopColor="#F7D98A" />
        </linearGradient>
        <radialGradient id={`${u}f`} cx=".35" cy=".3" r=".9">
          <stop offset="0" stopColor="#FFE9A8" />
          <stop offset=".55" stopColor="#E0A93A" />
          <stop offset="1" stopColor="#9B6410" />
        </radialGradient>
        <linearGradient id={`${u}l`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF4CC" />
          <stop offset="1" stopColor="#B77A14" />
        </linearGradient>
        <radialGradient id={`${u}v`} cx=".4" cy=".35" r=".8">
          <stop offset="0" stopColor="#F3E8FF" />
          <stop offset=".5" stopColor="#A66BFF" />
          <stop offset="1" stopColor="#4A19B3" />
        </radialGradient>
        <filter id={`${u}s`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#E8B84A" floodOpacity=".4" />
        </filter>
      </defs>
      <g filter={`url(#${u}s)`}>
        <circle cx="50" cy="50" r="46" fill={`url(#${u}r)`} />
        <circle cx="50" cy="50" r="41" fill="#8A5A0E" />
        <circle cx="50" cy="50" r="39" fill={`url(#${u}f)`} />
        <circle cx="50" cy="50" r="33" fill="none" stroke="#FFF1C2" strokeOpacity=".55" strokeWidth="1" strokeDasharray="1.5 3" />
        {/* laurel */}
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            {leaf(22 + i * 1.4, 64 - i * 8, -40 + i * 6)}
            {leaf(78 - i * 1.4, 64 - i * 8, 40 - i * 6)}
          </g>
        ))}
        {/* four-point star */}
        <path d="M50 22 L55 45 L78 50 L55 55 L50 78 L45 55 L22 50 L45 45Z" fill={`url(#${u}r)`} stroke="#7A4C08" strokeWidth=".8" />
        <path d="M50 30 L53 47 L50 50Z" fill="#fff" opacity=".35" />
        <circle cx="50" cy="50" r="5.5" fill={`url(#${u}v)`} stroke="#FFF1C2" strokeWidth="1" />
        <circle cx="48.5" cy="48.5" r="1.4" fill="#fff" opacity=".9" />
        <path d="M18 30 A40 40 0 0 1 52 11" stroke="#fff" strokeOpacity=".55" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  )
}
