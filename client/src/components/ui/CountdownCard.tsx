/** ref: img1 (bottom card: label + big clock). Chest becomes a coin stack. */
import { GlassPanel } from './GlassPanel'
import { CoinStackIcon } from './icons/CoinStackIcon'
import { fmtClock } from '../../lib/format'
import { cn } from '../../lib/cn'

export function CountdownCard({ label, seconds, urgentBelow = 30, size = 'lg', text }: { label: string; seconds: number; urgentBelow?: number; size?: 'md' | 'lg'; text?: string }) {
  const urgent = seconds <= urgentBelow
  return (
    <GlassPanel hero flourish="silver" wave="violet" className={cn(urgent && 'border-danger/60 shadow-[0_0_40px_-6px_rgba(255,92,122,.55)]')}>
      <div className="flex items-center gap-5 px-6 py-5 sm:gap-7 sm:px-9 sm:py-6">
        <CoinStackIcon size={size === 'lg' ? 84 : 64} />
        <div className="h-14 w-px bg-gradient-to-b from-transparent via-white/25 to-transparent" />
        <div>
          <div className="label-caps text-[12px] sm:text-[13px]">{label}</div>
          <div role="timer" aria-live="off" className={cn('num leading-none', size === 'lg' ? 'text-[56px] sm:text-[72px]' : 'text-[44px]', urgent ? 'text-danger' : 'text-numeral')}>
            {text ?? fmtClock(seconds)}
          </div>
        </div>
      </div>
    </GlassPanel>
  )
}
