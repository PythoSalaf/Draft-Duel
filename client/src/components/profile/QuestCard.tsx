/** ref: img2, img3 (daily quest cards): reward chip, green check when done, ACTIVE badge, thin bar. */
import { motion } from 'framer-motion'
import { GlassPanel } from '../ui/GlassPanel'
import { Chip } from '../ui/Chip'
import { StatusBadge } from '../ui/StatusBadge'
import { PillProgress } from '../ui/PillProgress'
import { CheckGlyph, SwordsGlyph, CrownGlyph, BoltGlyph } from '../ui/icons/Glyphs'
import { GemIcon } from '../ui/icons/GemIcon'

const ART = { 'q-play': SwordsGlyph, 'q-win': CrownGlyph, 'q-green': BoltGlyph } as const
const BG = {
  'q-play': 'from-[#3b2a8f] via-[#2a1766] to-[#150a38]',
  'q-win': 'from-[#5a2a8f] via-[#3a1766] to-[#1a0a38]',
  'q-green': 'from-[#1f3a8f] via-[#241766] to-[#12093a]',
} as const

export function QuestCard({ id, title, desc, progress, target, reward, active, delay = 0 }: {
  id: keyof typeof ART; title: string; desc: string; progress: number; target: number; reward: number; active?: boolean; delay?: number
}) {
  const done = progress >= target
  const Art = ART[id]
  return (
    <GlassPanel interactive delay={delay} className="overflow-hidden">
      <div className={`relative h-[104px] overflow-hidden rounded-t-card bg-gradient-to-br ${BG[id]}`}>
        <Art aria-hidden className="absolute -right-3 -top-1 h-28 w-28 text-white/10" strokeWidth={1.2} />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_90%_at_30%_100%,rgba(167,139,250,.35),transparent)]" />
        <div className="absolute left-3 top-3"><Chip tone="violet"><GemIcon size={14} />+{reward}</Chip></div>
        <div className="absolute right-3 top-3">
          {done ? (
            <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} className="grid h-8 w-8 place-items-center rounded-full bg-success text-void shadow-[0_0_16px_rgba(61,220,151,.7)]"><CheckGlyph width={17} height={17} /></motion.span>
          ) : active ? <StatusBadge tone="active">Active</StatusBadge> : null}
        </div>
      </div>
      <div className="px-4 pb-4 pt-3">
        <div className="num text-[21px] leading-tight text-silver-100">{title}</div>
        <div className="mt-0.5 text-[13px] text-silver-400">{desc}</div>
        <div className="mt-3 flex items-center gap-3">
          <PillProgress value={progress / target} tone={done ? 'success' : 'violet'} height={6} delay={delay + 0.2} />
          <span className="num whitespace-nowrap text-[14px] text-silver-100">{Math.min(progress, target)} / {target}</span>
        </div>
      </div>
    </GlassPanel>
  )
}
