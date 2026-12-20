import { CoinStackIcon } from '../ui/icons/CoinStackIcon'
import { CountUp } from '../ui/CountUp'
import { fmtUsd } from '../../lib/format'

export function PotDisplay({ pot, fee }: { pot: number; fee: number }) {
  return (
    <div className="flex flex-col items-center text-center">
      <CoinStackIcon size={64} />
      <div className="label-caps mt-1 text-[11px]">Pot</div>
      <div className="num text-numeral-gold text-[34px] leading-none"><CountUp value={pot} format={(n) => fmtUsd(n, 2)} duration={0.6} /></div>
      <div className="mt-1 text-xs text-silver-400">{fmtUsd(fee, 0)} USDC entry</div>
    </div>
  )
}
