export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5000'
const BASE = API_BASE

const TOKEN_KEY = 'dd_auth_token'
let authToken: string | null = (() => {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
})()

export function setAuthToken(token: string | null) {
  authToken = token
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch { /* storage unavailable */ }
}

export function getAuthToken(): string | null {
  return authToken
}

export async function apiFetch(path: string, init?: RequestInit): Promise<any> {
  const url = `${BASE}${path}`
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  }
  if (authToken) headers.Authorization = `Bearer ${authToken}`
  console.log('[API] ->', init?.method ?? 'GET', url, init?.body ?? '')
  const res = await fetch(url, { ...init, headers })
  const text = await res.text()
  let data: any = text
  try { data = text ? JSON.parse(text) : null } catch { /* keep text */ }
  console.log('[API] <-', res.status, url, data)
  if (!res.ok) throw new Error(`API ${res.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`)
  return data
}

export const api = {
  health: () => apiFetch('/health'),
  authNonce: (wallet: string) => apiFetch(`/auth/nonce?wallet=${encodeURIComponent(wallet)}`),
  authVerify: (wallet: string, nonce: string, signature: string) =>
    apiFetch('/auth/verify', { method: 'POST', body: JSON.stringify({ wallet, nonce, signature }) }),
  createTable: (entryFee: number, maxPlayers: number) =>
    apiFetch('/tables', { method: 'POST', body: JSON.stringify({ entryFee, maxPlayers }) }),
  joinTable: (id: string) => apiFetch(`/tables/${id}/join`, { method: 'POST' }),
  startTable: (id: string) => apiFetch(`/tables/${id}/start`, { method: 'POST' }),
  dealTable: (id: string) => apiFetch(`/tables/${id}/deal`, { method: 'POST' }),
  draftPicks: (id: string, picks: number[]) =>
    apiFetch(`/tables/${id}/draft`, { method: 'POST', body: JSON.stringify({ picks }) }),
  lockTable: (id: string, startPrices: number[]) =>
    apiFetch(`/tables/${id}/lock`, { method: 'POST', body: JSON.stringify({ startPrices }) }),
  settleTable: (id: string, endPrices: number[]) =>
    apiFetch(`/tables/${id}/settle`, { method: 'POST', body: JSON.stringify({ endPrices }) }),
  claim: (id: string) => apiFetch(`/tables/${id}/claim`, { method: 'POST' }),
  createBotTable: (entryFee: number, maxPlayers: number) =>
    apiFetch('/tables/bot', { method: 'POST', body: JSON.stringify({ entryFee, maxPlayers }) }),
  tables: () => apiFetch('/tables'),
  table: (id: string) => apiFetch(`/tables/${id}`),
  // NOTE: /tables/:id/leaderboard and /tables/:id/stream are SSE streams (EventSource),
  // not JSON fetches. They are handled in hooks/useTableLive.ts.
  result: (id: string) => apiFetch(`/tables/${id}/result`),
  tokens: () => apiFetch('/tokens'),
  prices: () => apiFetch('/prices'),
  me: () => apiFetch('/me'),
  meHistory: () => apiFetch('/me/history'),
  meQuests: () => apiFetch('/me/quests'),
  meAchievements: () => apiFetch('/me/achievements'),
  leagues: () => apiFetch('/leagues'),
  devProgress: () => apiFetch('/dev/progress'),
  devTasks: () => apiFetch('/dev/tasks'),
  devPatchTask: (id: string, patch: { status?: string; blocked_reason?: string | null }) =>
    apiFetch(`/dev/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  devSessions: () => apiFetch('/dev/sessions'),
  devStartSession: (role: string, snapshot?: unknown) =>
    apiFetch('/dev/sessions', { method: 'POST', body: JSON.stringify({ role, snapshot }) }),
  devEndSession: (id: number, summary?: unknown) =>
    apiFetch(`/dev/sessions/${id}/end`, { method: 'POST', body: JSON.stringify({ summary }) }),
  devSmoke: () => apiFetch('/dev/smoke'),
}
