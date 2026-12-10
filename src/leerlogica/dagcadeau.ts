// Dagcadeau (spec .scratch/dagcadeau): een cadeau dat elke dag klaarligt als hij de app opent, als lokkertje
// om te beginnen. De inhoud is vooraf bekend (geen gokdeel) en groeit met de reeks dagen dat hij het opende.
import { telDagenOp } from './tijd'

/** Extra punten per dag van de reeks: dag 1 tot en met 7, daarna blijft het 50. */
export const DAGCADEAU_PUNTEN = [10, 15, 20, 25, 30, 40, 50] as const

/** Er mag één dag tussen twee dagen zitten zonder dat de reeks breekt. */
export const REEKS_RUSTDAGEN = 1

const stap = (dag: string, set: Set<string>): string | null => {
  for (let terug = 1; terug <= REEKS_RUSTDAGEN + 1; terug++) {
    const eerder = telDagenOp(dag, -terug)
    if (set.has(eerder)) return eerder
  }
  return null
}

/**
 * Hoeveel dagen de reeks telt die nog loopt op `vandaag`: terugtellend vanaf vandaag (of de laatste
 * dag, als die niet langer dan de rustdag geleden is), met hoogstens één dag ertussen.
 */
export function oefenreeks(oefendagen: Iterable<string>, vandaag: string): number {
  const set = new Set(oefendagen)
  let dag: string | null = set.has(vandaag) ? vandaag : stap(vandaag, set)
  let n = 0
  while (dag) {
    n++
    dag = stap(dag, set)
  }
  return n
}

export const cadeauPunten = (dagInReeks: number): number => DAGCADEAU_PUNTEN[Math.min(Math.max(dagInReeks, 1), DAGCADEAU_PUNTEN.length) - 1]

export interface Dagcadeau {
  /** De hoeveelste dag van de reeks vandaag is. */
  dag: number
  punten: number
  /** Vandaag al geopend? */
  open: boolean
  /** Hoeveel punten het cadeau morgen waard is als hij de app weer opent. */
  morgen: number
}

/** Het cadeau van vandaag. `geopend` bewaart per kalenderdag de punten van een geopend cadeau. */
export function dagcadeau(geopend: Record<string, number>, vandaag: string): Dagcadeau {
  const dag = oefenreeks([...Object.keys(geopend), vandaag], vandaag)
  return { dag, punten: geopend[vandaag] ?? cadeauPunten(dag), open: geopend[vandaag] !== undefined, morgen: cadeauPunten(dag + 1) }
}

/** Het cadeau van vandaag openen; één keer per dag. */
export function openCadeau(geopend: Record<string, number>, vandaag: string): Record<string, number> {
  const c = dagcadeau(geopend, vandaag)
  return c.open ? geopend : { ...geopend, [vandaag]: c.punten }
}
