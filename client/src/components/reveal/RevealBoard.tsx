/** Hero moment: all baskets flip at once. Full Flourish + GlowWave treatment. */
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Table } from '../../store/gameStore'
import { GlassPanel } from '../ui/GlassPanel'
import { Button } from '../ui/Button'
import { BasketCard } from './BasketCard'
import { PrivacyBadge } from '../draft/PrivacyBadge'

export function RevealBoard({ table, me, onDone }: { table: Table; me: string | null; onDone: () => void }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [flipped, setFlipped] = useState(reduce)
  const [ready, setReady] = useState(reduce)
  useEffect(() => {
    if (reduce) { setFlipped(true); setReady(true); return }
    const a = setTimeout(() => setFlipped(true), 1700)
    const b = setTimeout(() => setReady(true), 3300)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [reduce])
  const rows = table.reveal ?? []
  return (
    <GlassPanel hero flourish="silver" wave="violet" className="px-5 py-9 sm:px-9">
      <div className="mb-6 text-center">
        <div className="label-caps text-[13px]">Round complete</div>
        <AnimatePresence mode="wait">
          <motion.h2 key={flipped ? 'a' : 'b'} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="num text-silver-grad mt-1 text-[44px] leading-none">
            {flipped ? 'Baskets revealed' : 'Revealing all baskets…'}
          </motion.h2>
        </AnimatePresence>
        <div className="mt-3">{!flipped && <PrivacyBadge label="Decrypting from Private ER" />}</div>
      </div>
      <div className={`grid gap-4 ${rows.length === 2 ? 'sm:grid-cols-2' : rows.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
        {rows.map((r) => <BasketCard key={r.player} row={r} pool={table.pool} flipped={flipped} mine={r.player === me} />)}
      </div>
      <div className="mt-7 flex h-14 justify-center">
        <AnimatePresence>
          {ready && (
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
              <Button size="lg" onClick={onDone}>See final ranking</Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GlassPanel>
  )
}
