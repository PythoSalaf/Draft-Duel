import { useEffect } from 'react'
import { useGame } from '../store/gameStore'

/** Single keeper-like loop: advances phases, prices and bots. */
export function useGameLoop() {
  useEffect(() => {
    const id = setInterval(() => useGame.getState().tick(), 250)
    return () => clearInterval(id)
  }, [])
}
