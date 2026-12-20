import { useEffect, useRef, useState } from 'react'
import { animate } from 'framer-motion'

/** Animated number. Counts from its previous value to the new one. */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString('en-US'), duration = 1.1 }: {
  value: number; format?: (n: number) => string; duration?: number
}) {
  const [shown, setShown] = useState(0)
  const prev = useRef(0)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (reduce) { setShown(value); prev.current = value; return }
    const c = animate(prev.current, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: setShown })
    prev.current = value
    return () => c.stop()
  }, [value, duration, reduce])
  return <>{format(shown)}</>
}
