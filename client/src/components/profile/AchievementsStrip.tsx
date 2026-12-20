/** ref: img2, img3 (achievements strip): label, "n of m" with laurel, medals, "View all". */
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ACHIEVEMENTS } from '../../store/gameStore'
import { GlassPanel } from '../ui/GlassPanel'
import { Laurels } from '../ui/Laurels'
import { Medal } from '../ui/icons/Medal'
import { cn } from '../../lib/cn'

export function AchievementsStrip({ earned, delay = 0 }: { earned: string[]; delay?: number }) {
  const [all, setAll] = useState(false)
  const list = all ? ACHIEVEMENTS : ACHIEVEMENTS.slice(0, 5)
  return (
    <GlassPanel flourish="silver" delay={delay} className="px-5 py-5 sm:px-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
        <div className="flex shrink-0 items-center gap-4">
          <div className="label-caps text-[11px] [writing-mode:vertical-rl] rotate-180">Achievements</div>
          <Laurels><div className="num text-numeral text-[44px] leading-none">{earned.length}</div><div className="text-xs text-silver-400">of {ACHIEVEMENTS.length}</div></Laurels>
        </div>
        <ul className="grid flex-1 grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6">
          <AnimatePresence initial={false}>
            {list.map((a, i) => {
              const ok = earned.includes(a.id)
              return (
                <motion.li key={a.id} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: delay + 0.1 + i * 0.07, type: 'spring', stiffness: 260, damping: 16 }}
                  whileHover={{ y: -4 }} className="flex flex-col items-center text-center">
                  <Medal kind={a.kind} earned={ok} size={58} />
                  <span className={cn('mt-1.5 text-[12px] leading-tight', ok ? 'text-silver-100' : 'text-silver-400/60')}>{a.title}</span>
                </motion.li>
              )
            })}
          </AnimatePresence>
          {!all && (
            <li className="flex flex-col items-center justify-center">
              <button onClick={() => setAll(true)} className="grid h-[58px] w-[58px] place-items-center rounded-full border border-white/20 bg-white/[.06] font-display text-lg font-semibold text-silver-100 transition hover:border-violet-300/70 hover:bg-white/10">+{ACHIEVEMENTS.length - 5}</button>
              <span className="mt-1.5 text-[12px] text-silver-400">View all</span>
            </li>
          )}
        </ul>
      </div>
    </GlassPanel>
  )
}
