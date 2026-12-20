/** ref: img5 (silver, status panels), img6/img7 (gold, currency panels). Hero panels only. */
import { useUid } from './icons/useUid'
import { cn } from '../../lib/cn'

export type FlourishTone = 'silver' | 'gold'

export function Flourish({ tone = 'silver', flip = false, width = 168, className }: {
  tone?: FlourishTone; flip?: boolean; width?: number; className?: string
}) {
  const u = useUid()
  const stops = tone === 'gold'
    ? ['#FFF4CC', '#E8B84A', '#9A6A12', '#F6D98A']
    : ['#FFFFFF', '#CFCBE3', '#8A86A6', '#E9E6F5']
  const wing = (
    <g>
      <path d="M121 22 C129 15 137 9 151 9 C169 9 181 16 216 24 C184 25 171 22 155 23.5 C141 25 131 29 121 24Z" fill={`url(#${u}m)`} />
      <path d="M121 22 C129 15 137 9 151 9 C169 9 181 16 216 24" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth=".8" />
      <path d="M124 26 C132 32 144 35 158 32 C168 30 176 28 190 29 C176 25 166 27 156 28.5 C146 30 134 29 124 26Z" fill={`url(#${u}m)`} opacity=".85" />
      <path d="M150 9 L156 3 L158 10Z" fill={`url(#${u}m)`} />
      <path d="M168 12 L176 7 L175 15Z" fill={`url(#${u}m)`} opacity=".9" />
      <circle cx="214" cy="24" r="1.4" fill={`url(#${u}m)`} />
    </g>
  )
  return (
    <svg viewBox="0 0 220 44" width={width} height={(width * 44) / 220} aria-hidden
      className={cn('pointer-events-none drop-shadow-[0_4px_6px_rgba(0,0,0,.5)]', className)}
      style={flip ? { transform: 'scaleY(-1)' } : undefined}>
      <defs>
        <linearGradient id={`${u}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={stops[0]} /><stop offset=".35" stopColor={stops[1]} />
          <stop offset=".7" stopColor={stops[2]} /><stop offset="1" stopColor={stops[3]} />
        </linearGradient>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3E8FF" /><stop offset=".5" stopColor="#A66BFF" /><stop offset="1" stopColor="#4A19B3" />
        </linearGradient>
      </defs>
      {wing}
      <g transform="translate(220 0) scale(-1 1)">{wing}</g>
      <path d="M110 4 L122 22 L110 40 L98 22Z" fill={`url(#${u}m)`} />
      <path d="M110 9 L118 22 L110 35 L102 22Z" fill={`url(#${u}g)`} />
      <path d="M110 9 L110 35 M102 22 L118 22" stroke="#fff" strokeOpacity=".35" strokeWidth=".6" />
      <path d="M110 12 L113 20 L110 22Z" fill="#fff" opacity=".55" />
    </svg>
  )
}
