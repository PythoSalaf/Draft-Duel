/** ref: img3 (inventory tiles) extended. 3:4 glass card; flips on deal; gold corner gem when picked. */
import { motion } from 'framer-motion'
import type { Token } from '../../mocks/engine'
import { TokenIcon } from '../ui/icons/TokenIcon'
import { GemIcon } from '../ui/icons/GemIcon'
import { fmtPrice } from '../../lib/format'
import { cn } from '../../lib/cn'

export function TokenCard({ token, price, order, faceDown, disabled, dim, onClick, delay = 0 }: {
  token: Token; price: number; order?: number; faceDown?: boolean; disabled?: boolean; dim?: boolean; onClick?: () => void; delay?: number
}) {
  const selected = order !== undefined
  return (
    <motion.button type="button" onClick={onClick} disabled={disabled || faceDown} aria-pressed={selected}
      aria-label={`${token.name} ${token.symbol}, ${fmtPrice(price)} dollars${selected ? `, pick ${order! + 1}` : ''}`}
      initial={{ opacity: 0, y: -50, rotate: -6 }} animate={{ opacity: dim ? 0.45 : 1, y: selected ? -10 : 0, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20, delay }}
      whileHover={!disabled && !faceDown ? { y: selected ? -14 : -8, scale: 1.03 } : undefined}
      whileTap={!disabled && !faceDown ? { scale: 0.97 } : undefined}
      className="relative aspect-[3/4] w-full [perspective:900px] focus-visible:rounded-card">
      <motion.div className="relative h-full w-full [transform-style:preserve-3d]" initial={false}
        animate={{ rotateY: faceDown ? 180 : 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
        {/* front */}
        <div className={cn('absolute inset-0 flex flex-col items-center justify-between overflow-hidden rounded-card border bg-gradient-to-b p-3 text-center [backface-visibility:hidden] transition-shadow',
          selected ? 'border-violet-300 from-[#4a27b0]/95 to-panel-bottom shadow-[0_0_30px_-2px_rgba(167,139,250,.85)]' : 'border-violet-300/35 from-panel-top/90 to-panel-bottom/90 shadow-panel')}>
          <div aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[.08] to-transparent" />
          {selected && <div aria-hidden className="absolute -inset-px rounded-card ring-2 ring-violet-300/70" />}
          <span className="relative mt-1 text-[11px] uppercase tracking-[.2em] text-silver-400">#{String(token.id + 1).padStart(2, '0')}</span>
          <div className="relative"><TokenIcon symbol={token.symbol} hue={token.hue} size={64} /></div>
          <div className="relative w-full">
            <div className="num truncate text-[22px] leading-none text-silver-100">{token.symbol}</div>
            <div className="mt-1 truncate text-[11px] text-silver-400">{token.name}</div>
            <div className="num mt-2 rounded-lg bg-black/30 py-1 text-[14px] text-silver-100">${fmtPrice(price)}</div>
          </div>
          {selected && (
            <>
              <motion.div initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }} className="absolute -right-2 -top-2 z-10">
                <GemIcon size={34} />
              </motion.div>
              <span className="num absolute left-2.5 top-2 grid h-6 w-6 place-items-center rounded-full bg-violet-500 text-[14px] text-white shadow-glow">{order! + 1}</span>
            </>
          )}
        </div>
        {/* back */}
        <div className="absolute inset-0 grid place-items-center overflow-hidden rounded-card border border-violet-300/45 bg-gradient-to-b from-[#3a1f86] to-[#120b2b] [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div aria-hidden className="absolute inset-2 rounded-[14px] border border-white/15" />
          <div aria-hidden className="absolute inset-0 opacity-40" style={{ backgroundImage: 'repeating-linear-gradient(45deg, rgba(196,181,253,.14) 0 1px, transparent 1px 12px), repeating-linear-gradient(-45deg, rgba(196,181,253,.14) 0 1px, transparent 1px 12px)' }} />
          <GemIcon size={52} />
        </div>
      </motion.div>
    </motion.button>
  )
}
