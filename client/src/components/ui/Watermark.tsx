/** ref: img1 to img4 (oversized vertical word at screen edge). Word = current phase. */
import { AnimatePresence, motion } from 'framer-motion'

export function Watermark({ word }: { word: string }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-y-0 right-0 z-0 hidden w-[14vw] overflow-hidden select-none sm:block">
      <AnimatePresence mode="wait">
        <motion.div
          key={word}
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -60 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="absolute right-[-1vw] top-0 flex h-full items-center font-display font-bold uppercase leading-none text-white/[.035]"
          style={{ writingMode: 'vertical-rl', fontSize: 'min(18vw, 28vh)', letterSpacing: '.04em' }}
        >
          {word}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
