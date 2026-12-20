import { motion, type HTMLMotionProps } from 'framer-motion'
import { cn } from '../../lib/cn'

type Props = Omit<HTMLMotionProps<'button'>, 'ref'> & { variant?: 'primary' | 'gold' | 'ghost'; size?: 'md' | 'lg'; glow?: boolean }

const V = {
  primary: 'bg-gradient-to-b from-violet-400 via-violet-500 to-[#5b21d6] text-white border-violet-300/70 shadow-[0_8px_24px_-6px_rgba(124,58,237,.8),inset_0_1px_0_rgba(255,255,255,.4)]',
  gold: 'bg-gradient-to-b from-[#ffe39a] via-gold-400 to-[#a8720f] text-gold-900 border-[#fff1c2]/70 shadow-[0_8px_24px_-6px_rgba(232,184,74,.7),inset_0_1px_0_rgba(255,255,255,.5)]',
  ghost: 'bg-white/[.06] text-silver-100 border-white/20 hover:bg-white/10 hover:border-violet-300/60',
} as const

export function Button({ variant = 'primary', size = 'md', glow, className, children, disabled, ...rest }: Props) {
  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -2, scale: 1.02 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      disabled={disabled}
      className={cn(
        'group relative inline-flex select-none items-center justify-center gap-2 overflow-hidden rounded-2xl border font-display font-bold uppercase tracking-[.14em] transition-opacity',
        size === 'lg' ? 'h-14 px-6 text-[17px]' : 'h-11 px-5 text-[15px]',
        V[variant], disabled && 'cursor-not-allowed opacity-45 saturate-50', glow && !disabled && 'animate-pulseGlow', className,
      )}
      {...rest}
    >
      <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:animate-sheen group-hover:opacity-100" />
      <span className="relative inline-flex items-center gap-2">{children as React.ReactNode}</span>
    </motion.button>
  )
}
