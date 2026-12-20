/** ref: img1 (banner + countdown language). Seat ring, entry fee, share link, Start. */
import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useGame } from '../store/gameStore'
import { TableHeader } from '../components/table/TableHeader'
import { SeatRing } from '../components/table/SeatRing'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Button } from '../components/ui/Button'
import { Chip } from '../components/ui/Chip'
import { BotFillButton } from '../components/common/BotFillButton'
import { Watermark } from '../components/ui/Watermark'
import { LinkGlyph, SwordsGlyph } from '../components/ui/icons/Glyphs'
import { PAYOUT } from '../mocks/engine'
import { fmtUsd } from '../lib/format'
import { useTableLive } from '../hooks/useTableLive'

export default function Lobby() {
  const { id } = useParams()
  useTableLive(id)
  const nav = useNavigate()
  const t = useGame((s) => s.table)
  const me = useGame((s) => s.wallet)
  const start = useGame((s) => s.startTable)
  const leave = useGame((s) => s.leaveTable)
  const toast = useGame((s) => s.toast)
  useEffect(() => { if (t && t.id === id && t.status !== 'Open') nav(`/table/${t.id}`, { replace: true }) }, [t, id, nav])
  if (!t || t.id !== id) return <Navigate to="/" replace />
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${location.origin}/lobby/${t.id}`) } catch { /* clipboard blocked */ }
    toast({ tone: 'violet', title: 'Link copied', body: `Share code ${t.code} with your opponents.` })
  }
  const canStart = t.seats.length >= 2
  return (
    <div className="space-y-8">
      <Watermark word="Lobby" />
      <TableHeader table={t} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <GlassPanel hero flourish="silver" className="px-4 py-12 sm:px-10"><SeatRing table={t} me={me} /></GlassPanel>
        <div className="space-y-8">
          <GlassPanel hero className="space-y-8 p-6">
            <div>
              <div className="label-caps text-[12px]">{t.name}</div>
              <div className="num text-[40px] leading-none text-silver-100">{t.seats.length} / {t.maxPlayers} seated</div>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[.04] p-3"><dt className="text-xs text-silver-400">Entry fee</dt><dd className="num text-[24px] text-gold-400">{fmtUsd(t.entryFee, 0)} USDC</dd></div>
              <div className="rounded-2xl border border-white/10 bg-white/[.04] p-3"><dt className="text-xs text-silver-400">Pot</dt><dd className="num text-[24px] text-gold-400">{fmtUsd(t.pot, 0)} USDC</dd></div>
              <div className="col-span-2 rounded-2xl border border-white/10 bg-white/[.04] p-3"><dt className="text-xs text-silver-400">Payout at {t.seats.length} players</dt><dd className="mt-1 flex gap-2">{(PAYOUT[Math.max(2, t.seats.length)]).map((p, i) => <Chip key={i} tone={p ? 'silver' : 'silver'} className={p ? '' : 'opacity-40'}>{['1st', '2nd', '3rd', '4th'][i]} {p}%</Chip>)}</dd></div>
            </dl>
            <button onClick={copy} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-violet-300/50 bg-violet-500/10 px-4 py-3 text-left transition hover:bg-violet-500/20">
              <span><span className="block text-xs text-silver-400">Share link · code</span><span className="num text-[24px] tracking-[.2em] text-silver-100">{t.code}</span></span>
              <LinkGlyph className="text-violet-300" />
            </button>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" className="flex-1" disabled={!canStart} glow={canStart && t.seats.length === t.maxPlayers} onClick={start}><SwordsGlyph width={22} height={22} />{canStart ? 'Start table' : 'Need 2 players'}</Button>
              <BotFillButton />
            </div>
            <button onClick={() => { leave(); nav('/') }} className="w-full py-2 text-center text-[13px] text-silver-400 underline-offset-4 hover:text-danger hover:underline">Cancel table and refund {fmtUsd(t.entryFee, 0)} USDC</button>
          </GlassPanel>
        </div>
      </div>
    </div>
  )
}
