/** One player's basket. Face-down padlock until the simultaneous flip. */
import { motion } from 'framer-motion'
import { TOKENS } from '../../mocks/engine'
import type { RevealRow } from '../../store/gameStore'
import { RankShield } from '../ui/RankShield'
import { TokenIcon } from '../ui/icons/TokenIcon'
import { LockGlyph } from '../ui/icons/Glyphs'
import { fmtPct } from '../../lib/format'
import { cn } from '../../lib/cn'

export function BasketCard({ row, pool, flipped, mine }: { row: RevealRow; pool: number[]; flipped: boolean; mine: boolean }) {
  const win = row.rank === 1
  return (
    <div className="[perspective:1000px]">
      <motion.div initial={false} animate={{ rotateY: flipped ? 0 : 180 }} transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
        className="relative min-h-[300px] [transform-style:preserve-3d]">
        <div className={cn('absolute inset-0 flex flex-col overflow-hidden rounded-card border bg-gradient-to-b p-4 [backface-visibility:hidden]',
          win ? 'border-gold-400/70 from-[#3a2410]/95 to-gold-900 shadow-gold' : mine ? 'border-violet-300/70 from-[#43239f]/90 to-panel-bottom shadow-glow' : 'border-violet-300/35 from-panel-top/90 to-panel-bottom/90 shadow-panel')}>
          <div aria-hidden className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/[.07] to-transparent" />
          <div className="relative flex items-center gap-3">
            <RankShield rank={row.rank} size={48} />
            <div className="min-w-0">
              <div className="num truncate text-[22px] leading-none text-silver-100">{mine ? 'You' : row.handle}</div>
              <div className="mt-0.5 text-[11px] uppercase tracking-wider text-silver-400">{row.isBot ? 'Bot' : 'Player'}</div>
            </div>
          </div>
          <ul className="relative mt-3 flex-1 space-y-2">
            {row.picks.map((p, i) => {
              const t = TOKENS[pool[p]], b = row.perPick[i]
              return (
                <li key={p} className="flex items-center gap-2.5 rounded-xl bg-black/25 px-2.5 py-1.5">
                  <TokenIcon symbol={t.symbol} hue={t.hue} size={34} />
                  <span className="num flex-1 text-[17px] text-silver-100">{t.symbol}</span>
                  <span className={cn('num text-[17px]', b >= 0 ? 'text-success' : 'text-danger')}>{fmtPct(b)}</span>
                </li>
              )
            })}
          </ul>
          <div className="relative mt-3 flex items-end justify-between border-t border-white/10 pt-2.5">
            <span className="label-caps text-[11px]">Basket</span>
            <span className={cn('num text-[30px] leading-none', row.scoreBps >= 0 ? 'text-success' : 'text-danger')}>{fmtPct(row.scoreBps)}</span>
          </div>
        </div>
        <div className="absolute inset-0 grid place-items-center overflow-hidden rounded-card border border-violet-300/45 bg-gradient-to-b from-[#3a1f86] to-[#120b2b] [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div aria-hidden className="absolute inset-0 opacity-40" style={{ backgroundImage: 'repeating-linear-gradient(45deg, rgba(196,181,253,.14) 0 1px, transparent 1px 12px), repeating-linear-gradient(-45deg, rgba(196,181,253,.14) 0 1px, transparent 1px 12px)' }} />
          <div className="relative text-center text-silver-100"><LockGlyph width={42} height={42} className="mx-auto" /><div className="num mt-2 text-[20px]">{mine ? 'You' : row.handle}</div><div className="text-xs text-silver-400">Basket hidden</div></div>
        </div>
      </motion.div>
    </div>
  )
}
