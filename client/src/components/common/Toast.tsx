import { AnimatePresence, motion } from 'framer-motion'
import { useGame } from '../../store/gameStore'
import { CheckGlyph, BoltGlyph, CloseGlyph } from '../ui/icons/Glyphs'
import { Chip } from '../ui/Chip'
import { cn } from '../../lib/cn'

export function ToastHost() {
  const toasts = useGame((s) => s.toasts)
  const dismiss = useGame((s) => s.dismissToast)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:px-6" role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 30, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95 }} transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className={cn('pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-card border bg-gradient-to-b p-3.5 pr-9 shadow-panel backdrop-blur-md',
              t.tone === 'success' ? 'border-success/50 from-[#0f3a33]/95 to-[#0a1c26]/95' : t.tone === 'danger' ? 'border-danger/50 from-[#3a1030]/95 to-[#1c0a26]/95' : 'border-violet-300/40 from-panel-top/95 to-panel-bottom/95')}>
            <span className={cn('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full', t.tone === 'success' ? 'bg-success text-void' : t.tone === 'danger' ? 'bg-danger text-void' : 'bg-violet-500 text-white')}>
              {t.tone === 'success' ? <CheckGlyph width={16} height={16} /> : <BoltGlyph width={16} height={16} />}
            </span>
            <div className="min-w-0">
              <div className="font-display text-[17px] font-semibold leading-tight text-silver-100">{t.title}</div>
              {t.body && <div className="mt-0.5 text-[13px] leading-snug text-silver-400">{t.body}</div>}
              {t.chip && <Chip tone="silver" className="mt-1.5 !text-[12px]">{t.chip}</Chip>}
            </div>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="absolute right-2 top-2 text-silver-400 hover:text-white"><CloseGlyph width={16} height={16} /></button>
            <motion.span className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-violet-400/80" initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: 4.2, ease: 'linear' }} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
