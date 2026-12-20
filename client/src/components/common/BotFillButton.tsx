import { useGame } from '../../store/gameStore'
import { Button } from '../ui/Button'
import { BotGlyph } from '../ui/icons/Glyphs'

export function BotFillButton() {
  const fill = useGame((s) => s.fillBots)
  const t = useGame((s) => s.table)
  const full = !t || t.seats.length >= t.maxPlayers
  return <Button variant="ghost" onClick={fill} disabled={full || t?.botFill}><BotGlyph width={18} height={18} />{t?.botFill ? 'Seating bots…' : 'Fill with bots'}</Button>
}
