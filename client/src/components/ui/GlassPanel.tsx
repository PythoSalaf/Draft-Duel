/** ref: img4, img5 (glass panel language). 28px hero / 20px inner radius. */
import { motion, type HTMLMotionProps } from 'framer-motion'
import { cn } from '../../lib/cn'
import { Flourish } from './Flourish'
import { GlowWave } from './GlowWave'

type Props = Omit<HTMLMotionProps<'div'>, 'ref'> & {
  hero?: boolean
  tone?: 'violet' | 'gold' | 'danger' | 'success'
  flourish?: 'silver' | 'gold' | false
  wave?: 'violet' | 'amber' | false
  interactive?: boolean
  delay?: number
}

const TONES = {
  violet: 'border-violet-300/35 from-panel-top/85 to-panel-bottom/85',
  gold: 'border-[#c98b3c]/40 from-[#2a1a0d]/90 to-gold-900/95',
  danger: 'border-danger/40 from-[#3a1030]/85 to-[#1c0a26]/90',
  success: 'border-success/40 from-[#103a3a]/80 to-[#0a1c26]/90',
} as const

export function GlassPanel({
  hero, tone = 'violet', flourish = false, wave = false, interactive, delay = 0, className, children, ...rest
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay }}
      whileHover={interactive ? { y: -3 } : undefined}
      whileTap={interactive ? { scale: 0.99 } : undefined}
      className={cn(
        'group relative border bg-gradient-to-b shadow-panel backdrop-blur-md',
        hero ? 'rounded-hero' : 'rounded-card',
        TONES[tone],
        interactive && 'cursor-pointer transition-[border-color,box-shadow] hover:border-violet-300/60 hover:shadow-glow',
        className,
      )}
      {...rest}
    >
      {/* soft top highlight */}
      <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', hero ? 'rounded-hero' : 'rounded-card')}>
        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[.06] to-transparent" />
        {interactive && <div className="absolute inset-y-0 -left-1/2 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:animate-sheen group-hover:opacity-100" />}
        {wave && <GlowWave tone={wave} />}
      </div>
      {flourish && (
        <>
          <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-[58%]"><Flourish tone={flourish} width={hero ? 190 : 150} /></div>
          <div className="absolute bottom-0 left-1/2 z-10 -translate-x-1/2 translate-y-[58%]"><Flourish tone={flourish} width={hero ? 190 : 150} flip /></div>
        </>
      )}
      <div className="relative">{children as React.ReactNode}</div>
    </motion.div>
  )
}
