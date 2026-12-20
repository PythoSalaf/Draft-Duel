/** Arena League ladder. Points (Gems) come from Postgres in production; mocked locally. */
export const STEP = 300
export const LEAGUES = ['Bronze', 'Silver', 'Platinum', 'Diamond'] as const
const SUB = ['III', 'II', 'I']

export function leagueOf(points: number) {
  const idx = Math.floor(points / STEP)
  const group = Math.min(Math.floor(idx / 3), LEAGUES.length - 1)
  const maxed = group === LEAGUES.length - 1
  const sub = maxed ? 2 : idx % 3
  const within = (points % STEP) / STEP
  const name = maxed ? 'Diamond' : `${LEAGUES[group]} ${SUB[sub]}`
  const nextName = maxed ? 'Max rank' : sub === 2 ? `${LEAGUES[group + 1]}` : `${LEAGUES[group]} ${SUB[sub + 1]}`
  const toNext = maxed ? 0 : STEP - (points % STEP)
  const labels = maxed ? ['III', 'II', 'I', 'Max'] : [...SUB, LEAGUES[group + 1]]
  const fills = [0, 1, 2, 3].map((i) => (maxed ? 1 : i < sub ? 1 : i === sub ? within : 0))
  return { name, nextName, toNext, labels, fills, group }
}
