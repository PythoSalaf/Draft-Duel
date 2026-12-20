import { NavLink, Outlet, Link } from 'react-router-dom'
import { Ambient } from '../ui/Ambient'
import { Logo } from './Logo'
import { WalletButton } from './WalletButton'
import { ToastHost } from './Toast'
import { SwordsGlyph, StarGlyph, BoltGlyph } from '../ui/icons/Glyphs'
import { cn } from '../../lib/cn'

export const DEV = import.meta.env.DEV || import.meta.env.VITE_DEV_PROGRESS === 'true'

const NAV = [
  { to: '/', label: 'Arena', Icon: SwordsGlyph, end: true },
  { to: '/profile', label: 'Profile', Icon: StarGlyph },
  ...(DEV ? [{ to: '/dev/progress', label: 'Progress', Icon: BoltGlyph }] : []),
]

export function AppShell() {
  return (
    <div className="relative min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-xl focus:bg-violet-500 focus:px-4 focus:py-2 focus:font-display focus:text-white">Skip to content</a>
      <Ambient />
      <header className="sticky top-0 z-40 border-b border-white/10 bg-void/70 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="Draft Duel home"><Logo /></Link>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
            {NAV.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }: { isActive: boolean }) => cn('relative rounded-xl px-4 py-2 font-display text-[16px] font-semibold uppercase tracking-[.14em] transition-colors', isActive ? 'text-white' : 'text-silver-400 hover:text-silver-100')}>
                {({ isActive }: { isActive: boolean }) => (<>{label}{isActive && <span className="absolute inset-x-3 -bottom-[13px] h-[2px] bg-gradient-to-r from-transparent via-violet-400 to-transparent" />}</>)}
              </NavLink>
            ))}
          </nav>
          <WalletButton />
        </div>
      </header>
      <main id="main" className="relative z-10 mx-auto max-w-[1200px] px-4 pb-28 pt-6 sm:px-6 sm:pb-16 sm:pt-8"><Outlet /></main>
      <nav aria-label="Mobile navigation" className="fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-2xl border border-violet-300/30 bg-panel-bottom/90 p-1.5 shadow-panel backdrop-blur-xl sm:hidden">
        {NAV.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }: { isActive: boolean }) => cn('flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold uppercase tracking-wider', isActive ? 'bg-violet-500/30 text-white' : 'text-silver-400')}>
            <Icon width={20} height={20} />{label}
          </NavLink>
        ))}
      </nav>
      <ToastHost />
    </div>
  )
}
