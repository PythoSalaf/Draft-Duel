const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5000'

export async function apiFetch(path: string, init?: RequestInit): Promise<any> {
  const url = `${BASE}${path}`
  console.log('[API] ->', init?.method ?? 'GET', url, init?.body ?? '')
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  const text = await res.text()
  let data: any = text
  try { data = text ? JSON.parse(text) : null } catch { /* keep text */ }
  console.log('[API] <-', res.status, url, data)
  if (!res.ok) throw new Error(`API ${res.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`)
  return data
}

export const api = {
  health: () => apiFetch('/health'),
  createTable: (entryFee: number, maxPlayers: number) =>
    apiFetch('/tables', { method: 'POST', body: JSON.stringify({ entryFee, maxPlayers }) }),
  joinTable: (id: string) => apiFetch(`/tables/${id}/join`, { method: 'POST' }),
  claim: (id: string) => apiFetch(`/tables/${id}/claim`, { method: 'POST' }),
  createBotTable: (entryFee: number, maxPlayers: number) =>
    apiFetch('/tables/bot', { method: 'POST', body: JSON.stringify({ entryFee, maxPlayers }) }),
  tables: () => apiFetch('/tables'),
  leaderboard: (id: string) => apiFetch(`/tables/${id}/leaderboard`),
  result: (id: string) => apiFetch(`/tables/${id}/result`),
}
