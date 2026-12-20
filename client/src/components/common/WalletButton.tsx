import { useEffect, useRef, useState } from 'react'
import {
  useConnect, useConnectedWallet, useDisconnect, useWallets, WalletReadyGate,
} from '@solana/kit-plugin-wallet/react'
import { useGame } from '../../store/gameStore'
import { shortAddr, fmtUsd } from '../../lib/format'
import { solanaClient } from '../../lib/solana'
import { Button } from '../ui/Button'
import { WalletGlyph } from '../ui/icons/Glyphs'
import { CoinIcon } from '../ui/icons/CoinIcon'
import { cn } from '../../lib/cn'

function errText(e: unknown) {
  return e instanceof Error ? e.message : 'Connection failed. Try again.'
}

function WalletButtonInner() {
  const wallets = useWallets(solanaClient)
  const connected = useConnectedWallet(solanaClient)
  const { dispatch: connect, isRunning, error } = useConnect(solanaClient)
  const { dispatch: disconnect } = useDisconnect(solanaClient)
  const storeWallet = useGame((s) => s.wallet)
  const usdc = useGame((s) => s.usdc)
  const setWallet = useGame((s) => s.setWallet)
  const clearSession = useGame((s) => s.disconnect)
  const toast = useGame((s) => s.toast)
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const address = connected?.account.address ?? null
  const walletName = connected?.wallet.name ?? 'Wallet'

  // Keep the game profile in sync with the real wallet address.
  useEffect(() => {
    if (address === storeWallet) return
    setWallet(address)
    if (address) toast({ tone: 'violet', title: 'Wallet connected', body: `Devnet · ${walletName}`, chip: 'Devnet' })
  }, [address, storeWallet, setWallet, toast, walletName])

  useEffect(() => {
    if (error) toast({ tone: 'danger', title: 'Wallet connection failed', body: errText(error) })
  }, [error, toast])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [open])

  const pick = (w: (typeof wallets)[number]) => {
    if (isRunning) return
    connect(w)
    setOpen(false)
  }

  if (!address) {
    return (
      <div ref={menuRef} className="relative">
        <Button onClick={() => setOpen((v) => !v)} disabled={isRunning} aria-expanded={open} aria-haspopup="menu">
          <WalletGlyph width={18} height={18} />{isRunning ? 'Connecting…' : 'Connect'}
        </Button>
        {open && (
          <div role="menu" aria-label="Choose a wallet"
            className="absolute right-0 top-[calc(100%+10px)] z-50 w-60 rounded-2xl border border-violet-300/35 bg-panel-bottom/95 p-2 shadow-panel backdrop-blur-xl">
            {wallets.length === 0 ? (
              <p className="px-3 py-3 text-[13px] leading-relaxed text-silver-400">
                No Solana wallet found. Install Phantom, Solflare or Backpack, then reload this page.
              </p>
            ) : wallets.map((w) => (
              <button key={w.name} role="menuitem" onClick={() => pick(w)} disabled={isRunning}
                className={cn('flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[15px] text-silver-100 transition hover:bg-white/10', isRunning && 'cursor-not-allowed opacity-50')}>
                <img src={w.icon} alt="" className="h-5 w-5 rounded" />
                <span className="font-display font-semibold uppercase tracking-[.1em]">{w.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <button onClick={() => { disconnect(); clearSession() }} title="Disconnect" aria-label={`Wallet ${shortAddr(address)}, ${fmtUsd(usdc)} USDC. Click to disconnect`}
      className="group flex h-11 items-center gap-2.5 rounded-2xl border border-violet-300/35 bg-white/[.06] pl-2 pr-4 transition hover:border-violet-300/70 hover:bg-white/10">
      <CoinIcon size={30} />
      <span className="text-left leading-none">
        <span className="num block text-[17px] text-silver-100">{fmtUsd(usdc)}</span>
        <span className="mt-0.5 block text-[11px] text-silver-400">{shortAddr(address)}</span>
      </span>
    </button>
  )
}

export function WalletButton() {
  return (
    <WalletReadyGate client={solanaClient} fallback={<div className="h-11 w-[104px] rounded-2xl border border-white/10 bg-white/[.04]" aria-hidden />}>
      <WalletButtonInner />
    </WalletReadyGate>
  )
}
