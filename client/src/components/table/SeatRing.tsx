/** Seat ring: 2 to 4 seats orbiting the pot. Locked seats show a padlock, bots show a tag. */
import { AnimatePresence, motion } from 'framer-motion'
import type { Table } from '../../store/gameStore'
import { RankShield } from '../ui/RankShield'
import { LockGlyph } from '../ui/icons/Glyphs'
import { PotDisplay } from './PotDisplay'
import { cn } from '../../lib/cn'

const POS: Record<number, { x: number; y: number }[]> = {
  2: [{ x: -1, y: 0 }, { x: 1, y: 0 }],
  3: [{ x: 0, y: -1 }, { x: 0.95, y: 0.7 }, { x: -0.95, y: 0.7 }],
  4: [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }],
}

export function SeatRing({ table, me }: { table: Table; me: string | null }) {
  const pos = POS[table.maxPlayers]
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[460px]">
      <svg viewBox="0 0 100 100" className="absolute inset-0" aria-hidden>
        <defs>
          <radialGradient id="ringglow"><stop offset="0" stopColor="#7C3AED" stopOpacity=".28" /><stop offset="1" stopColor="#7C3AED" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx="50" cy="50" r="46" fill="url(#ringglow)" />
        <circle cx="50" cy="50" r="33" fill="none" stroke="#C4B5FD" strokeOpacity=".35" strokeWidth=".35" strokeDasharray="1 2" />
        <motion.circle cx="50" cy="50" r="33" fill="none" stroke="#A78BFA" strokeWidth=".5" strokeLinecap="round"
          pathLength={1} strokeDasharray="1" initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 1 - table.seats.length / table.maxPlayers }} transition={{ duration: 0.9, ease: 'easeOut' }}
          style={{ rotate: -90, transformOrigin: '50% 50%' }} />
      </svg>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"><PotDisplay pot={table.pot} fee={table.entryFee} /></div>
      {pos.map((p, i) => {
        const seat = table.seats[i]
        return (
          <div key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${50 + p.x * 38}%`, top: `${50 + p.y * 38}%` }}>
            <AnimatePresence mode="wait">
              {seat ? (
                <motion.div key={seat.player} initial={{ scale: 0.3, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="flex w-24 flex-col items-center text-center sm:w-28">
                  <div className={cn('relative rounded-full p-1.5', seat.player === me && 'shadow-glow ring-1 ring-violet-300/70')}>
                    <RankShield size={64} />
                    <span className="absolute inset-0 grid place-items-center pt-1 font-display text-[22px] font-bold text-white drop-shadow">{seat.handle[0]}</span>
                    {seat.locked && <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-success text-void"><LockGlyph width={13} height={13} /></span>}
                  </div>
                  <div className="num mt-1 max-w-full truncate text-[17px] text-silver-100">{seat.player === me ? 'You' : seat.handle}</div>
                  <div className="text-[11px] uppercase tracking-wider text-silver-400">{seat.isBot ? 'Bot' : seat.player === me ? 'Host' : 'Player'}</div>
                </motion.div>
              ) : (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.6 }} className="flex w-24 flex-col items-center sm:w-28">
                  <div className="grid h-[76px] w-[76px] place-items-center rounded-full border border-dashed border-violet-300/40 bg-white/[.03]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-violet-400/70" />
                  </div>
                  <div className="mt-1 text-[13px] text-silver-400">Waiting…</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
