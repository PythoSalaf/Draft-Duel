import { LockGlyph } from '../ui/icons/Glyphs'

export function PrivacyBadge({ label = 'Picks encrypted' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-gradient-to-b from-white/15 to-white/5 px-3 py-1 font-display text-[13px] font-semibold uppercase tracking-[.14em] text-silver-100 shadow-[inset_0_1px_0_rgba(255,255,255,.25)]">
      <LockGlyph width={14} height={14} />{label}
    </span>
  )
}
