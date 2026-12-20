/** ref: img4, img5 (4-segment league bar: III, II, I, next tier). */
import { PillProgress } from './PillProgress'

export function TierBar({ labels, fills }: { labels: string[]; fills: number[] }) {
  return (
    <div>
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {fills.map((f, i) => <PillProgress key={i} value={f} height={9} delay={0.2 + i * 0.12} />)}
      </div>
      <div className="mt-2 grid grid-cols-4 gap-2 sm:gap-3">
        {labels.map((l, i) => (
          <div key={l} className="flex items-center gap-1.5 text-[13px] text-silver-400">
            <span className={i === labels.length - 1 ? '' : 'text-silver-100'}>{l}</span>
            {i < labels.length - 1 && <span className="hidden h-px flex-1 bg-gradient-to-r from-white/25 to-transparent sm:block" />}
          </div>
        ))}
      </div>
    </div>
  )
}
