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

export interface LeagueTier { id: string; name: string; minPoints: number }

/** Same shape as leagueOf, computed from the backend ladder (GET /leagues). */
export function leagueFromTiers(tiers: LeagueTier[], points: number) {
  const list = [...tiers].sort((a, b) => a.minPoints - b.minPoints)
  if (!list.length) return leagueOf(points)
  let idx = 0
  for (let i = 0; i < list.length; i++) if (points >= list[i].minPoints) idx = i
  const cur = list[idx]
  const next = list[idx + 1]
  const maxed = !next
  const toNext = maxed ? 0 : Math.max(0, next.minPoints - points)
  const within = maxed ? 1 : (points - cur.minPoints) / Math.max(1, next.minPoints - cur.minPoints)
  const groupStart = Math.floor(idx / 3) * 3
  const sub = maxed ? Math.min(2, idx - groupStart) : idx - groupStart
  const nextGroupName = maxed
    ? 'Max'
    : (list[Math.min(list.length - 1, groupStart + 3)].name.split(' ')[0] ?? 'Max')
  const labels = maxed ? ['III', 'II', 'I', 'Max'] : [...SUB, nextGroupName]
  const fills = [0, 1, 2, 3].map((i) => (maxed ? 1 : i < sub ? 1 : i === sub ? Math.min(1, Math.max(0, within)) : 0))
  return {
    name: cur.name,
    nextName: maxed ? 'Max rank' : next.name,
    toNext,
    labels,
    fills,
    group: Math.floor(idx / 3),
  }
}
