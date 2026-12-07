// Bemanning: punten inwisselen voor poppetjes en spullen (spec .scratch/bemanning).
// Geen gokdeel: de route ligt vast en is vooraf te zien; een verrassing komt alleen na echte vooruitgang.
import { RANGEN } from './punten'
import type { Instellingen } from './instellingen'
import type { Leeritem, Poging, Strategie } from './types'
import { berekenVoortgang } from './voortgang'

export type Slot = 'hoofd' | 'pak' | 'rug' | 'maatje' | 'badge'
export const SLOTEN: { slot: Slot; naam: string }[] = [
  { slot: 'hoofd', naam: 'Hoofd' },
  { slot: 'pak', naam: 'Pak' },
  { slot: 'rug', naam: 'Rug' },
  { slot: 'maatje', naam: 'Maatje' },
  { slot: 'badge', naam: 'Badge' },
]

export type PoppetjeSoort = 'astronaut' | 'robot' | 'alien' | 'kat' | 'draak'
export interface Poppetje {
  id: string
  naam: string
  soort: PoppetjeSoort
}
export interface Spul {
  id: string
  naam: string
  slot: Slot
  /** Alleen als verrassing te krijgen, nooit op de route. */
  zeldzaam?: boolean
}

export const POPPETJES: Poppetje[] = [
  { id: 'nova', naam: 'Nova', soort: 'astronaut' },
  { id: 'bliep', naam: 'Bliep', soort: 'robot' },
  { id: 'zoef', naam: 'Zoef', soort: 'alien' },
  { id: 'pluk', naam: 'Pluk', soort: 'kat' },
  { id: 'vonk', naam: 'Vonk', soort: 'draak' },
]

export const SPULLEN: Spul[] = [
  // Pakken (kleur van het pak)
  { id: 'pak-rood', naam: 'Rood pak', slot: 'pak' },
  { id: 'pak-groen', naam: 'Groen pak', slot: 'pak' },
  { id: 'pak-paars', naam: 'Paars pak', slot: 'pak' },
  { id: 'pak-oranje', naam: 'Oranje pak', slot: 'pak' },
  { id: 'pak-zwart', naam: 'Nachtpak', slot: 'pak' },
  { id: 'pak-goud', naam: 'Gouden pak', slot: 'pak' },
  // Hoofd
  { id: 'hoofd-pet', naam: 'Pet', slot: 'hoofd' },
  { id: 'hoofd-koptelefoon', naam: 'Koptelefoon', slot: 'hoofd' },
  { id: 'hoofd-bril', naam: 'Zonnebril', slot: 'hoofd' },
  { id: 'hoofd-muts', naam: 'Muts', slot: 'hoofd' },
  { id: 'hoofd-kroon', naam: 'Kroon', slot: 'hoofd' },
  // Rug
  { id: 'rug-rugzak', naam: 'Rugzak', slot: 'rug' },
  { id: 'rug-cape', naam: 'Cape', slot: 'rug' },
  { id: 'rug-jetpack', naam: 'Jetpack', slot: 'rug' },
  { id: 'rug-vleugels', naam: 'Vleugels', slot: 'rug' },
  // Maatjes
  { id: 'maatje-ufo', naam: 'Mini-ufo', slot: 'maatje' },
  { id: 'maatje-robothond', naam: 'Robothondje', slot: 'maatje' },
  { id: 'maatje-maan', naam: 'Maantje', slot: 'maatje' },
  { id: 'maatje-raket', naam: 'Mini-raket', slot: 'maatje' },
  // Badges
  { id: 'badge-ster', naam: 'Sterbadge', slot: 'badge' },
  { id: 'badge-bliksem', naam: 'Bliksembadge', slot: 'badge' },
  { id: 'badge-planeet', naam: 'Planeetbadge', slot: 'badge' },
  { id: 'badge-hart', naam: 'Hartbadge', slot: 'badge' },
  // Zeldzaam: alleen als verrassing
  { id: 'pak-sterrenstof', naam: 'Sterrenstofpak', slot: 'pak', zeldzaam: true },
  { id: 'hoofd-sterrenkroon', naam: 'Sterrenkroon', slot: 'hoofd', zeldzaam: true },
  { id: 'maatje-komeet', naam: 'Komeetje', slot: 'maatje', zeldzaam: true },
  { id: 'badge-diamant', naam: 'Diamantbadge', slot: 'badge', zeldzaam: true },
  { id: 'rug-regenboog', naam: 'Regenboogcape', slot: 'rug', zeldzaam: true },
  { id: 'pak-regenboog', naam: 'Regenboogpak', slot: 'pak', zeldzaam: true },
]

export const spulMetId = (id: string) => SPULLEN.find((s) => s.id === id)
export const poppetjeMetId = (id: string) => POPPETJES.find((p) => p.id === id)

export type Beloning = { soort: 'spul'; id: string } | { soort: 'poppetje'; id: string } | { soort: 'keuze'; ids: [string, string] }
export interface Routestap {
  id: string
  vanaf: number
  beloning: Beloning
}

/** Elke 100 punten een stap. */
export const STAP_PUNTEN = 100

// De volgorde van de route: afwisselend, met elke vierde stap een keuze uit twee.
const ROUTEVOLGORDE: (string | [string, string])[] = [
  'pak-rood',
  'hoofd-pet',
  'maatje-ufo',
  ['rug-rugzak', 'badge-ster'],
  'pak-groen',
  'hoofd-koptelefoon',
  'badge-bliksem',
  ['rug-cape', 'maatje-robothond'],
  'pak-paars',
  'hoofd-bril',
  'maatje-maan',
  ['rug-jetpack', 'badge-planeet'],
  'pak-oranje',
  'hoofd-muts',
  'badge-hart',
  ['maatje-raket', 'pak-zwart'],
  'rug-vleugels',
  'hoofd-kroon',
  'pak-goud',
]

/**
 * De vaste sterrenroute. Een keuze uit twee: het andere spul komt later nog als losse stap, zodat er niets
 * voorgoed te missen valt. Bij elke rang (Piloot, Kapitein, …) komt een nieuw poppetje.
 */
export function sterrenroute(): Routestap[] {
  const stappen: Routestap[] = ROUTEVOLGORDE.map((b, i) => ({
    id: `stap-${i + 1}`,
    vanaf: (i + 1) * STAP_PUNTEN,
    beloning: typeof b === 'string' ? { soort: 'spul', id: b } : { soort: 'keuze', ids: b },
  }))
  // Wat bij een keuze bleef liggen, komt na de route terug: één losse stap per keuze.
  const keuzes = ROUTEVOLGORDE.filter((b): b is [string, string] => typeof b !== 'string')
  keuzes.forEach((paar, i) =>
    stappen.push({ id: `stap-rest-${i + 1}`, vanaf: (ROUTEVOLGORDE.length + i + 1) * STAP_PUNTEN, beloning: { soort: 'keuze', ids: paar } }),
  )
  RANGEN.slice(1).forEach((rang, i) =>
    stappen.push({ id: `rang-${rang.naam.toLowerCase()}`, vanaf: rang.vanaf, beloning: { soort: 'poppetje', id: POPPETJES[i + 1].id } }),
  )
  return stappen.sort((a, b) => a.vanaf - b.vanaf || a.id.localeCompare(b.id))
}

export interface Verrassing {
  id: string
  spulId: string
  reden: string
  tijdstip: string
  geclaimd: boolean
}

export interface Bemanningsstand {
  /** Spullen in bezit. */
  bezit: string[]
  /** Poppetjes in bezit. */
  poppetjes: string[]
  gekozen: string
  /** Wat elk poppetje aan heeft. */
  aan: Record<string, Partial<Record<Slot, string>>>
  /** Geclaimde routestappen. */
  geclaimd: string[]
  verrassingen: Verrassing[]
  /** Vooruitgang die al eens bekeken is voor een verrassing. */
  gezien: string[]
  /** Het zelf gekozen spaardoel: een routestap, en vanaf welke punten de balk loopt. */
  doel: { stapId: string; start: number } | null
}

export const BEGINSTAND: Bemanningsstand = { bezit: [], poppetjes: ['nova'], gekozen: 'nova', aan: {}, geclaimd: [], verrassingen: [], gezien: [], doel: null }

/** Routestappen die bereikt zijn maar nog niet geclaimd, met spullen die hij bij een keuze al heeft eruit gefilterd. */
export function claimbaar(punten: number, stand: Bemanningsstand): Routestap[] {
  return sterrenroute().filter((s) => s.vanaf <= punten && !stand.geclaimd.includes(s.id) && !alles(s, stand))
}

/** Heeft hij alles van deze stap al (kan bij een keuze die later terugkomt)? */
function alles(stap: Routestap, stand: Bemanningsstand): boolean {
  if (stap.beloning.soort === 'keuze') return stap.beloning.ids.every((id) => stand.bezit.includes(id))
  return false
}

/** De eerstvolgende stappen die nog niet bereikt zijn. */
export function komendeStappen(punten: number, aantal = 3): Routestap[] {
  return sterrenroute().filter((s) => s.vanaf > punten).slice(0, aantal)
}

/** Een routestap claimen; bij een keuze met het gekozen spul. Ongeldig: de stand blijft gelijk. */
export function claim(stand: Bemanningsstand, punten: number, stapId: string, keuze?: string): Bemanningsstand {
  const stap = claimbaar(punten, stand).find((s) => s.id === stapId)
  if (!stap) return stand
  const b = stap.beloning
  const geclaimd = [...stand.geclaimd, stap.id]
  if (b.soort === 'poppetje') return { ...stand, poppetjes: [...new Set([...stand.poppetjes, b.id])], geclaimd }
  if (b.soort === 'spul') return { ...stand, bezit: [...new Set([...stand.bezit, b.id])], geclaimd }
  if (!keuze || !b.ids.includes(keuze) || stand.bezit.includes(keuze)) return stand
  return { ...stand, bezit: [...stand.bezit, keuze], geclaimd }
}

/** Een verrassing claimen. */
export function claimVerrassing(stand: Bemanningsstand, verrassingId: string): Bemanningsstand {
  const v = stand.verrassingen.find((x) => x.id === verrassingId && !x.geclaimd)
  if (!v) return stand
  return {
    ...stand,
    bezit: [...new Set([...stand.bezit, v.spulId])],
    verrassingen: stand.verrassingen.map((x) => (x.id === v.id ? { ...x, geclaimd: true } : x)),
  }
}

/** Iets aantrekken (of uittrekken met null) bij het gekozen poppetje. Alleen wat hij heeft. */
export function trekAan(stand: Bemanningsstand, slot: Slot, spulId: string | null): Bemanningsstand {
  if (spulId !== null && (!stand.bezit.includes(spulId) || spulMetId(spulId)?.slot !== slot)) return stand
  const huidig = { ...(stand.aan[stand.gekozen] ?? {}) }
  if (spulId === null) delete huidig[slot]
  else huidig[slot] = spulId
  return { ...stand, aan: { ...stand.aan, [stand.gekozen]: huidig } }
}

export function kiesPoppetje(stand: Bemanningsstand, id: string): Bemanningsstand {
  return stand.poppetjes.includes(id) ? { ...stand, gekozen: id } : stand
}

/** Echte vooruitgang die een verrassing kan opleveren, met een vaste sleutel zodat elke maar één keer telt. */
export interface Vooruitgang {
  sleutel: string
  /** Kort en concreet: waarom deze verrassing. */
  reden: string
}

/** Hoogstens één verrassing per zoveel dagen. */
export const VERRASSING_NA_DAGEN = 5

/**
 * Kijkt of er een verrassing klaarligt: alleen voor vooruitgang die nog niet bekeken is, en niet vaker dan
 * eens per 5 dagen. Alle vooruitgang die nu bekeken wordt telt als gezien, ook als er (nog) geen verrassing
 * komt: zo stapelen oude prestaties zich niet op tot een vaste wekelijkse beloning.
 */
export function zoekVerrassing(stand: Bemanningsstand, vooruitgang: Vooruitgang[], nu: string): Bemanningsstand {
  const nieuw = vooruitgang.filter((v) => !stand.gezien.includes(v.sleutel))
  if (nieuw.length === 0) return stand
  const gezien = [...stand.gezien, ...nieuw.map((v) => v.sleutel)]
  const laatste = stand.verrassingen.at(-1)
  const lang = !laatste || new Date(nu).getTime() - new Date(laatste.tijdstip).getTime() >= VERRASSING_NA_DAGEN * 86_400_000
  const spul = SPULLEN.find((s) => s.zeldzaam && !stand.bezit.includes(s.id) && !stand.verrassingen.some((v) => v.spulId === s.id))
  if (!lang || !spul) return { ...stand, gezien }
  // De nieuwste vooruitgang geeft de reden.
  const v = nieuw.at(-1)!
  return { ...stand, gezien, verrassingen: [...stand.verrassingen, { id: `verrassing-${v.sleutel}`, spulId: spul.id, reden: v.reden, tijdstip: nu, geclaimd: false }] }
}

/** Zorgt dat een opgeslagen stand compleet is (oudere versies, of nog niets opgeslagen). */
export function volledigeStand(opgeslagen: Partial<Bemanningsstand> | null): Bemanningsstand {
  return { ...BEGINSTAND, ...(opgeslagen ?? {}) }
}

/** Genoeg pogingen voor een foutloze toetsronde. */
export const TOETSRONDE_MIN = 5
/** Zo vaak moet iets misgegaan zijn om als doorzetten te tellen. */
export const DOORZET_MIN_FOUT = 3

/**
 * Echte vooruitgang uit de pogingen (beslissing 3): doorzetten, een foutloze toetsronde, en een strategie die
 * hij zelf koos. Puur: de strategiestappen komen van buiten.
 */
export function vooruitgangUit(
  pogingen: Poging[],
  leeritems: Leeritem[],
  instellingen: Instellingen,
  strategiestappen: Partial<Record<Strategie, number>>,
): Vooruitgang[] {
  const uit: Vooruitgang[] = []
  for (const item of leeritems) {
    const eigen = pogingen.filter((p) => p.leeritemId === item.id && p.bronversie === item.bronversie)
    if (eigen.filter((p) => p.oordeel !== 'goed').length < DOORZET_MIN_FOUT) continue
    if (berekenVoortgang(item, pogingen, instellingen).hoogsteOoit !== 'later nog geweten') continue
    const naam = item.soort === 'plek' ? item.toegestaneAntwoorden[0] : item.oefenrichting.van === 'en' ? item.vraag : item.toegestaneAntwoorden[0]
    uit.push({ sleutel: `doorzetten:${item.id}`, reden: `"${naam}" ging eerst vaak mis, en nu weet je het ook dagen later nog. Doorzetten!` })
  }
  const perSessie = new Map<string, Poging[]>()
  for (const p of pogingen) if (p.toetsvorm) perSessie.set(p.sessieId, [...(perSessie.get(p.sessieId) ?? []), p])
  for (const [sessieId, ronde] of perSessie) {
    if (ronde.length >= TOETSRONDE_MIN && ronde.every((p) => p.oordeel === 'goed')) {
      uit.push({ sleutel: `toetsronde:${sessieId}`, reden: `Een toetsronde van ${ronde.length} vragen helemaal goed, zonder hulp.` })
    }
  }
  for (const [strategie, stap] of Object.entries(strategiestappen)) {
    if ((stap ?? 0) >= ZELF_GEKOZEN_STAP) uit.push({ sleutel: `strategie:${strategie}`, reden: `Je koos zelf ${strategie} als aanpak, en het werkte.` })
  }
  return uit
}

/** Strategiestap "zelf gekozen" (de vierde van vijf). */
const ZELF_GEKOZEN_STAP = 4

/** Zoveel stappen vooruit kan hij een doel kiezen, plus altijd het eerstvolgende poppetje (spec bemanning, beslissing 7). */
export const DOEL_STAPPEN_VOORUIT = 4

export interface Spaardoel {
  stap: Routestap
  /** Punten waar de balk begint. */
  start: number
  /** Nog nodig; 0 als het doel gehaald is. */
  nog: number
  /** 0 tot 1. */
  voortgang: number
  /** Plaats (0 tot 1) van routestappen onderweg, die hij gewoon tussendoor claimt. */
  tussen: number[]
  zelfGekozen: boolean
}

/** De laatste routestap die al bereikt is (of 0): daar begint een nieuw doel, zodat het stuk sinds die stap al telt. */
function laatsteMijlpaal(punten: number): number {
  return Math.max(0, ...sterrenroute().filter((s) => s.vanaf <= punten).map((s) => s.vanaf))
}

/** Doelen om uit te kiezen: de komende stappen en het eerstvolgende nieuwe poppetje. */
export function doelOpties(punten: number, stand: Bemanningsstand): Routestap[] {
  const komend = sterrenroute().filter((s) => s.vanaf > punten && !alles(s, stand))
  const opties = komend.slice(0, DOEL_STAPPEN_VOORUIT)
  const poppetje = komend.find((s) => s.beloning.soort === 'poppetje')
  if (poppetje && !opties.includes(poppetje)) opties.push(poppetje)
  return opties
}

/** Een doel kiezen; alleen uit de opties. */
export function kiesDoel(stand: Bemanningsstand, punten: number, stapId: string): Bemanningsstand {
  if (!doelOpties(punten, stand).some((s) => s.id === stapId)) return stand
  return { ...stand, doel: { stapId, start: laatsteMijlpaal(punten) } }
}

/**
 * Waar hij nu voor spaart: het zelf gekozen doel tot hij het geclaimd heeft, anders de eerstvolgende stap.
 * Geen doel meer als de hele route gehaald is.
 */
export function spaardoel(punten: number, stand: Bemanningsstand): Spaardoel | null {
  const route = sterrenroute()
  const gekozen = stand.doel && route.find((s) => s.id === stand.doel!.stapId)
  const zelfGekozen = !!gekozen && !stand.geclaimd.includes(gekozen.id) && !alles(gekozen, stand)
  const stap = zelfGekozen ? gekozen : route.find((s) => s.vanaf > punten && !alles(s, stand))
  if (!stap) return null
  const start = Math.min(zelfGekozen ? stand.doel!.start : laatsteMijlpaal(punten), stap.vanaf - 1)
  const lengte = stap.vanaf - start
  return {
    stap,
    start,
    nog: Math.max(0, stap.vanaf - punten),
    voortgang: Math.min(1, Math.max(0, (punten - start) / lengte)),
    tussen: [...new Set(route.filter((s) => s.vanaf > start && s.vanaf < stap.vanaf).map((s) => s.vanaf))].map((v) => (v - start) / lengte),
    zelfGekozen,
  }
}

/** Hoe vaak hij ongeveer nog moet oefenen, uit wat hij gemiddeld per oefendag verdient. Null zonder gegevens. */
export function keerOefenenNodig(nog: number, punten: number, oefendagen: number): number | null {
  if (nog <= 0 || oefendagen <= 0 || punten <= 0) return null
  return Math.max(1, Math.ceil(nog / (punten / oefendagen)))
}
