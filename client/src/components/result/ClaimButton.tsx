import { Button } from '../ui/Button'
import { CheckGlyph } from '../ui/icons/Glyphs'
import { CoinIcon } from '../ui/icons/CoinIcon'
import { fmtUsd } from '../../lib/format'

export function ClaimButton({ amount, claimed, onClaim }: { amount: number; claimed: boolean; onClaim: () => void }) {
  if (claimed) return <Button size="lg" variant="ghost" disabled className="w-full sm:w-auto"><CheckGlyph width={20} height={20} />Claimed</Button>
  return (
    <Button size="lg" variant={amount > 0 ? 'gold' : 'ghost'} glow={amount > 0} onClick={onClaim} className="w-full sm:w-auto">
      {amount > 0 ? <><CoinIcon size={26} />Claim {fmtUsd(amount)} USDC</> : 'Close out table'}
    </Button>
  )
}
