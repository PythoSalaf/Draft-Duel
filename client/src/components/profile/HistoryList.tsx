import { GlassPanel } from '../ui/GlassPanel'
import { RankShield } from '../ui/RankShield'
import { fmtPct, fmtUsd } from '../../lib/format'
import type { HistoryRow } from '../../store/gameStore'
import { cn } from '../../lib/cn'

export function HistoryList({ rows, title = 'Recent duels' }: { rows: HistoryRow[]; title?: string }) {
  return (
    <GlassPanel hero className="h-full p-5 sm:p-6">
      <div className="num mb-3 text-[28px] leading-none">{title}</div>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-[14px] text-silver-400">No duels yet. Your finished tables show up here with rank and payout.</div>
      ) : (
        <ul className="space-y-2">
          {rows.slice(0, 5).map((r) => (
            <li key={r.id} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[.04] px-2.5 py-2.5 sm:gap-3 sm:px-3">
              <div className="hidden sm:block"><RankShield rank={r.rank} size={40} /></div>
              <div className="min-w-0 flex-1 text-[13px] text-silver-400 sm:text-[14px]">{r.players} players · {fmtUsd(r.fee, 0)} entry</div>
              <div className={cn('num text-[15px] sm:text-[16px]', r.scoreBps >= 0 ? 'text-success' : 'text-danger')}>{fmtPct(r.scoreBps)}</div>
              <div className={cn('num w-16 text-right text-[16px] sm:w-20 sm:text-[18px]', r.payout > 0 ? 'text-gold-400' : 'text-silver-400/60')}>{r.payout > 0 ? `+${fmtUsd(r.payout)}` : '—'}</div>
            </li>
          ))}
        </ul>
      )}
    </GlassPanel>
  )
}
