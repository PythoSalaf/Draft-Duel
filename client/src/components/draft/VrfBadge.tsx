import { motion } from 'framer-motion'
import { CheckGlyph } from '../ui/icons/Glyphs'

export function VrfBadge({ proof, show }: { proof: string; show: boolean }) {
  return (
    <motion.div initial={false} animate={show ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 12, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      className="inline-flex items-center gap-2.5 rounded-full border border-success/50 bg-success/10 py-1.5 pl-1.5 pr-4 shadow-[0_0_24px_-6px_rgba(61,220,151,.6)]">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-success text-void"><CheckGlyph width={15} height={15} /></span>
      <span className="leading-tight">
        <span className="block font-display text-[15px] font-semibold uppercase tracking-[.12em] text-success">Verified random</span>
        <span className="block font-mono text-[11px] text-silver-400">vrf:{proof.slice(0, 6)}…{proof.slice(-4)}</span>
      </span>
    </motion.div>
  )
}
