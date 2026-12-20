/** ref: img4, img5 (League shield). Original winged silver shield with a violet core. */
import { useUid } from './useUid'

export function ShieldIcon({ size = 96, className, wings = true }: { size?: number; className?: string; wings?: boolean }) {
  const u = useUid()
  const wing = (
    <g>
      <path d="M30 36 C16 28 4 34 2 52 C9 49 15 50 19 55 C12 58 8 66 8 78 C17 71 25 71 31 76Z" fill={`url(#${u}m)`} stroke="#6F6B8E" strokeWidth=".8" />
      <path d="M26 44 C17 40 9 44 7 54" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1" />
      <path d="M26 58 C18 56 13 60 12 66" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="1" />
    </g>
  )
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden>
      <defs>
        <linearGradient id={`${u}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".35" stopColor="#D8D4EE" />
          <stop offset=".7" stopColor="#8F8AAE" />
          <stop offset="1" stopColor="#E9E6F5" />
        </linearGradient>
        <linearGradient id={`${u}v`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8B4DF0" />
          <stop offset="1" stopColor="#2A0F6E" />
        </linearGradient>
        <radialGradient id={`${u}c`} cx=".5" cy=".4" r=".7">
          <stop offset="0" stopColor="#E9D8FF" />
          <stop offset="1" stopColor="#7C3AED" stopOpacity="0" />
        </radialGradient>
        <filter id={`${u}s`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#000" floodOpacity=".6" />
        </filter>
      </defs>
      <g filter={`url(#${u}s)`}>
        {wings && wing}
        {wings && <g transform="translate(120 0) scale(-1 1)">{wing}</g>}
        <path d="M60 10 L94 25 V62 C94 84 78 100 60 112 C42 100 26 84 26 62 V25Z" fill={`url(#${u}m)`} />
        <path d="M60 18 L87 30 V61 C87 79 74 93 60 103 C46 93 33 79 33 61 V30Z" fill={`url(#${u}v)`} />
        <path d="M60 18 L87 30 V61 C87 79 74 93 60 103Z" fill="#000" opacity=".16" />
        <circle cx="60" cy="56" r="28" fill={`url(#${u}c)`} />
        <path d="M60 34 L65 52 L84 58 L65 64 L60 84 L55 64 L36 58 L55 52Z" fill={`url(#${u}m)`} stroke="#6F6B8E" strokeWidth=".6" />
        <circle cx="60" cy="58" r="4" fill="#B88CFF" stroke="#fff" strokeWidth=".8" />
        <path d="M44 22 L60 15" stroke="#fff" strokeOpacity=".8" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  )
}
