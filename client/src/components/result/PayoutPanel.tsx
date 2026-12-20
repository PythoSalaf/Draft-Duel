/** ref: img7 (gold card, large gold numeral). Winner panel + payout split. */
import { motion } from 'framer-motion'
import type { Table } from '../../store/gameStore'
import { PAYOUT } from '../../mocks/engine'
import { GlassPanel } from '../ui/GlassPanel'
import { CountUp } from '../ui/CountUp'
import { CoinIcon } from '../ui/icons/CoinIcon'
import { RankShield } from '../ui/RankShield'
import { Laurels } from '../ui/Laurels'
import { fmtPct, fmtUsd } from '../../lib/format'
import { cn } from '../../lib/cn'

export function PayoutPanel({ table, me }: { table: Table; me: string | null }) {
  const rows = table.reveal ?? []
  const mine = rows.find((r) => r.player === me)!
  const winner = rows[0]
  const split = PAYOUT[rows.length]
  const won = mine.payout > 0
  return (
    <div className="space-y-5">
      <GlassPanel hero tone="gold" flourish="gold" wave="amber" className="overflow-visible">
        <div className="flex flex-col items-center gap-6 px-6 py-9 text-center sm:flex-row sm:justify-between sm:px-12 sm:text-left">
          <div>
            <div className="label-caps text-[13px]">{mine.rank === 1 ? 'Victory' : `You placed ${mine.rank}${['st', 'nd', 'rd', 'th'][mine.rank - 1]}`}</div>
            <div className="mt-1 text-sm text-silver-400">{mine.rank === 1 ? 'The pot is yours' : `${winner.handle} took the top spot`}</div>
            <div className="num text-numeral-gold mt-3 text-[64px] leading-none sm:text-[84px]">
              <CountUp value={mine.payout} format={(n) => fmtUsd(n, 2)} duration={1.6} />
            </div>
            <div className="mt-2 text-sm text-silver-400">{won ? 'USDC payout' : 'No payout this round'} · basket <span className={mine.scoreBps >= 0 ? 'text-success' : 'text-danger'}>{fmtPct(mine.scoreBps)}</span></div>
          </div>
          <motion.div initial={{ scale: 0.3, rotate: -90, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.3 }}>
            <CoinIcon size={150} />
          </motion.div>
        </div>
      </GlassPanel>

      <GlassPanel className="px-5 py-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="label-caps text-[13px]">Final ranking</div>
          <div className="text-xs text-silver-400">Pot {fmtUsd(table.pot)} USDC</div>
        </div>
        <ol className="space-y-2">
          {rows.map((r, i) => (
            <motion.li key={r.player} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 * i + 0.3 }}
              className={cn('flex items-center gap-2 rounded-2xl border px-2.5 py-2.5 sm:gap-3 sm:px-3', r.rank === 1 ? 'border-gold-400/50 bg-gold-400/10' : r.player === me ? 'border-violet-300/60 bg-violet-500/15' : 'border-white/10 bg-white/[.04]')}>
              <RankShield rank={r.rank} size={40} />
              <div className="min-w-0 flex-1">
                <div className="num truncate text-[18px] leading-tight sm:text-[20px]">{r.player === me ? 'You' : r.handle}</div>
                <div className="text-xs text-silver-400">{split[i]}% of the pot</div>
              </div>
              <div className={cn('num text-[17px] sm:text-[20px]', r.scoreBps >= 0 ? 'text-success' : 'text-danger')}>{fmtPct(r.scoreBps)}</div>
              <div className={cn('num w-16 text-right text-[18px] sm:w-24 sm:text-[22px]', r.payout > 0 ? 'text-gold-400' : 'text-silver-400/60')}>{r.payout > 0 ? `${fmtUsd(r.payout)}` : '—'}</div>
            </motion.li>
          ))}
        </ol>
        {mine.rank === 1 && <Laurels className="mt-5 justify-center"><span className="num text-[18px] text-silver-100">Table winner</span></Laurels>}
      </GlassPanel>
    </div>
  )
}
