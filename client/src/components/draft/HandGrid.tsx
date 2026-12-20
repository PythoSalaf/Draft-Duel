/** The dealt hand of 5. While `dealing`, cards flip one by one (VRF deal moment). */
import { useEffect, useState } from 'react'
import { TOKENS } from '../../mocks/engine'
import { TokenCard } from './TokenCard'

export function HandGrid({ hand, pool, prices, picks, dealing, locked, onToggle }: {
  hand: number[]; pool: number[]; prices: number[]; picks: number[]; dealing: boolean; locked: boolean; onToggle: (pos: number) => void
}) {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [up, setUp] = useState(dealing && !reduce ? 0 : hand.length)
  useEffect(() => {
    if (!dealing || reduce) { setUp(hand.length); return }
    setUp(0)
    const timers = hand.map((_, i) => setTimeout(() => setUp((u) => Math.max(u, i + 1)), 900 + i * 620))
    return () => timers.forEach(clearTimeout)
  }, [dealing, hand, reduce])
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4" role="group" aria-label="Your hand of five tokens">
      {hand.map((pos, i) => {
        const order = picks.indexOf(pos)
        return (
          <TokenCard key={pos} token={TOKENS[pool[pos]]} price={prices[pos]} order={order >= 0 ? order : undefined}
            faceDown={i >= up} delay={i * 0.12} disabled={locked || dealing}
            dim={!dealing && picks.length >= 3 && order < 0} onClick={() => onToggle(pos)} />
        )
      })}
    </div>
  )
}
