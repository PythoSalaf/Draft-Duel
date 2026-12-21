import { useEffect, useRef } from 'react'
import {
  useAppKit, useAppKitAccount, useAppKitProvider, useDisconnect,
} from '@reown/appkit/react'
import type { Provider } from '@reown/appkit-adapter-solana/react'
import { useGame } from '../../store/gameStore'
import { api } from '../../lib/api'
import { encodeBase58 } from '../../lib/base58'
import { shortAddr, fmtUsd } from '../../lib/format'
import { Button } from '../ui/Button'
import { WalletGlyph } from '../ui/icons/Glyphs'
import { CoinIcon } from '../ui/icons/CoinIcon'

function WalletButtonInner() {
  const { open } = useAppKit()
  const { address, isConnected, embeddedWalletInfo } = useAppKitAccount({ namespace: 'solana' })
  const { walletProvider } = useAppKitProvider<Provider>('solana')
  const { disconnect } = useDisconnect()
  const storeWallet = useGame((s) => s.wallet)
  const usdc = useGame((s) => s.usdc)
  const authToken = useGame((s) => s.authToken)
  const setAuthToken = useGame((s) => s.setAuthToken)
  const hydrateFromApi = useGame((s) => s.hydrateFromApi)
  const setWallet = useGame((s) => s.setWallet)
  const clearSession = useGame((s) => s.disconnect)
  const toast = useGame((s) => s.toast)
  const signingFor = useRef<string | null>(null)

  const walletName =
    embeddedWalletInfo?.user?.email
    || embeddedWalletInfo?.user?.username
    || embeddedWalletInfo?.authProvider
    || 'Wallet'

  const connectedAddress = isConnected && address ? address : null

  // Keep the game profile in sync with the real wallet address.
  useEffect(() => {
    if (connectedAddress === storeWallet) return
    setWallet(connectedAddress)
    if (connectedAddress) toast({ tone: 'violet', title: 'Wallet connected', body: `Devnet · ${walletName}`, chip: 'Devnet' })
  }, [connectedAddress, storeWallet, setWallet, toast, walletName])

  // Wallet sign-in: ask for a nonce, sign the message, verify and keep the JWT.
  // Sign-in is required by the auth contract (GET /auth/nonce, POST /auth/verify).
  useEffect(() => {
    if (!connectedAddress || authToken || !walletProvider) return
    if (signingFor.current === connectedAddress) return
    signingFor.current = connectedAddress
    let cancelled = false
    ;(async () => {
      try {
        const { nonce, message } = await api.authNonce(connectedAddress)
        const sigBytes = await walletProvider.signMessage(new TextEncoder().encode(message))
        const res = await api.authVerify(connectedAddress, nonce, encodeBase58(sigBytes))
        if (cancelled) return
        setAuthToken(res.token)
        hydrateFromApi()
        toast({ tone: 'success', title: 'Signed in', body: `${walletName} · session saved`, chip: 'Signed' })
      } catch (e) {
        console.warn('wallet sign-in failed', e)
        if (cancelled) return
        signingFor.current = null
        toast({ tone: 'danger', title: 'Sign-in cancelled', body: 'Connect and sign again to save your session.' })
      }
    })()
    return () => { cancelled = true }
  }, [connectedAddress, authToken, walletProvider, setAuthToken, hydrateFromApi, toast, walletName])

  if (!connectedAddress) {
    return (
      <Button onClick={() => open()} aria-haspopup="dialog">
        <WalletGlyph width={18} height={18} />Connect
      </Button>
    )
  }

  return (
    <button
      onClick={async () => { await disconnect(); clearSession() }}
      title="Disconnect"
      aria-label={`Wallet ${shortAddr(connectedAddress)}, ${fmtUsd(usdc)} USDC. Click to disconnect`}
      className="group flex h-11 items-center gap-2.5 rounded-2xl border border-violet-300/35 bg-white/[.06] pl-2 pr-4 transition hover:border-violet-300/70 hover:bg-white/10"
    >
      <CoinIcon size={30} />
      <span className="text-left leading-none">
        <span className="num block text-[17px] text-silver-100">{fmtUsd(usdc)}</span>
        <span className="mt-0.5 block text-[11px] text-silver-400">{shortAddr(connectedAddress)}</span>
      </span>
    </button>
  )
}

export function WalletButton() {
  return <WalletButtonInner />
}
