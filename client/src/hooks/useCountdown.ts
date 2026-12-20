import { useEffect, useState } from 'react'

/** Seconds remaining until `deadline` (ms epoch). Updates 4x per second. */
export function useCountdown(deadline: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])
  return Math.max(0, (deadline - now) / 1000)
}
