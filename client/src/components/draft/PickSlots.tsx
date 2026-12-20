/** Three recessed slots in a silver frame (matches the pill-bar inset style). */
import { AnimatePresence, motion } from 'framer-motion'
import { TOKENS } from '../../mocks/engine'
import { TokenIcon } from '../ui/icons/TokenIcon'

export function PickSlots({ picks, pool }: { picks: number[]; pool: number[] }) {
  return (
    <div className="rounded-card border border-white/25 bg-gradient-to-b from-white/20 via-white/5 to-white/10 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,.3)]">
      <div className="grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((i) => {
          const pos = picks[i]
          const t = pos !== undefined ? TOKENS[pool[pos]] : null
          return (
            <div key={i} className="relative grid h-[92px] place-items-center rounded-[14px] bg-[#0a0720] shadow-[inset_0_6px_14px_rgba(0,0,0,.7)] ring-1 ring-inset ring-white/10">
              <AnimatePresence mode="wait">
                {t ? (
                  <motion.div key={t.id} initial={{ scale: 0.2, opacity: 0, y: -30 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.3, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 18 }} className="flex flex-col items-center">
                    <TokenIcon symbol={t.symbol} hue={t.hue} size={44} />
                    <span className="num mt-1 text-[15px] text-silver-100">{t.symbol}</span>
                  </motion.div>
                ) : (
                  <motion.span key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="num text-[15px] uppercase tracking-widest text-silver-400/60">Pick {i + 1}</motion.span>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </div>
  )
}
