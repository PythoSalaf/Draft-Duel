import { useState } from 'react'
import { GlassPanel } from '../ui/GlassPanel'
import { Button } from '../ui/Button'
import { DealFan } from './DealFan'
import { PlusGlyph, BotGlyph, LinkGlyph } from '../ui/icons/Glyphs'
import { PrivacyBadge } from '../draft/PrivacyBadge'

export function HeroPlay({ onCreate, onBots, onJoin }: { onCreate: () => void; onBots: () => void; onJoin: (code: string) => void }) {
  const [code, setCode] = useState('')
  return (
    <GlassPanel hero wave="violet" flourish="silver" className="h-full">
      <div className="grid items-center gap-6 px-6 py-9 sm:px-10 md:grid-cols-[1.25fr_1fr]">
        <div>
          <PrivacyBadge label="Hidden draft · verified random" />
          <h1 className="num text-silver-grad mt-3 text-[52px] leading-[.95] sm:text-[72px]">Draft.<br />Hide.<br />Duel.</h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-silver-400">Get dealt five long-tail tokens, secretly pick three, then watch five minutes of live prices. All baskets flip at once.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" glow onClick={onBots}><BotGlyph width={22} height={22} />Play vs bots</Button>
            <Button size="lg" variant="ghost" onClick={onCreate}><PlusGlyph width={20} height={20} />Create table</Button>
          </div>
          <form className="mt-4 flex max-w-sm gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) onJoin(code) }}>
            <label className="sr-only" htmlFor="code">Table code</label>
            <div className="relative flex-1">
              <LinkGlyph width={18} height={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-silver-400" />
              <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} placeholder="Table code (try BLOOD7)"
                className="num h-11 w-full rounded-xl border border-white/15 bg-black/30 pl-10 pr-3 text-[16px] uppercase tracking-widest text-silver-100 placeholder:normal-case placeholder:tracking-normal placeholder:text-silver-400/60 focus:border-violet-300/70 focus:outline-none" />
            </div>
            <Button type="submit" variant="ghost">Join</Button>
          </form>
        </div>
        <div className="hidden md:block"><DealFan /></div>
      </div>
    </GlassPanel>
  )
}
