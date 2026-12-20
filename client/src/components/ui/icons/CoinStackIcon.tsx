/** ref: img1 (chest countdown, replaced by a coin stack). Original. */
import { useUid } from './useUid'

export function CoinStackIcon({ size = 72, className }: { size?: number; className?: string }) {
  const u = useUid()
  const coin = (y: number, dx = 0) => (
    <g transform={`translate(${dx} ${y})`}>
      <path d="M12 12 V20 C12 25 30 28 50 28 C70 28 88 25 88 20 V12Z" fill={`url(#${u}e)`} />
      <ellipse cx="50" cy="12" rx="38" ry="12" fill={`url(#${u}t)`} />
      <ellipse cx="50" cy="12" rx="30" ry="8.5" fill="none" stroke="#7A4C08" strokeOpacity=".6" strokeWidth="1" />
      <path d="M50 6.5 L52 11 L57 12 L52 13 L50 17.5 L48 13 L43 12 L48 11Z" fill="#FFF1C2" opacity=".9" />
    </g>
  )
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden>
      <defs>
        <linearGradient id={`${u}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF4CC" />
          <stop offset=".5" stopColor="#E8B84A" />
          <stop offset="1" stopColor="#B77A14" />
        </linearGradient>
        <linearGradient id={`${u}e`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C58A1C" />
          <stop offset="1" stopColor="#6F450A" />
        </linearGradient>
        <filter id={`${u}s`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#E8B84A" floodOpacity=".35" />
        </filter>
      </defs>
      <g filter={`url(#${u}s)`}>
        {coin(64)}
        {coin(48, 2)}
        {coin(32, -2)}
        {coin(16, 1)}
      </g>
    </svg>
  )
}
