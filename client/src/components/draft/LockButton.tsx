import { Button } from '../ui/Button'
import { LockGlyph } from '../ui/icons/Glyphs'

export function LockButton({ count, locked, onLock }: { count: number; locked: boolean; onLock: () => void }) {
  if (locked) return <Button size="lg" variant="ghost" disabled className="w-full"><LockGlyph width={20} height={20} />Locked, waiting for table</Button>
  return (
    <Button size="lg" className="w-full" disabled={count !== 3} glow={count === 3} onClick={onLock}>
      <LockGlyph width={20} height={20} />{count === 3 ? 'Lock my picks' : `Pick ${3 - count} more`}
    </Button>
  )
}
