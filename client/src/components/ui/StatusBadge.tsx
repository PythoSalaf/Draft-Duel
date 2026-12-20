import { cn } from '../../lib/cn'

const T = {
  active: 'bg-violet-500 text-white shadow-[0_0_14px_rgba(124,58,237,.8)]',
  live: 'bg-danger text-white shadow-[0_0_14px_rgba(255,92,122,.7)]',
  open: 'bg-success/20 text-success ring-1 ring-success/50',
  done: 'bg-success text-void',
  hidden: 'bg-white/10 text-silver-400 ring-1 ring-white/15',
} as const

export function StatusBadge({ tone = 'active', pulse, children }: { tone?: keyof typeof T; pulse?: boolean; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-display text-[12px] font-bold uppercase tracking-[.16em]', T[tone])}>
      {pulse && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
      {children}
    </span>
  )
}
