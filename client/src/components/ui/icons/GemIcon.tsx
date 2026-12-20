/** ref: img4, img6 (Gems card). Original faceted violet gem with gold prongs. */
import { useUid } from './useUid'

export function GemIcon({ size = 72, className }: { size?: number; className?: string }) {
  const u = useUid()
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden>
      <defs>
        <linearGradient id={`${u}a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E9D8FF" />
          <stop offset=".5" stopColor="#A66BFF" />
          <stop offset="1" stopColor="#5B21D6" />
        </linearGradient>
        <linearGradient id={`${u}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8B4DF0" />
          <stop offset="1" stopColor="#2E0F7A" />
        </linearGradient>
        <linearGradient id={`${u}c`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6D2FE0" />
          <stop offset=".5" stopColor="#B88CFF" />
          <stop offset="1" stopColor="#4A19B3" />
        </linearGradient>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF1C2" />
          <stop offset=".45" stopColor="#E8B84A" />
          <stop offset="1" stopColor="#8C5A0C" />
        </linearGradient>
        <filter id={`${u}s`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#7C3AED" floodOpacity=".55" />
        </filter>
      </defs>
      <g filter={`url(#${u}s)`}>
        {/* gold prongs */}
        <path d="M4 38 C10 36 16 40 20 48 C14 50 8 48 4 38Z" fill={`url(#${u}g)`} />
        <path d="M96 38 C90 36 84 40 80 48 C86 50 92 48 96 38Z" fill={`url(#${u}g)`} />
        <path d="M50 96 C44 88 42 80 46 72 L54 72 C58 80 56 88 50 96Z" fill={`url(#${u}g)`} />
        {/* body */}
        <path d="M30 20 H70 L92 42 L50 90 L8 42Z" fill={`url(#${u}a)`} />
        <path d="M30 20 H70 L60 42 H40Z" fill="#F1E6FF" opacity=".9" />
        <path d="M30 20 L40 42 L8 42Z" fill={`url(#${u}c)`} />
        <path d="M70 20 L92 42 L60 42Z" fill="#7B43E8" />
        <path d="M8 42 H40 L50 90Z" fill={`url(#${u}b)`} />
        <path d="M92 42 H60 L50 90Z" fill="#3D14A0" />
        <path d="M40 42 H60 L50 90Z" fill="#9A63F7" />
        <path d="M30 20 H70 L92 42 L50 90 L8 42Z" fill="none" stroke="#E9D8FF" strokeOpacity=".7" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M34 24 L46 24" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".85" />
        {/* gold crown tips */}
        <path d="M22 18 L30 20 L26 12Z" fill={`url(#${u}g)`} />
        <path d="M78 18 L70 20 L74 12Z" fill={`url(#${u}g)`} />
      </g>
    </svg>
  )
}
