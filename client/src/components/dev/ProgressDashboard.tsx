/** Layout from section 8.6: overall tier bar + deadline, FE / BE panels, integration panel, session controls. */
import { useEffect, useState } from 'react'
import { useDev } from '../../store/devStore'
import { TIERS, DEADLINE, contractsOf, integrationPct, overallPct, tierOf, trackPct } from '../../lib/progress'
import { GlassPanel } from '../ui/GlassPanel'
import { PillProgress } from '../ui/PillProgress'
import { Chip } from '../ui/Chip'
import { Button } from '../ui/Button'
import { CountdownCard } from '../ui/CountdownCard'
import { TrackPanel } from './TrackPanel'
import { SessionSummary } from './SessionSummary'
import { cn } from '../../lib/cn'

const STATE_TONE = { waiting: 'silver', ready: 'violet', integrated: 'success' } as const

export function ProgressDashboard() {
  const dev = useDev()
  const tasks = dev.tasks()
  const cs = contractsOf(tasks, dev.verified)
  const overall = overallPct(tasks, cs)
  const tier = tierOf(tasks, cs, dev.submitted)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  // Pull tasks, progress, sessions and smoke status from the backend (GET /dev/*).
  useEffect(() => { void useDev.getState().hydrate() }, [])
  const left = Math.max(0, DEADLINE - now)
  const text = `${Math.floor(left / 36e5)}:${String(Math.floor((left % 36e5) / 6e4)).padStart(2, '0')}:${String(Math.floor((left % 6e4) / 1e3)).padStart(2, '0')}`
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
        <GlassPanel hero flourish="silver" wave="violet" className="px-6 py-8 sm:px-9">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div><div className="label-caps text-[12px]">Overall · integration-weighted</div><div className="num text-silver-grad text-[52px] leading-none">{Math.round(overall * 100)}%</div></div>
            <div className="text-right text-[13px] text-silver-400">FE {Math.round(trackPct(tasks, 'frontend') * 100)}% · BE {Math.round(trackPct(tasks, 'backend') * 100)}%<br />Integration {Math.round(integrationPct(cs) * 100)}%</div>
          </div>
          <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3">
            {TIERS.map((t, i) => <PillProgress key={t} value={i < tier ? 1 : i === tier ? Math.min(0.95, overall + 0.05) : 0} height={9} delay={i * 0.1} tone={i < tier ? 'success' : 'violet'} />)}
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2 text-[13px] sm:gap-3">{TIERS.map((t, i) => <span key={t} className={i <= tier ? 'text-silver-100' : 'text-silver-400'}>{t}</span>)}</div>
        </GlassPanel>
        <CountdownCard label="Deadline · Dec 22, 11:00 GMT+1" seconds={left / 1000} text={text} urgentBelow={6 * 3600} size="md" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <TrackPanel track="frontend" tasks={tasks} />
        <TrackPanel track="backend" tasks={tasks} />
      </div>

      <GlassPanel hero className="p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between"><div className="num text-[28px] leading-none">Integration</div><div className="text-[13px] text-silver-400">One row per contract</div></div>
        <ul className="grid gap-2 md:grid-cols-2">
          {cs.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[.04] px-3 py-2.5 sm:gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate font-mono text-[13px] text-silver-100">{c.id}</div>
                <div className="mt-1 flex gap-1.5 text-[11px]">
                  <Chip tone={c.fe.every((t) => t.status === 'done') ? 'success' : 'silver'} className="!px-2 !py-0 !text-[11px]">FE {c.fe.map((t) => t.id).join(' ')}</Chip>
                  <Chip tone={c.be.length && c.be.every((t) => t.status === 'done') ? 'success' : 'silver'} className="!px-2 !py-0 !text-[11px]">BE {c.be.map((t) => t.id).join(' ')}</Chip>
                </div>
              </div>
              <Chip tone={STATE_TONE[c.state]} className="uppercase">{c.state}</Chip>
              {c.state !== 'waiting' && <Button variant="ghost" className="!h-9 !px-3 !text-[13px]" onClick={() => dev.setVerified(c.id, c.state !== 'integrated')}>{c.state === 'integrated' ? 'Undo' : 'Mark integrated'}</Button>}
            </li>
          ))}
        </ul>
      </GlassPanel>

      <GlassPanel className="flex flex-wrap items-center gap-3 p-4">
        {dev.active ? (
          <>
            <Chip tone="success">Session running · {dev.active.role === 'fe' ? 'Dev FE' : 'Dev BE'}</Chip>
            <Button onClick={dev.end}>End session</Button>
          </>
        ) : (
          <>
            <Button onClick={() => dev.start('fe')}>Start session · Dev FE</Button>
            <Button variant="ghost" onClick={() => dev.start('be')}>Start session · Dev BE</Button>
          </>
        )}
        <label className={cn('ml-auto flex items-center gap-2 text-[14px] text-silver-400')}>
          <input type="checkbox" checked={dev.submitted} onChange={(e) => dev.setSubmitted(e.target.checked)} className="accent-violet-500" /> Submitted
        </label>
        <span className="text-[12px] text-silver-400">{Math.max(dev.sessions.length, dev.serverSessions?.length ?? 0)} past sessions · task changes and sessions sync to the backend (export to progress/tasks.json)</span>
      </GlassPanel>

      <GlassPanel className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={dev.smoke ? (dev.smoke.ok ? 'success' : 'danger') : 'silver'}>
            {dev.syncing ? 'Syncing backend…' : dev.smoke ? (dev.smoke.ok ? 'Backend healthy' : 'Backend unhealthy') : 'Backend offline'}
          </Chip>
          {dev.smoke && Object.entries(dev.smoke.checks).map(([k, v]) => (
            <Chip key={k} tone={v ? 'success' : 'danger'} className="!px-2 !py-0 !text-[11px]">{k} {v ? 'ok' : 'down'}</Chip>
          ))}
          {dev.serverProgress && (
            <span className="text-[12px] text-silver-400">
              Server progress · FE {dev.serverProgress.frontend.percent}% · BE {dev.serverProgress.backend.percent}% · INT {dev.serverProgress.integration.percent}%
            </span>
          )}
          <Button variant="ghost" className="!h-9 !px-3 !text-[13px]" onClick={() => void useDev.getState().hydrate()}>Refresh</Button>
        </div>
      </GlassPanel>
      {dev.lastSummary && <SessionSummary s={dev.lastSummary} onClose={dev.clearSummary} />}
    </div>
  )
}
