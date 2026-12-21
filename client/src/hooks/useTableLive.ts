import { useEffect } from 'react'
import { API_BASE, api } from '../lib/api'
import { useGame } from '../store/gameStore'

/** True for table ids that can exist on the backend (bot tables or base58 PDAs). */
export function isBackendTableId(id: string): boolean {
  return id.startsWith('bot_') || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(id)
}

/**
 * INT-tablestream / INT-leaderboard: subscribe to the backend SSE routes for
 * backend table ids. Payloads go to the store; the pages use them when ranked.
 */
export function useTableLive(tableId: string | undefined) {
  const setServerTable = useGame((s) => s.setServerTable)
  const setServerLeaderboard = useGame((s) => s.setServerLeaderboard)

  useEffect(() => {
    if (!tableId || !isBackendTableId(tableId)) return
    // Initial snapshot from GET /tables/:id (SSE sends updates after that).
    api.table(tableId)
      .then((res) => {
        if (res?.table) setServerTable({ table: res.table, seats: res.seats ?? [] })
      })
      .catch(() => { /* table not indexed yet or backend offline */ })
    let tableEs: EventSource | null = null
    let lbEs: EventSource | null = null
    try {
      tableEs = new EventSource(`${API_BASE}/tables/${encodeURIComponent(tableId)}/stream`)
      tableEs.addEventListener('table', (ev) => {
        try {
          const d = JSON.parse((ev as MessageEvent).data)
          if (d?.table) setServerTable({ table: d.table, seats: d.seats ?? [] })
        } catch { /* ignore bad event */ }
      })
      lbEs = new EventSource(`${API_BASE}/tables/${encodeURIComponent(tableId)}/leaderboard`)
      lbEs.addEventListener('leaderboard', (ev) => {
        try {
          const d = JSON.parse((ev as MessageEvent).data)
          if (Array.isArray(d?.leaderboard)) setServerLeaderboard(d.leaderboard)
        } catch { /* ignore bad event */ }
      })
    } catch { /* EventSource unavailable */ }
    return () => {
      tableEs?.close()
      lbEs?.close()
      setServerTable(null)
      setServerLeaderboard(null)
    }
  }, [tableId, setServerTable, setServerLeaderboard])
}
