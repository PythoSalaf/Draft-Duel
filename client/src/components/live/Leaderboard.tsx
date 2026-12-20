/** ref: img3 (ranking list). Rows reorder with layout animation. Baskets stay hidden (padlock). */
import { motion } from 'framer-motion'
import type { BoardRow } from '../../store/gameStore'
import { RankShield } from '../ui/RankShield'
import { LockGlyph } from '../ui/icons/Glyphs'
import { fmtPct } from '../../lib/format'
import { cn } from '../../lib/cn'

export function Leaderboard({ rows, me, reveal }: { rows: BoardRow[]; me: string | null; reveal?: boolean }) {
  return (
    <ol className="space-y-2" aria-label="Live leaderboard">
      {rows.map((r) => {
        const up = r.scoreBps >= 0
        return (
          <motion.li key={r.player} layout transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={cn('flex items-center gap-3 rounded-2xl border px-3 py-2.5', r.player === me ? 'border-violet-300/60 bg-violet-500/15 shadow-glow' : 'border-white/10 bg-white/[.04]')}>
            <RankShield rank={r.rank} size={42} />
            <div className="min-w-0 flex-1">
              <div className="num truncate text-[19px] leading-tight text-silver-100">{r.player === me ? 'You' : r.handle}</div>
              <div className="flex items-center gap-1.5 text-[12px] text-silver-400">
                {!reveal && <><LockGlyph width={12} height={12} />Basket hidden</>}
                {r.isBot && <span className="rounded bg-white/10 px-1.5 text-[10px] uppercase tracking-wider">Bot</span>}
              </div>
            </div>
            <motion.div key={Math.round(r.scoreBps / 5)} initial={{ scale: 1.15 }} animate={{ scale: 1 }}
              className={cn('num flex items-center gap-1 text-[22px]', up ? 'text-success' : 'text-danger')}>
              <span aria-hidden className="text-[13px]">{up ? '▲' : '▼'}</span>{fmtPct(r.scoreBps)}
            </motion.div>
          </motion.li>
        )
      })}
    </ol>
  )
}
