/** Small utility glyphs: stroke style, 24px grid. Original. */
import type { SVGProps } from 'react'

const base = (p: SVGProps<SVGSVGElement>) => ({
  viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, ...p,
})

export const LockGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.5" r="1" fill="currentColor" /></svg>
)
export const CheckGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base({ strokeWidth: 2.6, ...p })}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)
export const BoltGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" /></svg>
)
export const DiceGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><rect x="4" y="4" width="16" height="16" rx="4" /><circle cx="9" cy="9" r="1" fill="currentColor" /><circle cx="15" cy="15" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>
)
export const BotGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><rect x="5" y="8" width="14" height="11" rx="3" /><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16.5h5" /></svg>
)
export const PlusGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M12 5v14M5 12h14" /></svg>
)
export const LinkGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>
)
export const SwordsGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="m5 5 9 9M19 5l-9 9M4 20l4-4M20 20l-4-4M5 5h3v3M19 5h-3v3" /></svg>
)
export const ChevronGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="m9 6 6 6-6 6" /></svg>
)
export const CloseGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
export const WalletGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M4 8a3 3 0 0 1 3-3h11v4" /><rect x="4" y="8" width="16" height="11" rx="3" /><circle cx="16" cy="13.5" r="1.2" fill="currentColor" /></svg>
)
export const FlameGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9Z" /></svg>
)
export const CrownGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="m4 8 4 4 4-7 4 7 4-4-2 11H6z" /></svg>
)
export const StarGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="m12 3 2.6 6.2 6.4.5-4.9 4.2 1.5 6.3L12 16.8 6.4 20.2 7.9 14 3 9.7l6.4-.5z" /></svg>
)
export const EyeOffGlyph = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.5 4 9.5 6-.4.8-1.2 2-2.4 3.1M6.5 7.6C4.6 9 3.3 10.9 2.5 12c1 2 4.5 6 9.5 6 1.3 0 2.5-.3 3.6-.8M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>
)
