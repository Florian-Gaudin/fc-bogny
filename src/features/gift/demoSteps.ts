/** Outils des mini-démos animées (vestiaire des idées, visite de l'app). */
import { useEffect, useState } from 'react'

/** `step` avance tout seul ; la dernière image est tenue, puis tout recommence. Fixe si on demande moins d'animations. */
export function useSteps(last: number, ms: number): number {
  const [still] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (still) return
    // Dernière image tenue plus longtemps, pour avoir le temps de lire
    const id = window.setTimeout(() => setStep((v) => (v >= last ? 0 : v + 1)), step >= last ? 3200 : ms)
    return () => window.clearTimeout(id)
  }, [step, last, ms, still])
  return still ? last : step
}

export const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')
