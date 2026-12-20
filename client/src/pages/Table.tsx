/** Draft -> Live -> Reveal -> Result, all on one route (status drives the view). */
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useGame } from '../store/gameStore'
import { useCountdown } from '../hooks/useCountdown'
import { TableHeader } from '../components/table/TableHeader'
import { GlassPanel } from '../components/ui/GlassPanel'
import { CountdownCard } from '../components/ui/CountdownCard'
import { Watermark } from '../components/ui/Watermark'
import { Button } from '../components/ui/Button'
import { HandGrid } from '../components/draft/HandGrid'
import { PickSlots } from '../components/draft/PickSlots'
import { LockButton } from '../components/draft/LockButton'
import { PrivacyBadge } from '../components/draft/PrivacyBadge'
import { VrfBadge } from '../components/draft/VrfBadge'
import { Leaderboard } from '../components/live/Leaderboard'
import { PriceTicker } from '../components/live/PriceTicker'
import { RevealBoard } from '../components/reveal/RevealBoard'
import { PayoutPanel } from '../components/result/PayoutPanel'
import { ClaimButton } from '../components/result/ClaimButton'
import { LockGlyph } from '../components/ui/icons/Glyphs'
import { useTableLive } from '../hooks/useTableLive'
import { api } from '../lib/api'
import { shortAddr } from '../lib/format'
import type { BoardRow } from '../store/gameStore'

const wrap = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -16 }, transition: { duration: 0.4 } }

export default function TablePage() {
  const { id } = useParams()
  const nav = useNavigate()
  const g = useGame()
  const t = g.table
  const [showResult, setShowResult] = useState(false)
  const draftLeft = useCountdown(t?.draftDeadline ?? 0)
  const roundLeft = useCountdown(t?.roundEnd ?? 0)
  useTableLive(id)
  const setServerTable = g.setServerTable
  const [vrf, setVrf] = useState(false)
  // INT-result: pull the backend result when the table settles.
  useEffect(() => {
    if (!t || t.status !== 'Settled') return
    api.result(t.id).then((res) => { if (res?.table) setServerTable({ table: res.table, seats: res.seats ?? [] }) }).catch(() => {})
  }, [t?.status, t?.id, setServerTable])
  useEffect(() => { if (t?.status === 'Dealing') { const x = setTimeout(() => setVrf(true), 900 + 5 * 620); return () => clearTimeout(x) } setVrf(false) }, [t?.status])
  useEffect(() => { if (t && t.id === id && t.status === 'Open') nav(`/lobby/${t.id}`, { replace: true }) }, [t, id, nav])
  if (!t || t.id !== id) return <Navigate to="/" replace />

  const mySeat = t.seats.find((s) => s.player === g.wallet)
  const mine = t.reveal?.find((r) => r.player === g.wallet)
  // Use backend leaderboard rows when the server has ranked the seats.
  const serverBoard = g.serverLeaderboard
  const backendRows: BoardRow[] | null = serverBoard && serverBoard.some((r) => r.rank != null)
    ? serverBoard.filter((r) => r.rank != null).sort((a, b) => Number(a.rank) - Number(b.rank)).map((r) => ({
        player: r.player,
        handle: t.seats.find((s) => s.player === r.player)?.handle ?? (r.is_bot ? 'Bot' : shortAddr(r.player)),
        isBot: !!r.is_bot,
        rank: Number(r.rank),
        scoreBps: Math.round(Number(r.score_bps ?? 0)),
      }))
    : null
  const word = t.status === 'Settled' ? (showResult ? (mine?.rank === 1 ? 'Victory' : 'Result') : 'Reveal') : t.status === 'Live' ? 'Live' : 'Draft'
  const hand = t.status === 'Dealing' || t.status === 'Drafting'

  return (
    <div className="space-y-8">
      <Watermark word={word} />
      <TableHeader table={t} />
      <AnimatePresence mode="wait">
        {hand && (
          <motion.div key="hand" {...wrap} className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <GlassPanel hero flourish="silver" className="px-4 py-10 sm:px-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="label-caps text-[12px]">{t.status === 'Dealing' ? 'Dealing from VRF' : 'Your hand'}</div>
                  <div className="num text-[34px] leading-none text-silver-100">{t.status === 'Dealing' ? 'Five cards, just for you' : 'Pick three'}</div>
                </div>
                {t.status === 'Dealing' ? <VrfBadge proof={t.vrfProof} show={vrf} /> : <PrivacyBadge />}
              </div>
              <HandGrid hand={t.myHand} pool={t.pool} prices={t.prices} picks={t.myPicks} dealing={t.status === 'Dealing'} locked={!!mySeat?.locked} onToggle={g.togglePick} />
              {t.status === 'Drafting' && <p className="mt-6 text-center text-[13px] text-silver-400">Nobody sees your picks until all baskets flip. Missing the deadline auto-picks your first three cards.</p>}
            </GlassPanel>
            <div className="space-y-5">
              {t.status === 'Drafting' ? (
                <>
                  <CountdownCard label="Draft locks in" seconds={draftLeft} urgentBelow={8} size="md" />
                  <GlassPanel hero className="space-y-4 p-5">
                    <PickSlots picks={t.myPicks} pool={t.pool} />
                    <LockButton count={t.myPicks.length} locked={!!mySeat?.locked} onLock={g.lockPicks} />
                  </GlassPanel>
                  <GlassPanel className="p-4">
                    <div className="label-caps mb-2 text-[11px]">Table status</div>
                    <ul className="space-y-1.5">
                      {t.seats.map((s) => (
                        <li key={s.player} className="flex items-center justify-between text-[15px]">
                          <span className="num">{s.player === g.wallet ? 'You' : s.handle}</span>
                          <span className={s.locked ? 'flex items-center gap-1 text-success' : 'text-silver-400'}>{s.locked ? <><LockGlyph width={14} height={14} />Locked</> : 'Drafting…'}</span>
                        </li>
                      ))}
                    </ul>
                  </GlassPanel>
                </>
              ) : (
                <GlassPanel hero wave="violet" className="px-6 py-10 text-center">
                  <div className="label-caps text-[12px]">Private ER</div>
                  <div className="num mt-1 text-[28px] leading-tight text-silver-100">Table and seats delegated</div>
                  <p className="mt-2 text-[14px] text-silver-400">Hands are written to encrypted state. Only you can read yours.</p>
                </GlassPanel>
              )}
            </div>
          </motion.div>
        )}

        {t.status === 'Live' && (
          <motion.div key="live" {...wrap} className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-8">
              <CountdownCard label="Round ends in" seconds={roundLeft} />
              <GlassPanel hero className="p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between"><div className="num text-[28px] leading-none">Your basket</div><PrivacyBadge /></div>
                <PriceTicker table={t} />
              </GlassPanel>
            </div>
            <GlassPanel hero flourish="silver" className="p-5 sm:p-6">
              <div className="mb-4 num text-[28px] leading-none">Leaderboard</div>
              <Leaderboard rows={backendRows ?? t.board} me={g.wallet} />
              <p className="mt-4 text-[12px] text-silver-400">Opponent baskets stay hidden until the reveal.</p>
            </GlassPanel>
          </motion.div>
        )}

        {t.status === 'Settled' && !showResult && <motion.div key="reveal" {...wrap}><RevealBoard table={t} me={g.wallet} onDone={() => setShowResult(true)} /></motion.div>}
        {t.status === 'Settled' && showResult && (
          <motion.div key="result" {...wrap} className="space-y-5">
            <PayoutPanel table={t} me={g.wallet} />
            <div className="flex flex-wrap items-center justify-center gap-3">
              <ClaimButton amount={mine?.payout ?? 0} claimed={t.claimed} onClaim={g.claim} />
              <Button size="lg" variant="ghost" onClick={() => { g.leaveTable(); nav('/') }}>Back to arena</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
