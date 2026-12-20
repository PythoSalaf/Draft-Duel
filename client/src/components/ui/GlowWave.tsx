/** ref: img4 to img7. One luminous curve across the lower third of a panel. Decorative. */
import { motion } from 'framer-motion'
import { useUid } from './icons/useUid'

export function GlowWave({ tone = 'violet', className = '' }: { tone?: 'violet' | 'amber'; className?: string }) {
  const u = useUid()
  const [a, b] = tone === 'amber' ? ['#FFB547', '#FFE7A8'] : ['#8B4DF0', '#DCCBFF']
  return (
    <svg aria-hidden viewBox="0 0 800 120" preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[40%] w-full opacity-70 ${className}`}>
      <defs>
        <linearGradient id={`${u}g`} x1="0" x2="1">
          <stop offset="0" stopColor={a} stopOpacity="0" />
          <stop offset=".45" stopColor={a} stopOpacity=".9" />
          <stop offset=".8" stopColor={b} />
          <stop offset="1" stopColor={b} stopOpacity="0" />
        </linearGradient>
        <filter id={`${u}b`}><feGaussianBlur stdDeviation="7" /></filter>
      </defs>
      <motion.path d="M-10 92 C120 70 230 118 380 78 S640 24 810 52" fill="none" stroke={`url(#${u}g)`} strokeWidth="14"
        filter={`url(#${u}b)`} opacity=".6" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease: 'easeOut' }} />
      <motion.path d="M-10 92 C120 70 230 118 380 78 S640 24 810 52" fill="none" stroke={`url(#${u}g)`} strokeWidth="1.8"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, ease: 'easeOut' }} />
      <motion.path d="M-10 104 C140 86 260 124 400 94 S660 40 810 70" fill="none" stroke={`url(#${u}g)`} strokeWidth="1"
        opacity=".55" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease: 'easeOut', delay: .15 }} />
    </svg>
  )
}
