import { create } from 'zustand'
import { api, setAuthToken as setApiAuthToken } from '../lib/api'
import { isBackendTableId } from '../hooks/useTableLive'
import { persist } from 'zustand/middleware'
import {
  BOT_NAMES, OPEN_LISTINGS, PAYOUT, TOKENS, makeProof, makeWallet, perPickBps, scoreBps, secrets, shuffle, stepPrices,
} from '../mocks/engine'

export type Status = 'Open' | 'Dealing' | 'Drafting' | 'Live' | 'Settled'
export const PHASES: Status[] = ['Open', 'Dealing', 'Drafting', 'Live', 'Settled']
export const DRAFT_SECS = 30
export const DEAL_MS = 4200

export interface Seat { player: string; handle: string; isBot: boolean; locked: boolean }
export interface BoardRow { player: string; handle: string; isBot: boolean; rank: number; scoreBps: number }
export interface RevealRow extends BoardRow { picks: number[]; perPick: number[]; payout: number }

export interface Table {
  id: string; num: number; code: string; name: string; event: boolean
  status: Status; entryFee: number; maxPlayers: number; seats: Seat[]; pot: number
  pool: number[]; startPrices: number[]; endPrices: number[]; prices: number[]; history: number[][]
  dealEnd: number; draftDeadline: number; roundEnd: number; roundSecs: number
  vrfProof: string; myHand: number[]; myPicks: number[]
  board: BoardRow[]; reveal: RevealRow[] | null; claimed: boolean
  botFill: boolean; nextBotAt: number; lastPriceAt: number
}

export interface Toast { id: number; tone: 'violet' | 'success' | 'danger'; title: string; body?: string; chip?: string }

export const QUESTS = [
  { id: 'q-play', title: 'Table regular', desc: 'Play 3 duels', target: 3, reward: 150 },
  { id: 'q-win', title: 'First blood', desc: 'Win 1 duel', target: 1, reward: 250 },
  { id: 'q-green', title: 'Sharp eye', desc: 'Finish a duel up 3% or more', target: 1, reward: 120 },
] as const

export const ACHIEVEMENTS = [
  { id: 'a-first', title: 'First duel', kind: 'swords' },
  { id: 'a-win', title: 'First win', kind: 'crown' },
  { id: 'a-streak', title: 'Hat trick', kind: 'flame' },
  { id: 'a-green', title: 'All green', kind: 'bolt' },
  { id: 'a-high', title: 'High roller', kind: 'star' },
  { id: 'a-bots', title: 'Bot slayer', kind: 'lock' },
  { id: 'a-ten', title: 'Veteran', kind: 'swords' },
  { id: 'a-pot', title: 'Big pot', kind: 'crown' },
] as const

export interface HistoryRow { id: string; at: number; rank: number; players: number; payout: number; fee: number; scoreBps: number }
export interface ServerQuest { id: string; title: string; desc: string; progress: number; target: number; xp: number; done: boolean; kind: string }
export interface ServerAchievement { id: string; title: string; icon: string; earned: boolean }
export interface LeagueTier { id: string; name: string; minPoints: number }
export interface BackendTableRow { table_pda: string; host: string; status: string; entry_fee: string; max_players: number; player_count: number; pot: string }
export interface BackendSeat { player: string; is_bot: boolean; locked: boolean; rank: number | null; score_bps: string | null }
export interface BackendTable { table: Record<string, unknown>; seats: BackendSeat[] }

interface Profile {
  wallet: string | null; handle: string; usdc: number; points: number
  quests: Record<string, number>; questsDay: string
  achievements: string[]; played: number; wins: number; streak: number; history: HistoryRow[]
}

interface Store extends Profile {
  table: Table | null
  toasts: Toast[]
  tableCount: number
  authToken: string | null
  livePrices: Record<number, number>
  setLivePrices: (map: Record<number, number>) => void
  serverQuests: ServerQuest[] | null
  serverAchievements: ServerAchievement[] | null
  leagues: LeagueTier[] | null
  serverTable: BackendTable | null
  serverLeaderboard: BackendSeat[] | null
  setServerTable: (payload: BackendTable | null) => void
  setServerLeaderboard: (rows: BackendSeat[] | null) => void
  setAuthToken: (token: string | null) => void
  hydrateFromApi: () => Promise<void>
  joinBackendTable: (row: BackendTableRow) => string | null
  setWallet: (wallet: string | null) => void
  disconnect: () => void
  toast: (t: Omit<Toast, 'id'>) => void
  dismissToast: (id: number) => void
  createTable: (o: { entryFee: number; maxPlayers: number; roundSecs: number; bots: boolean }) => Promise<string | null>
  joinListing: (listingId: string) => string | null
  joinByCode: (code: string) => string | null
  fillBots: () => void
  startTable: () => void
  togglePick: (pos: number) => void
  lockPicks: () => void
  leaveTable: () => void
  claim: () => void
  tick: () => void
}

const today = () => new Date().toISOString().slice(0, 10)
const shortHost = (host: string) => (host.length > 8 ? `${host.slice(0, 4)}…${host.slice(-4)}` : host)
let toastSeq = 1
let tableSeq = 7

const fresh = (): Profile => ({
  wallet: null, handle: 'Rookie', usdc: 250, points: 1240, quests: {}, questsDay: today(),
  achievements: ['a-first'], played: 4, wins: 1, streak: 0, history: [],
})

export const useGame = create<Store>()(
  persist(
    (set, get) => {
      const pay = (n: number) => set((s) => ({ usdc: +(s.usdc - n).toFixed(2) }))
      const newTable = (o: { name: string; event?: boolean; entryFee: number; maxPlayers: number; roundSecs: number; code?: string }): Table => {
        const s = get()
        const num = tableSeq++
        return {
          id: `t${num}-${Math.random().toString(36).slice(2, 6)}`, num,
          code: o.code ?? Math.random().toString(36).slice(2, 8).toUpperCase(),
          name: o.name, event: !!o.event, status: 'Open', entryFee: o.entryFee, maxPlayers: o.maxPlayers,
          seats: [{ player: s.wallet!, handle: s.handle, isBot: false, locked: false }], pot: o.entryFee,
          pool: [], startPrices: [], endPrices: [], prices: [], history: [],
          dealEnd: 0, draftDeadline: 0, roundEnd: 0, roundSecs: o.roundSecs, vrfProof: '',
          myHand: [], myPicks: [], board: [], reveal: null, claimed: false,
          botFill: false, nextBotAt: 0, lastPriceAt: 0,
        }
      }
      const guard = (fee: number) => {
        const s = get()
        if (!s.wallet) {
          s.toast({ tone: 'danger', title: 'Wallet not connected', body: 'Connect a Solana wallet to join a table.' })
          return false
        }
        if (get().usdc < fee) {
          s.toast({ tone: 'danger', title: 'Not enough Gold', body: `You need ${fee} USDC to join this table.` })
          return false
        }
        return true
      }
      const addBot = (t: Table): Table => {
        const used = new Set(t.seats.map((x) => x.handle))
        const name = BOT_NAMES.find((n) => !used.has(n)) ?? `Bot${t.seats.length}`
        return { ...t, seats: [...t.seats, { player: `bot_${makeWallet().slice(0, 8)}`, handle: name, isBot: true, locked: false }], pot: t.pot + t.entryFee }
      }
      const rankAll = (t: Table, now: number[]): BoardRow[] => {
        const sec = secrets.get(t.id)!
        const rows = t.seats.map((s) => ({
          player: s.player, handle: s.handle, isBot: s.isBot,
          scoreBps: scoreBps(sec.picks[s.player] ?? [], t.startPrices, now), submit: sec.submit[s.player] ?? 0,
        }))
        rows.sort((a, b) => b.scoreBps - a.scoreBps || a.submit - b.submit)
        return rows.map((r, i) => ({ player: r.player, handle: r.handle, isBot: r.isBot, scoreBps: r.scoreBps, rank: i + 1 }))
      }

      return {
        ...fresh(),
        table: null, toasts: [], tableCount: 0, authToken: null, livePrices: {}, serverQuests: null, serverAchievements: null,
        leagues: null, serverTable: null, serverLeaderboard: null,

        // Live USD prices from GET /prices/stream, keyed by local token id.
        setLivePrices: (map) => set((s) => ({ livePrices: { ...s.livePrices, ...map } })),
        setServerTable: (payload) => set({ serverTable: payload }),
        setServerLeaderboard: (rows) => set({ serverLeaderboard: rows }),

        setAuthToken: (token) => {
          setApiAuthToken(token)
          set({ authToken: token })
        },
        // Pull the real profile, quests, achievements and history from the backend.
        hydrateFromApi: async () => {
          if (!get().authToken) return
          try {
            const [me, questsRes, achRes, historyRes, leaguesRes] = await Promise.all([
              api.me(), api.meQuests(), api.meAchievements(), api.meHistory(), api.leagues().catch(() => null),
            ])
            const leagues: LeagueTier[] = Array.isArray(leaguesRes)
              ? leaguesRes.map((l: any) => ({ id: String(l.id), name: String(l.name), minPoints: Number(l.minPoints ?? 0) }))
              : []
            const serverQuests: ServerQuest[] = (questsRes?.quests ?? []).map((q: any) => ({
              id: String(q.id), title: String(q.title),
              desc: q.kind === 'games_played' ? 'Play tables' : q.kind === 'wins' ? 'Win duels' : q.kind === 'claims' ? 'Claim a payout' : 'Complete the task',
              progress: Number(q.progress ?? 0), target: Number(q.target ?? 1), xp: Number(q.xp ?? 0), done: !!q.done, kind: String(q.kind ?? ''),
            }))
            const serverAchievements: ServerAchievement[] = (achRes?.achievements ?? []).map((a: any) => ({
              id: String(a.id), title: String(a.title), icon: String(a.icon ?? ''), earned: !!a.earned,
            }))
            const history: HistoryRow[] = (historyRes?.history ?? []).map((r: any) => {
              const players = Number(r.max_players ?? 0)
              const rank = Number(r.rank ?? 0)
              const payout = rank >= 1 ? +((Number(r.pot ?? 0) * (PAYOUT[players]?.[rank - 1] ?? 0)) / 100).toFixed(2) : 0
              return {
                id: String(r.table_pda ?? r.id),
                at: Date.parse(r.updated_at ?? '') || Date.now(),
                rank, players, payout,
                fee: Number(r.entry_fee ?? 0),
                scoreBps: Math.round(Number(r.score_bps ?? 0)),
              }
            })
            set((s) => ({
              points: typeof me?.points === 'number' ? me.points : s.points,
              handle: me?.handle || s.handle,
              serverQuests: serverQuests.length ? serverQuests : s.serverQuests,
              serverAchievements: serverAchievements.length ? serverAchievements : s.serverAchievements,
              leagues: leagues.length ? leagues : s.leagues,
              history: history.length ? history : s.history,
            }))
          } catch (e) { console.warn('profile hydrate failed', e) }
        },
        // Join a table that was indexed from the backend (GET /tables).
        joinBackendTable: (row) => {
          const fee = Number(row.entry_fee)
          if (!Number.isFinite(fee) || fee <= 0 || !guard(fee)) return null
          const max = Math.max(2, Math.min(4, Number(row.max_players) || 4))
          let t = newTable({ name: 'Open table', entryFee: fee, maxPlayers: max, roundSecs: 300, code: row.table_pda.slice(0, 6).toUpperCase() })
          const seated = Math.max(0, Math.min(max - 1, (Number(row.player_count) || 1) - 1))
          t = { ...t, seats: [], pot: 0 }
          for (let i = 0; i < seated; i++) t = addBot(t)
          t.seats = [
            { player: row.host, handle: shortHost(row.host), isBot: true, locked: false },
            ...t.seats,
            { player: get().wallet!, handle: get().handle, isBot: false, locked: false },
          ]
          t = { ...t, id: row.table_pda, pot: fee * t.seats.length }
          pay(fee)
          set({ table: t })
          api.joinTable(row.table_pda).catch((e) => console.warn('backend join failed', e))
          return t.id
        },
        setWallet: (wallet) => set((s) => ({ wallet, table: wallet ? s.table : null })),
        disconnect: () => {
          setApiAuthToken(null)
          set({ wallet: null, table: null, authToken: null })
        },
        toast: (t) => {
          const id = toastSeq++
          set((s) => ({ toasts: [...s.toasts.slice(-3), { ...t, id }] }))
          setTimeout(() => get().dismissToast(id), 4200)
        },
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),

        createTable: async ({ entryFee, maxPlayers, roundSecs, bots }) => {
          if (!guard(entryFee)) return null
          let t = newTable({ name: bots ? 'Bot duel' : 'Private table', entryFee, maxPlayers, roundSecs })
          if (bots) t = { ...t, botFill: true, nextBotAt: Date.now() + 700 }
          pay(entryFee)
          set({ table: t })
          if (bots) {
            // POST /tables/bot: use the backend table_pda as the table id when it succeeds.
            try {
              const res = await api.createBotTable(entryFee, maxPlayers)
              const pda = res?.table?.table_pda as string | undefined
              if (pda && get().table?.id === t.id) {
                t = { ...t, id: pda, code: pda.slice(0, 6).toUpperCase() }
                set({ table: t })
              }
            } catch (e) { console.warn('backend bot table failed', e) }
          } else {
            // Fire-and-forget on-chain create; the backend has no table_pda to return yet.
            try { api.createTable(entryFee, maxPlayers).catch((e) => console.warn('backend create table failed', e)) } catch (e) { console.warn('backend call failed', e) }
          }
          return t.id
        },
        joinListing: (listingId) => {
          const l = OPEN_LISTINGS.find((x) => x.id === listingId)
          if (!l || !guard(l.fee)) return null
          let t = newTable({ name: l.name, event: l.event, entryFee: l.fee, maxPlayers: l.max, roundSecs: 300, code: l.code })
          t = { ...t, seats: [], pot: 0 }
          for (let i = 0; i < l.seated; i++) t = addBot(t)
          t.seats = [...t.seats.map((s, i) => (i === 0 ? { ...s, handle: l.host } : s)), { player: get().wallet!, handle: get().handle, isBot: false, locked: false }]
          t.pot = l.fee * t.seats.length
          pay(l.fee)
          set({ table: t })
          return t.id
        },
        joinByCode: (code) => {
          const l = OPEN_LISTINGS.find((x) => x.code === code.trim().toUpperCase())
          if (!l) { get().toast({ tone: 'danger', title: 'Table not found', body: 'Check the code and try again.' }); return null }
          return get().joinListing(l.id)
        },
        fillBots: () => {
          const t = get().table
          if (!t || t.status !== 'Open') return
          set({ table: { ...t, botFill: true, nextBotAt: Date.now() + 300 } })
        },

        startTable: () => {
          const t = get().table
          if (!t || t.status !== 'Open' || t.seats.length < 2) return
          const now = Date.now()
          const pool = shuffle(TOKENS.map((x) => x.id)).slice(0, 12)
          // Use live backend prices when present, else local base prices.
          const prices = pool.map((id) => get().livePrices[id] ?? TOKENS[id].base * (0.97 + Math.random() * 0.06))
          const hands: Record<string, number[]> = {}
          t.seats.forEach((s) => { hands[s.player] = shuffle([...Array(12).keys()]).slice(0, 5) })
          const sec = { hands, picks: {}, submit: {}, botLockAt: {} } as ReturnType<typeof secrets.get> & object
          t.seats.filter((s) => s.isBot).forEach((s) => { sec.botLockAt[s.player] = now + DEAL_MS + 5000 + Math.random() * 15000 })
          secrets.set(t.id, sec)
          set({
            table: {
              ...t, status: 'Dealing', pool, prices, startPrices: prices, history: prices.map((p) => [p]),
              dealEnd: now + DEAL_MS, vrfProof: makeProof(), myHand: hands[get().wallet!], botFill: false,
            },
          })
          // Request VRF deal on the backend for on-chain tables.
          if (isBackendTableId(t.id)) {
            api.startTable(t.id)
              .then(() => api.dealTable(t.id))
              .catch((e) => console.warn('backend start/deal failed', e))
          }
        },

        togglePick: (pos) => {
          const t = get().table
          if (!t || t.status !== 'Drafting' || t.seats.find((s) => s.player === get().wallet)?.locked) return
          const has = t.myPicks.includes(pos)
          if (!has && t.myPicks.length >= 3) return
          set({ table: { ...t, myPicks: has ? t.myPicks.filter((x) => x !== pos) : [...t.myPicks, pos] } })
        },
        lockPicks: () => {
          const t = get().table
          if (!t || t.status !== 'Drafting' || t.myPicks.length !== 3) return
          const me = get().wallet!
          const sec = secrets.get(t.id)!
          sec.picks[me] = t.myPicks
          sec.submit[me] = Date.now()
          set({ table: { ...t, seats: t.seats.map((s) => (s.player === me ? { ...s, locked: true } : s)) } })
          // Submit encrypted picks to the backend for on-chain tables.
          if (isBackendTableId(t.id)) {
            api.draftPicks(t.id, t.myPicks).catch((e) => console.warn('backend draft failed', e))
          }
          get().toast({ tone: 'success', title: 'Picks locked', body: 'Encrypted in the Private ER · 0 fee, 12 ms', chip: '0 fee · 12 ms' })
        },

        leaveTable: () => {
          const t = get().table
          if (t && t.status === 'Open') {
            set((s) => ({ usdc: +(s.usdc + t.entryFee).toFixed(2) }))
            get().toast({ tone: 'violet', title: 'Table cancelled', body: `Refunded ${t.entryFee} USDC from the vault.` })
          }
          if (t) secrets.delete(t.id)
          set({ table: null })
        },

        claim: () => {
          const t = get().table
          if (!t || t.status !== 'Settled' || t.claimed || !t.reveal) return
          const me = t.reveal.find((r) => r.player === get().wallet)
          const amount = me?.payout ?? 0
          set((s) => ({ usdc: +(s.usdc + amount).toFixed(2), table: { ...t, claimed: true } }))
          api.claim(t.id).catch((e) => console.warn('backend claim failed', e))
          get().toast({ tone: 'success', title: amount > 0 ? `Claimed ${amount.toFixed(2)} USDC` : 'Result recorded', body: 'Paid from the vault · 0 fee, 12 ms', chip: '0 fee · 12 ms' })
        },

        tick: () => {
          const s = get()
          let t = s.table
          if (!t) return
          const now = Date.now()
          const sec = secrets.get(t.id)

          if (t.status === 'Open' && t.botFill && now >= t.nextBotAt) {
            if (t.seats.length < t.maxPlayers) {
              t = { ...addBot(t), nextBotAt: now + 650 + Math.random() * 600 }
              set({ table: t })
            } else if (t.botFill) set({ table: { ...t, botFill: false } })
          }

          if (t.status === 'Dealing' && now >= t.dealEnd) {
            set({ table: { ...t, status: 'Drafting', draftDeadline: now + DRAFT_SECS * 1000 } })
            return
          }

          if (t.status === 'Drafting' && sec) {
            const seats = t.seats.map((x) => {
              if (x.isBot && !x.locked && now >= (sec.botLockAt[x.player] ?? Infinity)) {
                sec.picks[x.player] = shuffle(sec.hands[x.player]).slice(0, 3)
                sec.submit[x.player] = now
                return { ...x, locked: true }
              }
              return x
            })
            const allLocked = seats.every((x) => x.locked)
            if (allLocked || now >= t.draftDeadline) {
              // auto-pick first 3 cards for anyone who missed the deadline
              t.seats.forEach((x) => {
                if (!sec.picks[x.player]) { sec.picks[x.player] = (x.player === s.wallet && t!.myPicks.length === 3 ? t!.myPicks : sec.hands[x.player].slice(0, 3)); sec.submit[x.player] = now }
              })
              const myPicks = sec.picks[s.wallet!]
              const start = t.prices.slice()
              const lt: Table = {
                ...t, seats: seats.map((x) => ({ ...x, locked: true })), myPicks, status: 'Live', startPrices: start,
                history: start.map((p) => [p]), roundEnd: now + t.roundSecs * 1000, lastPriceAt: now,
              }
              lt.board = rankAll(lt, start)
              set({ table: lt })
              // Keeper snapshot on the backend for on-chain tables.
              if (isBackendTableId(lt.id)) {
                api.lockTable(lt.id, start).catch((e) => console.warn('backend lock failed', e))
              }
              get().toast({ tone: 'violet', title: 'Table locked', body: 'Keeper wrote the start snapshot · 0 fee, 12 ms', chip: '0 fee · 12 ms' })
            } else if (seats.some((x, i) => x.locked !== t!.seats[i].locked)) set({ table: { ...t, seats } })
            return
          }

          if (t.status === 'Live' && sec) {
            let nt = t
            if (now - t.lastPriceAt >= 1000) {
              const scale = t.roundSecs < 120 ? Math.sqrt(300 / t.roundSecs) : 1
              const hasLive = t.pool.length > 0 && t.pool.every((id) => typeof s.livePrices[id] === 'number' && s.livePrices[id] > 0)
              const prices = hasLive ? t.pool.map((id) => s.livePrices[id]) : stepPrices(t.prices, t.pool, scale)
              const changed = prices.some((p, i) => Math.abs(p - t.prices[i]) > 1e-12)
              if (changed) {
                nt = { ...t, prices, lastPriceAt: now, history: t.history.map((h, i) => [...h.slice(-89), prices[i]]) }
                nt.board = rankAll(nt, prices)
              }
            }
            if (now >= t.roundEnd) {
              const end = nt.prices.slice()
              const board = rankAll(nt, end)
              const split = PAYOUT[nt.seats.length]
              const reveal: RevealRow[] = board.map((r) => ({
                ...r, picks: sec.picks[r.player], perPick: perPickBps(sec.picks[r.player], nt.startPrices, end),
                payout: +((nt.pot * (split[r.rank - 1] ?? 0)) / 100).toFixed(2),
              }))
              nt = { ...nt, status: 'Settled', endPrices: end, board, reveal }
              // Crank settle on the backend for on-chain tables.
              if (isBackendTableId(nt.id)) {
                api.settleTable(nt.id, end).catch((e) => console.warn('backend settle failed', e))
              }
              const mine = reveal.find((r) => r.player === s.wallet)!
              // progression worker
              const wins = mine.rank === 1
              const q = { ...s.quests }
              q['q-play'] = (q['q-play'] ?? 0) + 1
              if (wins) q['q-win'] = (q['q-win'] ?? 0) + 1
              if (mine.scoreBps >= 300) q['q-green'] = (q['q-green'] ?? 0) + 1
              let bonus = wins ? 100 : mine.rank === 2 ? 60 : 40
              const done: string[] = []
              QUESTS.forEach((qq) => { if ((s.quests[qq.id] ?? 0) < qq.target && (q[qq.id] ?? 0) >= qq.target) { bonus += qq.reward; done.push(qq.title) } })
              const streak = wins ? s.streak + 1 : 0
              const played = s.played + 1
              const ach = new Set(s.achievements)
              ach.add('a-first'); if (wins) ach.add('a-win'); if (streak >= 3) ach.add('a-streak')
              if (mine.perPick.every((x) => x > 0)) ach.add('a-green')
              if (nt.entryFee >= 25) ach.add('a-high'); if (played >= 10) ach.add('a-ten'); if (nt.pot >= 60) ach.add('a-pot')
              if (wins && nt.seats.every((x) => x.isBot || x.player === s.wallet)) ach.add('a-bots')
              set({
                table: nt, quests: q, points: s.points + bonus, played, wins: s.wins + (wins ? 1 : 0), streak,
                achievements: [...ach],
                history: [{ id: nt.id, at: now, rank: mine.rank, players: nt.seats.length, payout: mine.payout, fee: nt.entryFee, scoreBps: mine.scoreBps }, ...s.history].slice(0, 20),
              })
              get().toast({ tone: 'violet', title: `+${bonus} Gems`, body: done.length ? `Quest complete: ${done.join(', ')}` : 'League progress updated', chip: 'Duel points' })
              return
            }
            if (nt !== t) set({ table: nt })
          }
        },
      }
    },
    {
      name: 'draft-duel-profile',
      partialize: (s) => ({
        wallet: s.wallet, handle: s.handle, usdc: s.usdc, points: s.points, quests: s.quests, questsDay: s.questsDay,
        achievements: s.achievements, played: s.played, wins: s.wins, streak: s.streak, history: s.history,
        authToken: s.authToken,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && state.questsDay !== today()) { state.quests = {}; state.questsDay = today() }
        if (state?.authToken) setApiAuthToken(state.authToken)
      },
    },
  ),
)
