/** ref: img3 (open tables list). Uses GET /tables when live rows exist, else demo listings. */
import { useEffect, useState } from 'react'
import { OPEN_LISTINGS } from '../../mocks/engine'
import { api } from '../../lib/api'
import { shortAddr } from '../../lib/format'
import type { BackendTableRow } from '../../store/gameStore'
import { GlassPanel } from '../ui/GlassPanel'
import { Button } from '../ui/Button'
import { CoinIcon } from '../ui/icons/CoinIcon'
import { RankShield } from '../ui/RankShield'

export function OpenTables({ onJoin, onJoinLive }: { onJoin: (id: string) => void; onJoinLive: (row: BackendTableRow) => void }) {
  const [live, setLive] = useState<BackendTableRow[]>([])
  useEffect(() => {
    let alive = true
    api.tables()
      .then((rows) => {
        if (!alive || !Array.isArray(rows)) return
        setLive(rows.filter((r: BackendTableRow) => r.status === 'Open' && Number(r.player_count) < Number(r.max_players)))
      })
      .catch(() => { /* backend offline: keep demo listings */ })
    return () => { alive = false }
  }, [])
  const useLive = live.length > 0
  return (
    <GlassPanel hero className="h-full p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between"><div className="num text-[28px] leading-none">Open tables</div><span className="text-[13px] text-silver-400">{useLive ? 'Live tables' : 'Demo listings'}</span></div>
      <ul className="space-y-2">
        {useLive ? live.map((l) => (
          <li key={l.table_pda} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[.04] px-2.5 py-2.5 transition hover:border-violet-300/50 hover:bg-white/[.07] sm:gap-3 sm:px-3">
            <div className="hidden sm:block"><RankShield size={40} /></div>
            <div className="min-w-0 flex-1">
              <div className="num truncate text-[17px] leading-tight sm:text-[19px]">{shortAddr(l.host)}'s table</div>
              <div className="text-xs text-silver-400">{l.player_count} of {l.max_players} seated</div>
            </div>
            <div className="num flex items-center gap-1 text-[17px] text-gold-400 sm:gap-1.5 sm:text-[19px]"><CoinIcon size={20} />{Number(l.entry_fee)}</div>
            <Button variant="ghost" className="!h-9 !px-3 !text-[14px] sm:!px-4" onClick={() => onJoinLive(l)}>Join</Button>
          </li>
        )) : OPEN_LISTINGS.filter((l) => !l.event).map((l) => (
          <li key={l.id} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[.04] px-2.5 py-2.5 transition hover:border-violet-300/50 hover:bg-white/[.07] sm:gap-3 sm:px-3">
            <div className="hidden sm:block"><RankShield size={40} /></div>
            <div className="min-w-0 flex-1">
              <div className="num truncate text-[17px] leading-tight sm:text-[19px]">{l.host}'s table</div>
              <div className="text-xs text-silver-400">{l.seated} of {l.max} seated · code {l.code}</div>
            </div>
            <div className="num flex items-center gap-1 text-[17px] text-gold-400 sm:gap-1.5 sm:text-[19px]"><CoinIcon size={20} />{l.fee}</div>
            <Button variant="ghost" className="!h-9 !px-3 !text-[14px] sm:!px-4" onClick={() => onJoin(l.id)}>Join</Button>
          </li>
        ))}
      </ul>
    </GlassPanel>
  )
}
