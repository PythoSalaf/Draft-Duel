import { useEffect } from 'react'
import { API_BASE, api } from '../lib/api'
import { TOKENS } from '../mocks/engine'
import { useGame } from '../store/gameStore'

/**
 * INT-tokens / INT-prices: load the token pool (GET /tokens) and subscribe to
 * GET /prices/stream. Live USD prices are stored per local token id (0..19).
 */
export function useLiveMarket() {
  const setLivePrices = useGame((s) => s.setLivePrices)

  useEffect(() => {
    let es: EventSource | null = null
    // Map backend token_id to local token id (by symbol, fallback id - 1).
    const toLocal: Record<number, number> = {}
    const symbolToLocal = new Map(TOKENS.map((t) => [t.symbol, t.id]))

    const apply = (rows: unknown) => {
      if (!Array.isArray(rows) || rows.length === 0) return
      const map: Record<number, number> = {}
      for (const r of rows as { token_id?: number; usd?: number }[]) {
        const tid = Number(r.token_id)
        const usd = Number(r.usd)
        if (!Number.isFinite(tid) || !Number.isFinite(usd) || usd <= 0) continue
        const local = toLocal[tid] ?? tid - 1
        if (local >= 0 && local < TOKENS.length) map[local] = usd
      }
      if (Object.keys(map).length) setLivePrices(map)
    }

    api.tokens()
      .then((list) => {
        if (!Array.isArray(list)) return
        for (const t of list as { token_id: number; symbol: string }[]) {
          const local = symbolToLocal.get(String(t.symbol).toUpperCase())
          if (local !== undefined) toLocal[Number(t.token_id)] = local
        }
      })
      .catch(() => { /* backend offline: keep the local simulation */ })

    // Initial prices from GET /prices when the SSE stream is not available yet.
    api.prices()
      .then((rows) => apply(rows))
      .catch(() => { /* backend offline: keep the local simulation */ })

    try {
      es = new EventSource(`${API_BASE}/prices/stream`)
      es.addEventListener('prices', (ev) => {
        try { apply(JSON.parse((ev as MessageEvent).data)) } catch { /* ignore bad event */ }
      })
    } catch {
      /* EventSource unavailable */
    }

    return () => { es?.close() }
  }, [setLivePrices])
}
