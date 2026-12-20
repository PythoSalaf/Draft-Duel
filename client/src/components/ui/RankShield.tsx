/** ref: img4, img5 (silver shield). Micro version carries a rank number. */
import { ShieldIcon } from './icons/ShieldIcon'

export function RankShield({ rank, size = 40 }: { rank?: number; size?: number }) {
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <ShieldIcon size={size} wings={false} />
      {rank !== undefined && (
        <span className="absolute font-display text-[0.42em] font-bold text-white drop-shadow" style={{ fontSize: size * 0.42, marginTop: -size * 0.04 }}>{rank}</span>
      )}
    </div>
  )
}
