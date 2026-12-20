/** ref: img2, img3 (achievement medals). Original ring + glyph medals. */
import { useUid } from './useUid'
import { CrownGlyph, FlameGlyph, BoltGlyph, StarGlyph, SwordsGlyph, LockGlyph } from './Glyphs'

export type MedalKind = 'crown' | 'flame' | 'bolt' | 'star' | 'swords' | 'lock'
const G = { crown: CrownGlyph, flame: FlameGlyph, bolt: BoltGlyph, star: StarGlyph, swords: SwordsGlyph, lock: LockGlyph }
const HUE: Record<MedalKind, [string, string]> = {
  crown: ['#E8B84A', '#7A4C08'], flame: ['#FF8A5C', '#7A1F0A'], bolt: ['#7DD3FC', '#0B3D63'],
  star: ['#C4B5FD', '#3B1A8F'], swords: ['#E9E6F5', '#4C4868'], lock: ['#A9A5C2', '#2A2742'],
}

export function Medal({ kind, size = 56, earned = true }: { kind: MedalKind; size?: number; earned?: boolean }) {
  const u = useUid()
  const [a, b] = HUE[kind]
  const Icon = G[kind]
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size, filter: earned ? undefined : 'grayscale(1) brightness(.6)' }}>
      <svg viewBox="0 0 64 64" className="absolute inset-0" aria-hidden>
        <defs>
          <linearGradient id={`${u}r`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" /><stop offset=".4" stopColor="#CFCBE6" /><stop offset="1" stopColor="#7C7799" />
          </linearGradient>
          <radialGradient id={`${u}f`} cx=".35" cy=".3" r=".9">
            <stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill={`url(#${u}r)`} />
        <circle cx="32" cy="32" r="25" fill={`url(#${u}f)`} />
        <circle cx="32" cy="32" r="25" fill="none" stroke="#fff" strokeOpacity=".35" />
        <path d="M12 22A24 24 0 0 1 32 8" stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <Icon className="relative text-white drop-shadow" width={size * 0.42} height={size * 0.42} />
    </div>
  )
}
