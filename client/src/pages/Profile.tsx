import { useEffect } from 'react'
import { useGame, QUESTS } from '../store/gameStore'
import { LeagueCard } from '../components/profile/LeagueCard'
import { CurrencyCard } from '../components/ui/CurrencyCard'
import { QuestCard } from '../components/profile/QuestCard'
import { AchievementsStrip, type AchievementItem } from '../components/profile/AchievementsStrip'
import type { MedalKind } from '../components/ui/icons/Medal'
import { HistoryList } from '../components/profile/HistoryList'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Watermark } from '../components/ui/Watermark'
import { RankShield } from '../components/ui/RankShield'
import { shortAddr } from '../lib/format'

type ArtId = 'q-play' | 'q-win' | 'q-green'

export default function Profile() {
  const g = useGame()
  useEffect(() => { if (g.authToken) void g.hydrateFromApi() }, [g.authToken])
  // Use the backend quests when they are loaded (GET /me/quests), else the local ones.
  const cards = g.serverQuests
    ? g.serverQuests.map((q) => ({
        key: q.id,
        id: (q.kind === 'wins' ? 'q-win' : q.kind === 'claims' ? 'q-green' : 'q-play') as ArtId,
        title: q.title, desc: q.desc, target: q.target, reward: q.xp, progress: q.progress,
      }))
    : QUESTS.map((q) => ({
        key: q.id, id: q.id as ArtId, title: q.title, desc: q.desc, target: q.target, reward: q.reward,
        progress: g.quests[q.id] ?? 0,
      }))
  const done = cards.filter((q) => q.progress >= q.target).length
  const MEDAL: Record<string, MedalKind> = { gem: 'star', shield: 'swords', coin: 'crown', coin_stack: 'crown' }
  const serverAch: AchievementItem[] | undefined = g.serverAchievements
    ? g.serverAchievements.map((a) => ({ id: a.id, title: a.title, kind: MEDAL[a.icon] ?? 'swords', earned: a.earned }))
    : undefined
  const next = new Date(); next.setUTCHours(24, 0, 0, 0)
  const hrs = Math.max(1, Math.ceil((next.getTime() - Date.now()) / 36e5))
  const activeKey = cards.find((q) => q.progress > 0 && q.progress < q.target)?.key ?? cards.find((q) => q.progress < q.target)?.key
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
      <LeagueCard points={g.points} leagues={g.leagues} />
      <div className="grid gap-9 sm:grid-cols-2">
        <CurrencyCard kind="gold" value={g.usdc} delay={0.1} />
        <CurrencyCard kind="gems" value={g.points} delay={0.18} />
      </div>
      <GlassPanel hero flourish="silver" delay={0.2} className="px-5 py-8 sm:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="num text-[30px] leading-none text-silver-100">Daily quests</div>
          <div className="text-[14px] text-silver-400">{done} of {cards.length} done · resets in {hrs}h</div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((q, i) => <QuestCard key={q.key} id={q.id} title={q.title} desc={q.desc} target={q.target} reward={q.reward} progress={q.progress} active={q.key === activeKey} delay={0.25 + i * 0.1} />)}
        </div>
      </GlassPanel>
      <AchievementsStrip earned={g.achievements} items={serverAch} delay={0.3} />
      <HistoryList rows={g.history} />
    </div>
  )
}
