import { useGame, QUESTS } from '../store/gameStore'
import { LeagueCard } from '../components/profile/LeagueCard'
import { CurrencyCard } from '../components/ui/CurrencyCard'
import { QuestCard } from '../components/profile/QuestCard'
import { AchievementsStrip } from '../components/profile/AchievementsStrip'
import { HistoryList } from '../components/profile/HistoryList'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Watermark } from '../components/ui/Watermark'
import { RankShield } from '../components/ui/RankShield'
import { shortAddr } from '../lib/format'

export default function Profile() {
  const g = useGame()
  const done = QUESTS.filter((q) => (g.quests[q.id] ?? 0) >= q.target).length
  const next = new Date(); next.setUTCHours(24, 0, 0, 0)
  const hrs = Math.max(1, Math.ceil((next.getTime() - Date.now()) / 36e5))
  const activeId = QUESTS.find((q) => (g.quests[q.id] ?? 0) < q.target && (g.quests[q.id] ?? 0) > 0)?.id ?? QUESTS.find((q) => (g.quests[q.id] ?? 0) < q.target)?.id
  return (
    <div className="space-y-10">
      <Watermark word="League" />
      <div className="flex items-center gap-4 pb-2">
        <RankShield size={56} />
        <div>
          <div className="num text-[34px] leading-none text-silver-100">{g.handle}</div>
          <div className="text-[13px] text-silver-400">{g.wallet ? shortAddr(g.wallet) : 'Wallet not connected'} · {g.played} duels · {g.wins} wins</div>
        </div>
      </div>
      <LeagueCard points={g.points} />
      <div className="grid gap-9 sm:grid-cols-2">
        <CurrencyCard kind="gold" value={g.usdc} delay={0.1} />
        <CurrencyCard kind="gems" value={g.points} delay={0.18} />
      </div>
      <GlassPanel hero flourish="silver" delay={0.2} className="px-5 py-8 sm:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="num text-[30px] leading-none text-silver-100">Daily quests</div>
          <div className="text-[14px] text-silver-400">{done} of {QUESTS.length} done · resets in {hrs}h</div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {QUESTS.map((q, i) => <QuestCard key={q.id} id={q.id} title={q.title} desc={q.desc} target={q.target} reward={q.reward} progress={g.quests[q.id] ?? 0} active={q.id === activeId} delay={0.25 + i * 0.1} />)}
        </div>
      </GlassPanel>
      <AchievementsStrip earned={g.achievements} delay={0.3} />
      <HistoryList rows={g.history} />
    </div>
  )
}
