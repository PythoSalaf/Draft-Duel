import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SEED, buildSummary, snapshot, type Snapshot, type Summary, type Task, type TStatus } from '../lib/progress'
import { api } from '../lib/api'

interface Session { id: string; role: 'fe' | 'be'; startedAt: number; snapshot: Snapshot; endedAt?: number; summary?: Summary; serverId?: number }
interface Override { status: TStatus; blocked_reason?: string; done_at?: string | null }
interface TrackProgress { done_weight: number; total_weight: number; percent: number }
export interface ServerProgress { frontend: TrackProgress; backend: TrackProgress; integration: TrackProgress }
export interface ServerSession { id: number; role: string; started_at: string; ended_at: string | null }
export interface ServerSmoke { ok: boolean; checks: Record<string, boolean> }

interface Dev {
  overrides: Record<string, Override>; verified: Record<string, boolean>; submitted: boolean
  active: Session | null; sessions: Session[]; lastSummary: Summary | null
  serverTasks: Task[] | null; serverProgress: ServerProgress | null
  serverSessions: ServerSession[] | null; smoke: ServerSmoke | null; syncing: boolean
  tasks: () => Task[]
  hydrate: () => Promise<void>
  setStatus: (id: string, status: TStatus, reason?: string) => void
  setVerified: (cid: string, v: boolean) => void
  setSubmitted: (v: boolean) => void
  start: (role: 'fe' | 'be') => void
  end: () => void
  clearSummary: () => void
}

/** Working copy lives in localStorage until BE-14 (/dev/*) lands; progress/tasks.json is the committed seed. */
export const useDev = create<Dev>()(
  persist(
    (set, get) => ({
      overrides: {}, verified: {}, submitted: false, active: null, sessions: [], lastSummary: null,
      serverTasks: null, serverProgress: null, serverSessions: null, smoke: null, syncing: false,
      tasks: () => (get().serverTasks ?? SEED).map((t) => ({ ...t, ...get().overrides[t.id] })),
      // Load the backend dev state: GET /dev/tasks, /dev/progress, /dev/sessions, /dev/smoke.
      hydrate: async () => {
        set({ syncing: true })
        const [tasksRes, progressRes, sessionsRes, smokeRes] = await Promise.all([
          api.devTasks().catch(() => null),
          api.devProgress().catch(() => null),
          api.devSessions().catch(() => null),
          api.devSmoke().then((r) => ({ ok: true, checks: (r?.checks ?? {}) as Record<string, boolean> }))
            .catch(() => ({ ok: false, checks: {} as Record<string, boolean> })),
        ])
        const serverTasks = Array.isArray(tasksRes)
          ? (tasksRes as Task[]).map((t) => ({ ...t, ref: t.ref ?? [], depends_on: t.depends_on ?? [] }))
          : null
        set({
          serverTasks: serverTasks && serverTasks.length ? serverTasks : null,
          serverProgress: progressRes && progressRes.frontend ? progressRes as ServerProgress : null,
          serverSessions: Array.isArray(sessionsRes) ? sessionsRes as ServerSession[] : null,
          smoke: smokeRes,
          syncing: false,
        })
      },
      setStatus: (id, status, reason) => {
        set((s) => ({ overrides: { ...s.overrides, [id]: { status, blocked_reason: status === 'blocked' ? reason ?? '' : undefined, done_at: status === 'done' ? new Date().toISOString() : null } } }))
        // Best-effort sync to the backend dev tasks (PATCH /dev/tasks/:id).
        api.devPatchTask(id, { status, blocked_reason: status === 'blocked' ? reason ?? '' : null }).catch((e) => console.warn('dev task sync failed', e))
      },
      setVerified: (cid, v) => set((s) => ({ verified: { ...s.verified, [cid]: v } })),
      setSubmitted: (v) => set({ submitted: v }),
      start: (role) => {
        const s = get()
        const snap = snapshot(s.tasks(), s.verified)
        set({ active: { id: `s${Date.now()}`, role, startedAt: Date.now(), snapshot: snap }, lastSummary: null })
        // Best-effort sync with POST /dev/sessions.
        api.devStartSession(role, snap).then((session) => {
          const cur = get().active
          if (cur && cur.role === role && session?.id) set({ active: { ...cur, serverId: Number(session.id) } })
        }).catch((e) => console.warn('dev session start sync failed', e))
      },
      end: () => {
        const s = get()
        if (!s.active) return
        const summary = buildSummary(s.active.role, s.active.snapshot, s.tasks(), s.verified, s.submitted)
        if (s.active.serverId) {
          api.devEndSession(s.active.serverId, summary).catch((e) => console.warn('dev session end sync failed', e))
        }
        set({ active: null, lastSummary: summary, sessions: [{ ...s.active, endedAt: Date.now(), summary }, ...s.sessions].slice(0, 20) })
      },
      clearSummary: () => set({ lastSummary: null }),
    }),
    { name: 'draft-duel-dev' },
  ),
)
