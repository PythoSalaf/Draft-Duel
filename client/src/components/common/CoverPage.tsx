import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useConnect, useWallets, WalletReadyGate } from '@solana/kit-plugin-wallet/react'
import { useGame } from '../../store/gameStore'
import { solanaClient } from '../../lib/solana'
import { cn } from '../../lib/cn'
import { Ambient } from '../ui/Ambient'
import { GlassPanel } from '../ui/GlassPanel'
import { Button } from '../ui/Button'
import { Logo } from './Logo'
import { Watermark } from '../ui/Watermark'
import { DiceGlyph, SwordsGlyph, BoltGlyph, WalletGlyph } from '../ui/icons/Glyphs'

const POINTS = [
  { Icon: SwordsGlyph, label: 'Live token drafts' },
  { Icon: DiceGlyph, label: 'Verified random deal' },
  { Icon: BoltGlyph, label: '0 fee settles' },
]

/** Wallet list shown as an overlay on top of the cover panel. */
function WalletPicker({ onClose }: { onClose: () => void }) {
  const wallets = useWallets(solanaClient)
  const { dispatch: connect, isRunning } = useConnect(solanaClient)
  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    dialogRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[220] flex items-center justify-center px-4 outline-none"
      role="dialog"
      aria-modal="true"
      aria-label="Choose a wallet"
    >
      <button
        type="button"
        aria-label="Close wallet list"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[420px] rounded-card border border-violet-300/40 bg-panel-bottom/95 p-4 shadow-panel backdrop-blur-xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="font-display text-[15px] font-semibold uppercase tracking-[.16em] text-silver-100">
            Choose a wallet
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-[13px] text-silver-400 transition hover:text-white"
          >
            Close
          </button>
        </div>
        {wallets.length === 0 ? (
          <p className="px-2 py-3 text-[13px] leading-relaxed text-silver-400">
            No Solana wallet found. Install Phantom, Solflare or Backpack, then reload.
          </p>
        ) : (
          <div className="grid gap-2">
            {wallets.map((w) => (
              <button
                key={w.name}
                type="button"
                disabled={isRunning}
                onClick={() => { if (!isRunning) { connect(w); onClose() } }}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[.05] px-3 py-2.5 text-left text-[15px] text-silver-100 transition hover:border-violet-300/60 hover:bg-white/10',
                  isRunning && 'cursor-not-allowed opacity-50',
                )}
              >
                <img src={w.icon} alt="" className="h-5 w-5 rounded" />
                <span className="font-display font-semibold uppercase tracking-[.1em]">{w.name}</span>
              </button>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}

/**
 * Full-screen cover page. It sits above every route and unlocks only when a
 * wallet is connected. The wallet list opens as an overlay above this panel.
 */
export function CoverGate() {
  const wallet = useGame((s) => s.wallet)
  const locked = !wallet
  const [showWallets, setShowWallets] = useState(false)
  const closeWallets = useCallback(() => setShowWallets(false), [])

  useEffect(() => {
    if (!locked) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [locked])

  return (
    <AnimatePresence>
      {locked && (
        <motion.div
          key="cover"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[200] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Connect a wallet to enter Draft Duel"
        >
          <Ambient />
          <div className="relative z-10 flex min-h-full items-center justify-center px-4 py-10 sm:py-16">
            <div className="w-full max-w-[560px]">
              <GlassPanel hero tone="violet" flourish="gold" wave="violet" className="overflow-hidden px-6 py-10 sm:px-10 sm:py-12">
                <Watermark word="Duel" />
                <div className="relative flex flex-col items-center text-center">
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.05 }}
                  >
                    <Logo />
                  </motion.div>

                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.12 }}
                    className="mt-5 max-w-[420px] text-[15px] leading-relaxed text-silver-400"
                  >
                    Draft real tokens against other players. Lock your picks, ride the market, and claim the pot.
                  </motion.p>

                  <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
                    {POINTS.map(({ Icon, label }, i) => (
                      <motion.span
                        key={label}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: 0.18 + i * 0.05 }}
                        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[.12em] text-silver-400"
                      >
                        <Icon width={14} height={14} />{label}
                      </motion.span>
                    ))}
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="mt-9 flex flex-col items-center gap-3"
                  >
                    <Button onClick={() => setShowWallets(true)} size="lg" glow>
                      <WalletGlyph width={18} height={18} />Connect wallet
                    </Button>
                    <p className="text-[12px] uppercase tracking-[.16em] text-silver-400">
                      Connect a Solana wallet to unlock the arena
                    </p>
                  </motion.div>
                </div>
              </GlassPanel>
            </div>
          </div>

          <AnimatePresence>
            {showWallets && (
              <WalletReadyGate client={solanaClient} fallback={<></>}>
                <WalletPicker onClose={closeWallets} />
              </WalletReadyGate>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
