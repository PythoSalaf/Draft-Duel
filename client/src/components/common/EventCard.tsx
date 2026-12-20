/** ref: img3 (event card "Blood Moon Night"). Moon and skyline are original CSS/SVG. */
import { GlassPanel } from '../ui/GlassPanel'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { StatusBadge } from '../ui/StatusBadge'

export function EventCard({ onJoin }: { onJoin: () => void }) {
  return (
    <GlassPanel tone="danger" interactive className="h-full overflow-hidden" onClick={onJoin} role="button" tabIndex={0} aria-label="Join the Blood Moon Night event" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onJoin() } }}>
      <div className="relative flex h-full min-h-[240px] flex-col justify-between overflow-hidden rounded-card p-5">
        <div aria-hidden className="absolute -right-6 -top-6 h-40 w-40 rounded-full bg-[radial-gradient(circle_at_35%_35%,#ff5c7a,#b3122e_55%,#4a0818)] shadow-[0_0_80px_20px_rgba(179,18,46,.55)]" />
        <svg aria-hidden viewBox="0 0 300 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-16 w-full text-[#0b0618]">
          <path fill="currentColor" d="M0 60V38h20v-8h8v8h14V22l6-8 6 8v16h14V30h10v8h16V18l5-10 5 10v20h18v-6h12v6h12V24l6-9 6 9v14h20v-8h10v8h14V28h8v10h20V12l6-10 6 10v26h18v-8h14v30z" />
        </svg>
        <div className="relative flex items-center gap-2"><StatusBadge tone="open" pulse>Open</StatusBadge><span className="label-caps text-[11px] !text-silver-100/80">Event · 2 of 4 seated</span></div>
        <div className="relative">
          <div className="num text-[40px] leading-[.95] text-silver-100 drop-shadow">Blood Moon<br />Night</div>
          <div className="mt-2 flex items-center gap-2"><Chip tone="gold">25 USDC entry</Chip><Chip tone="silver">Pot 100</Chip></div>
        </div>
        <Button className="relative mb-6 mt-3 self-start" onClick={(e: React.MouseEvent) => { e.stopPropagation(); onJoin() }}>Join</Button>
      </div>
    </GlassPanel>
  )
}
