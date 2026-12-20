/** ref: img2, img4 (thin pill progress). Fill animates on mount and on change. */
import { motion } from 'framer-motion'
import { cn } from '../../lib/cn'

export function PillProgress({ value, tone = 'violet', height = 8, className, delay = 0 }: {
  value: number; tone?: 'violet' | 'success' | 'gold'; height?: number; className?: string; delay?: number
}) {
  const fill = {
    violet: 'from-violet-500 to-violet-400 shadow-[0_0_12px_rgba(124,58,237,.7)]',
    success: 'from-[#1fae74] to-success shadow-[0_0_12px_rgba(61,220,151,.6)]',
    gold: 'from-[#b77a14] to-gold-400 shadow-[0_0_12px_rgba(232,184,74,.5)]',
  }[tone]
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-white/[.09] ring-1 ring-inset ring-white/10', className)} style={{ height }}
      role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={cn('h-full rounded-full bg-gradient-to-r', fill)} initial={{ width: 0 }}
        animate={{ width: `${Math.min(1, Math.max(0, value)) * 100}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay }} />
    </div>
  )
}
