import {
  geefSpul,
  kalenderdag,
  tafelmijlpalen,
  tafelstand,
  vooruitgangUit,
  volledigeStand,
  zoekVerrassing,
  type Bemanningsstand,
  type Instellingen,
} from '../leerlogica'
import { leeritemsVanBron } from '../bronnen/leeritems'
import type { Database } from './database'

const SLEUTEL = 'bemanning'

export async function leesBemanning(db: Database): Promise<Bemanningsstand> {
  return volledigeStand(await db.leesMeta<Partial<Bemanningsstand> | null>(SLEUTEL, null))
}

export async function schrijfBemanning(db: Database, stand: Bemanningsstand): Promise<void> {
  await db.schrijfMeta(SLEUTEL, stand)
}

/**
 * Kijkt of er nieuwe vooruitgang is die een verrassing oplevert (spec bemanning, beslissing 3), en bewaart dat.
 * Leest de hoogste strategiestappen die leesPunten bijhoudt.
 */
export async function werkVerrassingenBij(db: Database, instellingen: Instellingen, nu: string): Promise<Bemanningsstand> {
  const stand = await leesBemanning(db)
  const [pogingen, bronnen, paren, plekken] = await Promise.all([db.pogingen.toArray(), db.bronnen.toArray(), db.woordparen.toArray(), db.plekken.toArray()])
  const leeritems = bronnen.flatMap((b) => leeritemsVanBron(b, paren, plekken))
  const stappen = await db.leesMeta<Partial<Record<'beelden koppelen' | 'geheugenroute', number>>>('hoogsteStrategiestap', {})
  let nieuw = zoekVerrassing(stand, vooruitgangUit(pogingen, leeritems, instellingen, stappen), nu)
  // Spullen van tafelmijlpalen (spec tafels, beslissing 10).
  for (const m of tafelmijlpalen(tafelstand(await db.tafelpogingen.toArray(), instellingen.tijdzone))) if (m.spul) nieuw = geefSpul(nieuw, m.spul)
  if (nieuw !== stand) await schrijfBemanning(db, nieuw)
  return nieuw
}

/** Geeft de spullen van deze mijlpalen aan de bemanning. */
export async function geefMijlpaalspullen(db: Database, spullen: string[]): Promise<void> {
  const stand = await leesBemanning(db)
  const nieuw = spullen.reduce(geefSpul, stand)
  if (nieuw !== stand) await schrijfBemanning(db, nieuw)
}

/** Op hoeveel verschillende dagen hij geoefend heeft (woorden, topo of tafels), voor "nog ongeveer 2 keer oefenen". */
export async function telOefendagen(db: Database, tijdzone: string): Promise<number> {
  const tijden = [...(await db.pogingen.toArray()), ...(await db.tafelpogingen.toArray()), ...(await db.spellingpogingen.toArray())].map((p) => p.tijdstip)
  return new Set(tijden.map((t) => kalenderdag(t, tijdzone))).size
}
