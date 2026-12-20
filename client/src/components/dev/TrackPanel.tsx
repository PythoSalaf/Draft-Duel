/** Tracker rows use the QuestCard language (ref: img2): weight chip, check badge, ACTIVE badge. */
import { motion } from 'framer-motion'
import { GlassPanel } from '../ui/GlassPanel'
import { PillProgress } from '../ui/PillProgress'
import { Chip } from '../ui/Chip'
import { StatusBadge } from '../ui/StatusBadge'
import { CheckGlyph } from '../ui/icons/Glyphs'
import { unmet, trackPct, type Task, type Track, type TStatus } from '../../lib/progress'
import { useDev } from '../../store/devStore'
import { cn } from '../../lib/cn'

const LABEL: Record<Track, { name: string; owner: string }> = { frontend: { name: 'Frontend', owner: 'Dev FE' }, backend: { name: 'Backend', owner: 'Dev BE' } }

export function TrackPanel({ track, tasks }: { track: Track; tasks: Task[] }) {
  const setStatus = useDev((s) => s.setStatus)
  const list = tasks.filter((t) => t.track === track)
  const pct = trackPct(tasks, track)
  const be = track === 'backend'
  return (
    <GlassPanel hero className="p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <div className={cn('label-caps text-[12px]', be && '!text-silver-100')}>{LABEL[track].owner}</div>
          <div className="num text-[30px] leading-none text-silver-100">{LABEL[track].name}</div>
        </div>
        <div className="num text-[40px] leading-none text-numeral">{Math.round(pct * 100)}%</div>
      </div>
      <div className={cn('mt-3 rounded-full p-[2px]', be ? 'bg-gradient-to-r from-silver-100/60 via-gold-400/60 to-silver-100/60' : 'bg-transparent')}>
        <PillProgress value={pct} height={10} />
      </div>
      <ul className="mt-4 max-h-[520px] space-y-2 overflow-y-auto pr-1">
        {list.map((t, i) => {
          const waits = unmet(t, tasks)
          return (
            <motion.li key={t.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.025 }}
              className={cn('rounded-2xl border px-3 py-2.5', t.status === 'doing' ? 'border-violet-300/60 bg-violet-500/15' : t.status === 'blocked' ? 'border-danger/50 bg-danger/10' : 'border-white/10 bg-white/[.04]')}>
              <div className="flex items-start gap-3">
                <span className={cn('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border', t.status === 'done' ? 'border-success bg-success text-void' : 'border-white/25 text-transparent')}><CheckGlyph width={14} height={14} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="num text-[15px] text-silver-400">{t.id}</span>
                    <Chip tone="violet" className="!px-2 !py-0 !text-[12px]">+{t.weight}</Chip>
                    {t.status === 'doing' && <StatusBadge tone="active">Active</StatusBadge>}
                    {t.status === 'blocked' && <StatusBadge tone="live">Blocked</StatusBadge>}
                    {t.contract && <Chip tone="silver" className="!px-2 !py-0 !text-[11px]">contract</Chip>}
                  </div>
                  <div className={cn('mt-0.5 text-[14px] leading-snug', t.status === 'done' ? 'text-silver-400 line-through decoration-white/20' : 'text-silver-100')}>{t.title}</div>
                  {waits.length > 0 && t.status !== 'done' && <div className="mt-1 text-[12px] text-silver-400">Waits on {waits.join(', ')}</div>}
                  {t.ref.length > 0 && <div className="mt-1 text-[11px] uppercase tracking-wider text-violet-300/80">{t.ref.join(' · ')}</div>}
                  {t.status === 'blocked' && (
                    <input aria-label={`Blocked reason for ${t.id}`} defaultValue={t.blocked_reason} placeholder="Why is it blocked?" onBlur={(e) => setStatus(t.id, 'blocked', e.target.value)}
                      className="mt-2 w-full rounded-lg border border-danger/40 bg-black/30 px-2.5 py-1.5 text-[13px] text-silver-100 placeholder:text-silver-400/60 focus:outline-none" />
                  )}
                </div>
                <select aria-label={`Status of ${t.id}`} value={t.status} onChange={(e) => setStatus(t.id, e.target.value as TStatus)}
                  className="rounded-lg border border-white/20 bg-[#150c35] px-1.5 py-1 font-display text-[13px] uppercase tracking-wider text-silver-100">
                  <option value="todo">Todo</option><option value="doing">Doing</option><option value="done">Done</option><option value="blocked">Blocked</option>
                </select>
              </div>
            </motion.li>
          )
        })}
      </ul>
    </GlassPanel>
  )
}
