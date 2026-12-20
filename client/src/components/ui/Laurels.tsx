/** Gold laurel pair, flanking a label (ref: img2, img5). */
import { useUid } from './icons/useUid'

export function Laurels({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const u = useUid()
  const branch = (
    <svg viewBox="0 0 28 56" width="22" height="44" aria-hidden>
      <defs>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1C2" /><stop offset=".5" stopColor="#E8B84A" /><stop offset="1" stopColor="#8C5A0C" /></linearGradient>
      </defs>
      <path d="M22 52 C8 44 4 28 10 6" fill="none" stroke={`url(#${u}g)`} strokeWidth="1.6" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <ellipse cx={8 + i * 0.4} cy={14 + i * 8} rx="5.2" ry="2.4" transform={`rotate(${-60 + i * 8} ${8 + i * 0.4} ${14 + i * 8})`} fill={`url(#${u}g)`} />
          <ellipse cx={16 - i * 0.5} cy={18 + i * 8} rx="4.6" ry="2.1" transform={`rotate(${40 - i * 6} ${16 - i * 0.5} ${18 + i * 8})`} fill={`url(#${u}g)`} opacity=".85" />
        </g>
      ))}
    </svg>
  )
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {branch}
      <div className="text-center">{children}</div>
      <div style={{ transform: 'scaleX(-1)' }}>{branch}</div>
    </div>
  )
}
