import { OPEN_LISTINGS } from '../../mocks/engine'
import { GlassPanel } from '../ui/GlassPanel'
import { Button } from '../ui/Button'
import { CoinIcon } from '../ui/icons/CoinIcon'
import { RankShield } from '../ui/RankShield'

export function OpenTables({ onJoin }: { onJoin: (id: string) => void }) {
  return (
    <GlassPanel hero className="h-full p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between"><div className="num text-[28px] leading-none">Open tables</div><span className="text-[13px] text-silver-400">Demo listings</span></div>
      <ul className="space-y-2">
        {OPEN_LISTINGS.filter((l) => !l.event).map((l) => (
          <li key={l.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.04] px-3 py-2.5 transition hover:border-violet-300/50 hover:bg-white/[.07]">
            <RankShield size={40} />
            <div className="min-w-0 flex-1">
              <div className="num truncate text-[19px] leading-tight">{l.host}'s table</div>
              <div className="text-xs text-silver-400">{l.seated} of {l.max} seated · code {l.code}</div>
            </div>
            <div className="num flex items-center gap-1.5 text-[19px] text-gold-400"><CoinIcon size={22} />{l.fee}</div>
            <Button variant="ghost" className="!h-9 !px-4 !text-[14px]" onClick={() => onJoin(l.id)}>Join</Button>
          </li>
        ))}
      </ul>
    </GlassPanel>
  )
}
