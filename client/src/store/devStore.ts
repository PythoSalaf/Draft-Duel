import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SEED, buildSummary, snapshot, type Snapshot, type Summary, type Task, type TStatus } from '../lib/progress'

interface Session { id: string; role: 'fe' | 'be'; startedAt: number; snapshot: Snapshot; endedAt?: number; summary?: Summary }
interface Override { status: TStatus; blocked_reason?: string; done_at?: string | null }

interface Dev {
  overrides: Record<string, Override>; verified: Record<string, boolean>; submitted: boolean
  active: Session | null; sessions: Session[]; lastSummary: Summary | null
  tasks: () => Task[]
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
      tasks: () => SEED.map((t) => ({ ...t, ...get().overrides[t.id] })),
      setStatus: (id, status, reason) =>
        set((s) => ({ overrides: { ...s.overrides, [id]: { status, blocked_reason: status === 'blocked' ? reason ?? '' : undefined, done_at: status === 'done' ? new Date().toISOString() : null } } })),
      setVerified: (cid, v) => set((s) => ({ verified: { ...s.verified, [cid]: v } })),
      setSubmitted: (v) => set({ submitted: v }),
      start: (role) => {
        const s = get()
        set({ active: { id: `s${Date.now()}`, role, startedAt: Date.now(), snapshot: snapshot(s.tasks(), s.verified) }, lastSummary: null })
      },
      end: () => {
        const s = get()
        if (!s.active) return
        const summary = buildSummary(s.active.role, s.active.snapshot, s.tasks(), s.verified, s.submitted)
        set({ active: null, lastSummary: summary, sessions: [{ ...s.active, endedAt: Date.now(), summary }, ...s.sessions].slice(0, 20) })
      },
      clearSummary: () => set({ lastSummary: null }),
    }),
    { name: 'draft-duel-dev' },
  ),
)
