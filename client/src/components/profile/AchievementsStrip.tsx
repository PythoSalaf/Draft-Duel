/** ref: img2, img3 (achievements strip): label, "n of m" with laurel, medals, "View all". */
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ACHIEVEMENTS } from '../../store/gameStore'
import { GlassPanel } from '../ui/GlassPanel'
import { Laurels } from '../ui/Laurels'
import { Medal, type MedalKind } from '../ui/icons/Medal'
import { cn } from '../../lib/cn'

export interface AchievementItem { id: string; title: string; kind: MedalKind; earned: boolean }

export function AchievementsStrip({ earned, items, delay = 0 }: { earned: string[]; items?: AchievementItem[]; delay?: number }) {
  const [all, setAll] = useState(false)
  const listAll: AchievementItem[] = items ?? ACHIEVEMENTS.map((a) => ({ id: a.id, title: a.title, kind: a.kind as MedalKind, earned: earned.includes(a.id) }))
  const earnedCount = listAll.filter((a) => a.earned).length
  const list = all ? listAll : listAll.slice(0, 5)
  return (
    <GlassPanel flourish="silver" delay={delay} className="px-5 py-5 sm:px-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
        <div className="flex shrink-0 items-center gap-4">
          <div className="label-caps text-[11px] [writing-mode:vertical-rl] rotate-180">Achievements</div>
          <Laurels><div className="num text-numeral text-[44px] leading-none">{earnedCount}</div><div className="text-xs text-silver-400">of {listAll.length}</div></Laurels>
        </div>
        <ul className="grid flex-1 grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6">
          <AnimatePresence initial={false}>
            {list.map((a, i) => {
              const ok = a.earned
              return (
                <motion.li key={a.id} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: delay + 0.1 + i * 0.07, type: 'spring', stiffness: 260, damping: 16 }}
                  whileHover={{ y: -4 }} className="flex flex-col items-center text-center">
                  <Medal kind={a.kind} earned={ok} size={58} />
                  <span className={cn('mt-1.5 text-[12px] leading-tight', ok ? 'text-silver-100' : 'text-silver-400/60')}>{a.title}</span>
                </motion.li>
              )
            })}
          </AnimatePresence>
          {!all && listAll.length > 5 && (
            <li className="flex flex-col items-center justify-center">
              <button onClick={() => setAll(true)} className="grid h-[58px] w-[58px] place-items-center rounded-full border border-white/20 bg-white/[.06] font-display text-lg font-semibold text-silver-100 transition hover:border-violet-300/70 hover:bg-white/10">+{listAll.length - 5}</button>
              <span className="mt-1.5 text-[12px] text-silver-400">View all</span>
            </li>
          )}
        </ul>
      </div>
    </GlassPanel>
  )
}
