/** ref: img3 (dashboard bento). */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGame } from '../store/gameStore'
import { HeroPlay } from '../components/common/HeroPlay'
import { CurrencyCard } from '../components/ui/CurrencyCard'
import { LeagueCard } from '../components/profile/LeagueCard'
import { EventCard } from '../components/common/EventCard'
import { OpenTables } from '../components/common/OpenTables'
import { HistoryList } from '../components/profile/HistoryList'
import { CreateTableModal } from '../components/common/CreateTableModal'
import { Watermark } from '../components/ui/Watermark'

export default function Home() {
  const nav = useNavigate()
  const g = useGame()
  const [modal, setModal] = useState<null | 'create' | 'bots'>(null)
  const go = (id: string | null) => id && nav(`/lobby/${id}`)
  return (
    <>
      <Watermark word="Arena" />
      <div className="grid gap-9 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <HeroPlay onCreate={() => setModal('create')} onBots={() => setModal('bots')} onJoin={(c) => go(g.joinByCode(c))} />
        </div>
        <div className="grid gap-9 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          <CurrencyCard kind="gold" value={g.usdc} delay={0.1} />
          <CurrencyCard kind="gems" value={g.points} delay={0.2} />
        </div>
        <div className="lg:col-span-7"><LeagueCard points={g.points} leagues={g.leagues} delay={0.25} /></div>
        <div className="lg:col-span-5"><EventCard onJoin={() => go(g.joinListing('blood-moon'))} /></div>
        <div className="lg:col-span-7"><OpenTables onJoin={(id) => go(g.joinListing(id))} onJoinLive={(row) => go(g.joinBackendTable(row))} /></div>
        <div className="lg:col-span-5"><HistoryList rows={g.history} /></div>
      </div>
      <CreateTableModal open={modal !== null} bots={modal === 'bots'} onClose={() => setModal(null)}
        onSubmit={async (o) => { const id = await g.createTable({ ...o, bots: modal === 'bots' }); setModal(null); go(id) }} />
    </>
  )
}
