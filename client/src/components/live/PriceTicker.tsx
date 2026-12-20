/** Your basket (3 rows with sparkline) + a scrolling strip of all 12 pool tokens. */
import { useEffect, useRef } from 'react'
import { TOKENS } from '../../mocks/engine'
import type { Table } from '../../store/gameStore'
import { TokenIcon } from '../ui/icons/TokenIcon'
import { Sparkline } from './Sparkline'
import { fmtPct, fmtPrice } from '../../lib/format'
import { cn } from '../../lib/cn'

function Flash({ value, children, className }: { value: number; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const prev = useRef(value)
  useEffect(() => {
    const el = ref.current
    if (el && value !== prev.current) {
      el.classList.remove('flash-up', 'flash-down'); void el.offsetWidth
      el.classList.add(value > prev.current ? 'flash-up' : 'flash-down')
    }
    prev.current = value
  }, [value])
  return <span ref={ref} className={className}>{children}</span>
}

export function PriceTicker({ table }: { table: Table }) {
  const bps = (p: number) => Math.trunc(((table.prices[p] - table.startPrices[p]) * 10_000) / table.startPrices[p])
  return (
    <div>
      <ul className="space-y-2" aria-label="Your basket">
        {table.myPicks.map((p) => {
          const t = TOKENS[table.pool[p]], b = bps(p), up = b >= 0
          return (
            <li key={p} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.04] px-3 py-2.5">
              <TokenIcon symbol={t.symbol} hue={t.hue} size={44} />
              <div className="min-w-0 flex-1">
                <div className="num text-[20px] leading-tight text-silver-100">{t.symbol}</div>
                <Flash value={table.prices[p]} className="num block text-[14px] text-silver-400">${fmtPrice(table.prices[p])}</Flash>
              </div>
              <div className="hidden sm:block"><Sparkline data={table.history[p]} up={up} /></div>
              <div className={cn('num w-[88px] text-right text-[22px]', up ? 'text-success' : 'text-danger')}>{fmtPct(b)}</div>
            </li>
          )
        })}
      </ul>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="All tokens in this table">
        {table.pool.map((id, p) => {
          const t = TOKENS[id], b = bps(p), mine = table.myPicks.includes(p)
          return (
            <div key={p} className={cn('flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1', mine ? 'border-violet-300/60 bg-violet-500/20' : 'border-white/10 bg-white/[.04]')}>
              <span className="num text-[14px] text-silver-100">{t.symbol}</span>
              <Flash value={table.prices[p]} className={cn('num text-[13px]', b >= 0 ? 'text-success' : 'text-danger')}>{fmtPct(b)}</Flash>
            </div>
          )
        })}
      </div>
    </div>
  )
}
