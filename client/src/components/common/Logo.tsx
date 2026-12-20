import { GemIcon } from '../ui/icons/GemIcon'

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <GemIcon size={34} />
      <span className="num text-[26px] uppercase leading-none tracking-[.08em] text-silver-100">Draft <span className="text-violet-400">Duel</span></span>
    </span>
  )
}
