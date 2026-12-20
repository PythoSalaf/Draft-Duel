/** Pure tracker maths for /dev/progress. Mirrors section 8 of the architecture. */
import seed from '../../../progress/tasks.json'

export type TStatus = 'todo' | 'doing' | 'done' | 'blocked'
export type Track = 'frontend' | 'backend'
export interface Task {
  id: string; track: Track; title: string; weight: number; status: TStatus
  depends_on: string[]; contract: string | string[] | null; ref: string[]; owner: 'fe' | 'be'
  done_at: string | null; blocked_reason?: string
}
export type CState = 'waiting' | 'ready' | 'integrated'
export interface Contract { id: string; fe: Task[]; be: Task[]; state: CState }
export const SEED = seed.tasks as unknown as Task[]
export const DEADLINE = new Date(seed.deadline).getTime()
export const TIERS = ['Prototype', 'Playable', 'Demo-ready', 'Submitted'] as const

const ctr = (t: Task) => (t.contract === null ? [] : Array.isArray(t.contract) ? t.contract : [t.contract])

export function contractsOf(tasks: Task[], verified: Record<string, boolean>): Contract[] {
  const ids = [...new Set(tasks.flatMap(ctr))]
  return ids.map((id) => {
    const fe = tasks.filter((t) => t.track === 'frontend' && ctr(t).includes(id))
    const be = tasks.filter((t) => t.track === 'backend' && ctr(t).includes(id))
    const both = fe.length > 0 && be.length > 0 && fe.every((t) => t.status === 'done') && be.every((t) => t.status === 'done')
    return { id, fe, be, state: !both ? 'waiting' : verified[id] ? 'integrated' : 'ready' } as Contract
  })
}

export const trackPct = (tasks: Task[], track: Track) => {
  const l = tasks.filter((t) => t.track === track)
  const total = l.reduce((s, t) => s + t.weight, 0)
  return total ? l.filter((t) => t.status === 'done').reduce((s, t) => s + t.weight, 0) / total : 0
}
export const integrationPct = (cs: Contract[]) => (cs.length ? cs.filter((c) => c.state === 'integrated').length / cs.length : 0)

/** Integration-weighted: done work with an unintegrated contract only earns half credit. */
export function overallPct(tasks: Task[], cs: Contract[]) {
  const total = tasks.reduce((s, t) => s + t.weight, 0)
  const byId = new Map(cs.map((c) => [c.id, c]))
  const earned = tasks.reduce((s, t) => {
    if (t.status !== 'done') return s
    const ids = ctr(t)
    if (!ids.length) return s + t.weight
    const frac = ids.filter((id) => byId.get(id)?.state === 'integrated').length / ids.length
    return s + t.weight * (0.5 + 0.5 * frac)
  }, 0)
  return total ? earned / total : 0
}

const done = (tasks: Task[], ids: string[]) => ids.every((id) => tasks.find((t) => t.id === id)?.status === 'done')
const integ = (cs: Contract[], ids: string[]) => ids.every((id) => cs.find((c) => c.id === id)?.state === 'integrated')

export function tierOf(tasks: Task[], cs: Contract[], submitted: boolean) {
  const playable = done(tasks, ['FE-05', 'FE-06', 'FE-07', 'FE-08', 'FE-09', 'FE-10', 'BE-03', 'BE-04', 'BE-05', 'BE-10', 'BE-11']) &&
    integ(cs, ['POST /tables/bot', 'GET /tables/:id/leaderboard', 'GET /tables/:id/result'])
  const demo = playable && done(tasks, ['FE-15', 'BE-15'])
  return submitted ? 3 : demo ? 2 : playable ? 1 : 0
}

export const unmet = (t: Task, tasks: Task[]) => t.depends_on.filter((d) => tasks.find((x) => x.id === d)?.status !== 'done')

export interface Snapshot { statuses: Record<string, TStatus>; ready: string[]; fe: number; be: number; int: number; overall: number }
export function snapshot(tasks: Task[], verified: Record<string, boolean>): Snapshot {
  const cs = contractsOf(tasks, verified)
  return {
    statuses: Object.fromEntries(tasks.map((t) => [t.id, t.status])), ready: cs.filter((c) => c.state !== 'waiting').map((c) => c.id),
    fe: trackPct(tasks, 'frontend'), be: trackPct(tasks, 'backend'), int: integrationPct(cs), overall: overallPct(tasks, cs),
  }
}

export function buildSummary(role: 'fe' | 'be', before: Snapshot, tasks: Task[], verified: Record<string, boolean>, submitted: boolean) {
  const now = snapshot(tasks, verified)
  const cs = contractsOf(tasks, verified)
  const mine = tasks.filter((t) => t.owner === role)
  const key = role === 'fe' ? 'fe' : 'be'
  const completed = mine.filter((t) => t.status === 'done' && before.statuses[t.id] !== 'done')
  const handoffs = cs.filter((c) => c.state === 'ready' && !before.ready.includes(c.id)).map((c) => ({
    id: c.id,
    text: role === 'be' && c.be.every((t) => t.status === 'done')
      ? `\`${c.id}\` is live, FE can switch off the mock`
      : `\`${c.id}\` is ready for an end-to-end check`,
  }))
  const unblocked = tasks.filter((t) => t.owner === role && t.status !== 'done' && before.statuses[t.id] !== 'done' &&
    t.depends_on.length > 0 && unmet(t, tasks).length === 0 &&
    t.depends_on.some((d) => before.statuses[d] !== 'done'))
  const next = mine.filter((t) => t.status !== 'done' && unmet(t, tasks).length === 0).sort((a, b) => b.weight - a.weight).slice(0, 3)
  return {
    role, pct: { before: before[key], after: now[key] }, completed,
    inProgress: mine.filter((t) => t.status === 'doing'), blocked: mine.filter((t) => t.status === 'blocked'),
    handoffs, unblocked, next,
    integration: { before: before.int, after: now.int }, overall: { before: before.overall, after: now.overall },
    tier: tierOf(tasks, cs, submitted), msToDeadline: DEADLINE - Date.now(),
  }
}
export type Summary = ReturnType<typeof buildSummary>
