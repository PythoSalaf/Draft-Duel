/** ref: img2, img3 (reward chips, "ACTIVE" badge). */
import { cn } from '../../lib/cn'

const V = {
  violet: 'border-violet-300/50 bg-violet-500/25 text-silver-100',
  silver: 'border-white/20 bg-white/10 text-silver-100',
  success: 'border-success/50 bg-success/15 text-success',
  danger: 'border-danger/50 bg-danger/15 text-danger',
  gold: 'border-gold-400/50 bg-gold-400/15 text-gold-400',
} as const

export function Chip({ tone = 'violet', className, children }: { tone?: keyof typeof V; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-display text-[13px] font-semibold tracking-wide', V[tone], className)}>
      {children}
    </span>
  )
}
