/** Decorative fan of three cards for the hero panel. Moves on hover only. */
import { motion } from 'framer-motion'
import { TOKENS } from '../../mocks/engine'
import { TokenIcon } from '../ui/icons/TokenIcon'

const CARDS = [{ t: TOKENS[1], r: -14, x: -64 }, { t: TOKENS[7], r: 0, x: 0 }, { t: TOKENS[9], r: 14, x: 64 }]

export function DealFan() {
  return (
    <motion.div initial="rest" whileHover="fan" animate="rest" className="relative mx-auto h-[190px] w-[240px]" aria-hidden>
      {CARDS.map(({ t, r, x }, i) => (
        <motion.div key={t.id} variants={{ rest: { rotate: r * 0.5, x: x * 0.95, y: Math.abs(r) * 0.3 }, fan: { rotate: r * 1.3, x: x * 1.25, y: Math.abs(r) * 0.2 - 8 } }}
          initial={{ opacity: 0, y: 60, rotate: 0 }} whileInView={{ opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 0.3 + i * 0.12 }}
          className="absolute left-1/2 top-3 h-[160px] w-[112px] -ml-14 rounded-card border border-violet-300/50 bg-gradient-to-b from-[#4a27b0] to-panel-bottom p-2.5 shadow-panel" style={{ zIndex: i === 1 ? 2 : 1 }}>
          <div className="absolute inset-x-0 top-0 h-1/2 rounded-t-card bg-gradient-to-b from-white/10 to-transparent" />
          <div className="relative flex h-full flex-col items-center justify-between py-1.5">
            <span className="text-[10px] uppercase tracking-[.2em] text-silver-400">#{String(t.id + 1).padStart(2, '0')}</span>
            <TokenIcon symbol={t.symbol} hue={t.hue} size={52} />
            <span className="num text-[18px] text-silver-100">{t.symbol}</span>
          </div>
        </motion.div>
      ))}
    </motion.div>
  )
}
