import { create } from 'zustand'
import { api } from '../lib/api'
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

interface Profile {
  wallet: string | null; handle: string; usdc: number; points: number
  quests: Record<string, number>; questsDay: string
  achievements: string[]; played: number; wins: number; streak: number; history: HistoryRow[]
}

interface Store extends Profile {
  table: Table | null
  toasts: Toast[]
  tableCount: number
  setWallet: (wallet: string | null) => void
  disconnect: () => void
  toast: (t: Omit<Toast, 'id'>) => void
  dismissToast: (id: number) => void
  createTable: (o: { entryFee: number; maxPlayers: number; roundSecs: number; bots: boolean }) => string | null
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
        table: null, toasts: [], tableCount: 0,

        setWallet: (wallet) => set((s) => ({ wallet, table: wallet ? s.table : null })),
        disconnect: () => set({ wallet: null, table: null }),
        toast: (t) => {
          const id = toastSeq++
          set((s) => ({ toasts: [...s.toasts.slice(-3), { ...t, id }] }))
          setTimeout(() => get().dismissToast(id), 4200)
        },
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),

        createTable: ({ entryFee, maxPlayers, roundSecs, bots }) => {
          if (!guard(entryFee)) return null
          let t = newTable({ name: bots ? 'Bot duel' : 'Private table', entryFee, maxPlayers, roundSecs })
          if (bots) t = { ...t, botFill: true, nextBotAt: Date.now() + 700 }
          pay(entryFee)
          set({ table: t })
          // Fire-and-forget call to backend (stubbed contract) so the flow is exercised end-to-end.
          try {
            if (bots) api.createBotTable(entryFee, maxPlayers).catch((e) => console.warn('backend bot table failed', e))
            else api.createTable(entryFee, maxPlayers).catch((e) => console.warn('backend create table failed', e))
          } catch (e) { console.warn('backend call failed', e) }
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
          const prices = pool.map((id) => TOKENS[id].base * (0.97 + Math.random() * 0.06))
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
              get().toast({ tone: 'violet', title: 'Table locked', body: 'Keeper wrote the start snapshot · 0 fee, 12 ms', chip: '0 fee · 12 ms' })
            } else if (seats.some((x, i) => x.locked !== t!.seats[i].locked)) set({ table: { ...t, seats } })
            return
          }

          if (t.status === 'Live' && sec) {
            let nt = t
            if (now - t.lastPriceAt >= 1000) {
              const scale = t.roundSecs < 120 ? Math.sqrt(300 / t.roundSecs) : 1
              const prices = stepPrices(t.prices, t.pool, scale)
              nt = { ...t, prices, lastPriceAt: now, history: t.history.map((h, i) => [...h.slice(-89), prices[i]]) }
              nt.board = rankAll(nt, prices)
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
      }),
      onRehydrateStorage: () => (state) => {
        if (state && state.questsDay !== today()) { state.quests = {}; state.questsDay = today() }
      },
    },
  ),
)
