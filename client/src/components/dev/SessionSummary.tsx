/** End-of-session report (section 8.4): glass hero panel with Flourish. */
import { motion } from 'framer-motion'
import { GlassPanel } from '../ui/GlassPanel'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { TIERS, type Summary } from '../../lib/progress'
import { cn } from '../../lib/cn'

const pct = (n: number) => `${Math.round(n * 100)}%`
const Delta = ({ a, b }: { a: number; b: number }) => (
  <span className="num text-[24px] text-silver-100">{pct(a)} <span className="text-silver-400">→</span> <span className={b > a ? 'text-success' : ''}>{pct(b)}</span></span>
)
const H = ({ children }: { children: React.ReactNode }) => <div className="label-caps mb-2 text-[12px]">{children}</div>

export function SessionSummary({ s, onClose }: { s: Summary; onClose: () => void }) {
  const d = Math.floor(s.msToDeadline / 864e5), h = Math.floor((s.msToDeadline % 864e5) / 36e5), m = Math.floor((s.msToDeadline % 36e5) / 6e4)
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="dialog" aria-modal="true" aria-label="Session report" className="fixed inset-0 z-[70] grid place-items-start overflow-y-auto bg-black/70 p-4 pt-16 backdrop-blur-sm sm:place-items-center">
      <GlassPanel hero flourish="silver" wave="violet" className="w-full max-w-3xl">
        <div className="space-y-6 px-6 py-9 sm:px-10">
          <div className="text-center">
            <div className="label-caps text-[13px]">Session report · {s.role === 'fe' ? 'Dev FE' : 'Dev BE'}</div>
            <div className="num text-silver-grad text-[44px] leading-none">Session ended</div>
          </div>
          <section><H>Your track</H>
            <Delta a={s.pct.before} b={s.pct.after} />
            <div className="mt-2 flex flex-wrap gap-2">
              <Chip tone="success">{s.completed.length} completed</Chip><Chip tone="violet">{s.inProgress.length} in progress</Chip><Chip tone={s.blocked.length ? 'danger' : 'silver'}>{s.blocked.length} blocked</Chip>
            </div>
            {s.completed.length > 0 && <ul className="mt-2 text-[14px] text-silver-100">{s.completed.map((t) => <li key={t.id}>✓ {t.id} {t.title}</li>)}</ul>}
            {s.blocked.map((t) => <div key={t.id} className="mt-1 text-[14px] text-danger">{t.id} blocked: {t.blocked_reason || 'no reason given'}</div>)}
          </section>
          <section><H>Handoffs</H>
            {s.handoffs.length ? <ul className="space-y-1 text-[14px] text-silver-100">{s.handoffs.map((x) => <li key={x.id}>{x.text.replace(/`/g, '')}</li>)}</ul> : <div className="text-[14px] text-silver-400">No contracts became ready this session.</div>}
          </section>
          <section><H>Unblocked for you</H>
            {s.unblocked.length ? <ul className="text-[14px] text-silver-100">{s.unblocked.map((t) => <li key={t.id}>{t.id} {t.title}</li>)}</ul> : <div className="text-[14px] text-silver-400">Nothing new unblocked.</div>}
          </section>
          <section className="grid gap-4 sm:grid-cols-2">
            <div><H>Integration</H><Delta a={s.integration.before} b={s.integration.after} /></div>
            <div><H>Overall</H><Delta a={s.overall.before} b={s.overall.after} /></div>
            <div className="sm:col-span-2 flex flex-wrap gap-2">{TIERS.map((t, i) => <Chip key={t} tone={i <= s.tier ? 'success' : 'silver'} className={cn(i > s.tier && 'opacity-60')}>{t}</Chip>)}</div>
          </section>
          <section><H>Next up</H>
            <ol className="space-y-1.5">{s.next.map((t) => <li key={t.id} className="flex items-center gap-2 text-[14px]"><Chip tone="violet" className="!py-0">+{t.weight}</Chip><span className="text-silver-100">{t.id} {t.title}</span></li>)}</ol>
          </section>
          <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-4 sm:flex-row">
            <div className="num text-[22px] text-silver-100">{d}d {h}h {m}m <span className="text-[14px] text-silver-400">to deadline</span></div>
            <Button onClick={onClose}>Close report</Button>
          </div>
        </div>
      </GlassPanel>
    </motion.div>
  )
}
