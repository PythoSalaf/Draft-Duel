/** Ambient backdrop: dark gradient + large blurred violet glow. Slow drift (backdrop only). */
export function Ambient({ event = false }: { event?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-0 overflow-hidden bg-void">
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-10%,#241158_0%,#120b2b_45%,#070a14_100%)]" />
      <div className="absolute -left-[10%] top-[8%] h-[60vmax] w-[60vmax] animate-drift rounded-full bg-violet-500/20 blur-[120px]" />
      <div className="absolute -right-[15%] bottom-[-10%] h-[50vmax] w-[50vmax] animate-drift rounded-full bg-[#4c1d95]/25 blur-[140px]" style={{ animationDelay: '-9s' }} />
      {event && <div className="absolute right-[8%] top-[6%] h-[22vmax] w-[22vmax] rounded-full bg-blood/30 blur-[90px]" />}
      <div className="absolute inset-0 opacity-[.35]" style={{
        backgroundImage:
          'radial-gradient(1px 1px at 12% 18%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 78% 12%, #fff 50%, transparent 51%), radial-gradient(1.2px 1.2px at 44% 36%, #c4b5fd 50%, transparent 51%), radial-gradient(1px 1px at 88% 52%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 26% 70%, #c4b5fd 50%, transparent 51%), radial-gradient(1px 1px at 62% 84%, #fff 50%, transparent 51%), radial-gradient(1.2px 1.2px at 6% 90%, #fff 50%, transparent 51%)',
      }} />
      <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_50%,transparent_55%,rgba(0,0,0,.55)_100%)]" />
    </div>
  )
}
