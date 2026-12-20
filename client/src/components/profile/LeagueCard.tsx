/** ref: img4, img5 (League card): shield, ARENA LEAGUE, tier name, laurels, 4-segment TierBar. */
import { GlassPanel } from '../ui/GlassPanel'
import { ShieldIcon } from '../ui/icons/ShieldIcon'
import { TierBar } from '../ui/TierBar'
import { Laurels } from '../ui/Laurels'
import { leagueFromTiers, leagueOf, type LeagueTier } from '../../lib/league'

export function LeagueCard({ points, leagues, delay = 0 }: { points: number; leagues?: LeagueTier[] | null; delay?: number }) {
  const l = leagues && leagues.length ? leagueFromTiers(leagues, points) : leagueOf(points)
  return (
    <GlassPanel hero flourish="silver" wave="violet" delay={delay}>
      <div className="px-5 py-7 sm:px-9 sm:py-9">
        <div className="flex items-center gap-4 sm:gap-7">
          <div className="shrink-0"><ShieldIcon size={104} /></div>
          <div className="h-16 w-px shrink-0 bg-gradient-to-b from-transparent via-gold-400/80 to-transparent" />
          <div className="min-w-0 flex-1">
            <div className="label-caps text-[12px] sm:text-sm">Arena League</div>
            <div className="num text-silver-grad text-[36px] leading-[1.05] sm:text-[52px]">{l.name.toUpperCase()}</div>
          </div>
          <div className="hidden shrink-0 sm:block">
            {l.toNext > 0 ? (
              <Laurels><div className="num text-[17px] text-silver-400">{l.toNext} pts to</div><div className="font-body text-[19px] font-medium text-silver-100">{l.nextName}</div></Laurels>
            ) : <Laurels><div className="num text-[19px] text-silver-100">Top league</div></Laurels>}
          </div>
        </div>
        <div className="mt-6"><TierBar labels={l.labels} fills={l.fills} /></div>
        {l.toNext > 0 && <div className="mt-3 text-center text-[13px] text-silver-400 sm:hidden">{l.toNext} pts to {l.nextName}</div>}
      </div>
    </GlassPanel>
  )
}
