import type { Database } from './database'

const SLEUTEL = 'dagcadeaus'

/** Per kalenderdag de punten van het geopende dagcadeau (spec dagcadeau). */
export async function leesGeopendeCadeaus(db: Database): Promise<Record<string, number>> {
  return db.leesMeta<Record<string, number>>(SLEUTEL, {})
}

export async function schrijfGeopendeCadeaus(db: Database, geopend: Record<string, number>): Promise<void> {
  await db.schrijfMeta(SLEUTEL, geopend)
}
