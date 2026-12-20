import { useGame } from '../store/gameStore'
export const useTable = () => useGame((s) => s.table)
export const useMySeat = () => useGame((s) => s.table?.seats.find((x) => x.player === s.wallet) ?? null)
