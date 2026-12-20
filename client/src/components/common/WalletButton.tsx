import { useGame } from '../../store/gameStore'
import { shortAddr, fmtUsd } from '../../lib/format'
import { Button } from '../ui/Button'
import { WalletGlyph } from '../ui/icons/Glyphs'
import { CoinIcon } from '../ui/icons/CoinIcon'

export function WalletButton() {
  const wallet = useGame((s) => s.wallet)
  const usdc = useGame((s) => s.usdc)
  const connect = useGame((s) => s.connect)
  const disconnect = useGame((s) => s.disconnect)
  if (!wallet) return <Button onClick={connect}><WalletGlyph width={18} height={18} />Connect</Button>
  return (
    <button onClick={disconnect} title="Disconnect" aria-label={`Wallet ${shortAddr(wallet)}, ${fmtUsd(usdc)} USDC. Click to disconnect`}
      className="group flex h-11 items-center gap-2.5 rounded-2xl border border-violet-300/35 bg-white/[.06] pl-2 pr-4 transition hover:border-violet-300/70 hover:bg-white/10">
      <CoinIcon size={30} />
      <span className="text-left leading-none">
        <span className="num block text-[17px] text-silver-100">{fmtUsd(usdc)}</span>
        <span className="mt-0.5 block text-[11px] text-silver-400">{shortAddr(wallet)}</span>
      </span>
    </button>
  )
}
