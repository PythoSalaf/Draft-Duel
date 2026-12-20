import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { GlassPanel } from '../ui/GlassPanel'
import { Button } from '../ui/Button'
import { CloseGlyph, BotGlyph, PlusGlyph } from '../ui/icons/Glyphs'
import { CoinIcon } from '../ui/icons/CoinIcon'
import { PAYOUT } from '../../mocks/engine'
import { cn } from '../../lib/cn'

export interface CreateOpts { entryFee: number; maxPlayers: number; roundSecs: number; bots: boolean }

const Pill = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} aria-pressed={on} className={cn('num h-11 min-w-[64px] rounded-xl border px-4 text-[18px] transition', on ? 'border-violet-300 bg-violet-500/40 text-white shadow-glow' : 'border-white/15 bg-white/[.05] text-silver-400 hover:border-violet-300/50 hover:text-silver-100')}>{children}</button>
)

export function CreateTableModal({ open, bots, onClose, onSubmit }: { open: boolean; bots: boolean; onClose: () => void; onSubmit: (o: CreateOpts) => void }) {
  const [fee, setFee] = useState(5)
  const [players, setPlayers] = useState(4)
  const [secs, setSecs] = useState(300)
  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    dialogRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
          <motion.div ref={dialogRef} tabIndex={-1} initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }} className="w-full max-w-lg outline-none" onClick={(e: React.MouseEvent) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={bots ? 'Play versus bots' : 'Create table'}>
            <GlassPanel hero flourish="silver" wave="violet">
              <div className="space-y-6 px-6 py-9 sm:px-9">
                <button onClick={onClose} aria-label="Close" className="absolute right-5 top-5 text-silver-400 hover:text-white"><CloseGlyph /></button>
                <div>
                  <div className="label-caps flex items-center gap-2 text-[12px]">{bots ? <><BotGlyph width={16} height={16} />Play vs bots</> : <><PlusGlyph width={16} height={16} />New table</>}</div>
                  <div className="num text-silver-grad text-[40px] leading-none">{bots ? 'Set the stakes' : 'Create a table'}</div>
                </div>
                <div>
                  <div className="label-caps mb-2 text-[12px]">Entry fee · Gold (USDC)</div>
                  <div className="flex flex-wrap gap-2">{[1, 5, 10, 25].map((f) => <Pill key={f} on={fee === f} onClick={() => setFee(f)}>{f}</Pill>)}</div>
                </div>
                <div>
                  <div className="label-caps mb-2 text-[12px]">Players</div>
                  <div className="flex gap-2">{[2, 3, 4].map((p) => <Pill key={p} on={players === p} onClick={() => setPlayers(p)}>{p}</Pill>)}</div>
                  <div className="mt-2 text-[13px] text-silver-400">Pot {fee * players} USDC · payout {PAYOUT[players].filter(Boolean).join(' / ')}%</div>
                </div>
                <div>
                  <div className="label-caps mb-2 text-[12px]">Round length</div>
                  <div className="flex gap-2"><Pill on={secs === 300} onClick={() => setSecs(300)}>5:00</Pill><Pill on={secs === 60} onClick={() => setSecs(60)}>1:00 demo</Pill></div>
                </div>
                <Button size="lg" className="w-full" onClick={() => onSubmit({ entryFee: fee, maxPlayers: players, roundSecs: secs, bots })}>
                  <CoinIcon size={26} />{bots ? `Pay ${fee} and play` : `Pay ${fee} and open table`}
                </Button>
              </div>
            </GlassPanel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
