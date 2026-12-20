/** ref: img4, img6 (Gems), img7 (Gold). Gold = USDC balance. Gems = Duel points. */
import { motion } from 'framer-motion'
import { GlassPanel } from './GlassPanel'
import { CountUp } from './CountUp'
import { CoinIcon } from './icons/CoinIcon'
import { GemIcon } from './icons/GemIcon'
import { fmtUsd } from '../../lib/format'

export function CurrencyCard({ kind, value, delay = 0, sub }: { kind: 'gold' | 'gems'; value: number; delay?: number; sub?: string }) {
  const gold = kind === 'gold'
  return (
    <GlassPanel tone={gold ? 'gold' : 'violet'} flourish="gold" wave={gold ? 'amber' : 'violet'} delay={delay} className="min-h-[132px] overflow-visible sm:min-h-[148px]">
      <div className="flex h-full items-center justify-between gap-3 px-5 py-5 sm:px-7">
        <div className="min-w-0">
          <div className="label-caps text-[13px] sm:text-sm">{gold ? 'Gold' : 'Gems'}</div>
          <div className="mt-1.5 flex items-center gap-1.5 text-silver-400/60" aria-hidden>
            <span className="h-px w-14 bg-gradient-to-r from-white/30 to-transparent" /><span className="h-1 w-1 rotate-45 bg-violet-400" />
          </div>
          <div className={`num mt-4 text-[40px] leading-none sm:text-[44px] ${gold ? 'text-numeral' : 'text-numeral'}`}>
            <CountUp value={value} format={gold ? (n) => fmtUsd(n, 2) : undefined} />
          </div>
          <div className="mt-1.5 text-xs text-silver-400">{sub ?? (gold ? 'USDC balance' : 'Duel points')}</div>
        </div>
        <motion.div whileHover={{ rotate: gold ? 8 : -6, scale: 1.08 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} className="shrink-0">
          {gold ? <CoinIcon size={84} /> : <GemIcon size={84} />}
        </motion.div>
      </div>
    </GlassPanel>
  )
}
