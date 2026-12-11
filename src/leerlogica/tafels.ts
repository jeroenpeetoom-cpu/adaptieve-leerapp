// Tafels oefenen (spec tafels): elke som heeft een eigen tijd die met de echte snelheid van de leerling meegaat,
// van 10 naar 3 seconden. Tafels die al vlot gaan worden snel overgeslagen; lastige sommen krijgen tijd en komen
// vaker terug. Alles wordt afgeleid uit de pogingen, zodat er geen aparte stand opgeslagen hoeft te worden.
import { kalenderdag } from './tijd'

export type Tafeluitkomst = 'goed' | 'fout' | 'te laat'

export interface Tafelpoging {
  id: string
  /** De som als "a x b": a keer de tafel b. */
  som: string
  antwoord: string
  uitkomst: Tafeluitkomst
  /** Hoe lang de leerling erover deed. */
  tijdMs: number
  /** De tijd die de leerling had. */
  limietSec: number
  tijdstip: string
  rondeId: string
  /** Hoort bij de instapronde: kijken wat de leerling al kan. */
  instap?: boolean
  /** De truc die de leerling na een fout of te laat koos (strategie, apart van kennis). */
  truc?: string
  /** Paste de gekozen truc bij de som? */
  trucPaste?: boolean
}

/** De volgorde waarin tafels erbij komen: eerst de makkelijke, de lastigste het laatst. */
export const TAFELVOLGORDE = [1, 2, 5, 10, 3, 4, 9, 6, 7, 8] as const
/** Zoveel tafels uit de volgorde zijn er vanaf het begin. */
export const STARTTAFELS = 4
export const MAX_SEC = 10
export const MIN_SEC = 3
/** Begintijd voor sommen van een tafel die in de instapronde al vlot ging. */
export const BEGIN_SNELLE_TAFEL_SEC = 5
/** Goed binnen zoveel tijd telt als vlot. */
export const VLOT_MS = 4000
/** Goed binnen zoveel tijd, op twee dagen, telt als beheerst. */
export const BEHEERST_MS = 3000
export const BEHEERST_DAGEN = 2
/** Zoveel van de 10 sommen moeten vlot zijn voordat de volgende tafel erbij komt. */
export const VLOT_VOOR_VOLGENDE = 8
export const SOMMEN_PER_RONDE = 20
/** Een beheerste som komt pas na zoveel dagen weer volop terug. */
export const HERHAAL_BEHEERST_NA_DAGEN = 3

export type Somsoort = 'keer' | 'deel'

export interface Som {
  /** "a x b" voor een keersom, "a·b : b" voor een deelsom (spec tafels, beslissing 9). */
  id: string
  a: number
  /** De tafel. */
  b: number
  /** Het product a × b. */
  uitkomst: number
  soort: Somsoort
}

export function som(a: number, b: number): Som {
  return { id: `${a}x${b}`, a, b, uitkomst: a * b, soort: 'keer' }
}

/** De deelsom (a·b) : b = a, uit de tafel van b. */
export function deelsom(a: number, b: number): Som {
  return { id: `${a * b}:${b}`, a, b, uitkomst: a * b, soort: 'deel' }
}

export function ontleed(id: string): Som {
  if (id.includes(':')) {
    const [p, b] = id.split(':').map(Number)
    return deelsom(p / b, b)
  }
  const [a, b] = id.split('x').map(Number)
  return som(a, b)
}

/** De som zoals de leerling hem ziet: "7 × 8" of "56 : 8". */
export const somTekst = (s: Som): string => (s.soort === 'deel' ? `${s.uitkomst} : ${s.b}` : `${s.a} × ${s.b}`)
/** Het goede antwoord: het product, of bij delen hoe vaak de tafel erin past. */
export const antwoordVan = (s: Som): number => (s.soort === 'deel' ? s.a : s.uitkomst)

export function sommenVanTafel(b: number, soort: Somsoort = 'keer'): Som[] {
  return Array.from({ length: 10 }, (_, i) => (soort === 'deel' ? deelsom(i + 1, b) : som(i + 1, b)))
}

/** In elke ronde met deeltafels komen zoveel keersommen terug als onderhoud (spec tafels, beslissing 9). */
export const ONDERHOUD_PER_RONDE = 4

export interface Somstand {
  som: Som
  /** De tijd voor de volgende keer, in seconden. */
  limietSec: number
  keer: number
  vlot: boolean
  beheerst: boolean
  laatst: string | null
  /** De tijd van de laatste goede poging, om "sneller dan vorige keer" te kunnen tonen. */
  laatsteGoedMs: number | null
}

export interface Tafelstand {
  sommen: Map<string, Somstand>
  /** Actieve tafels, in de volgorde waarin ze erbij kwamen. */
  actief: number[]
  /** Deeltafels: open zodra alle keersommen beheerst zijn; actieve deeltafels in de volgorde waarin ze erbij kwamen. */
  deelOpen: boolean
  actiefDeel: number[]
  /** Tafels die in de instapronde meteen vlot gingen. */
  snel: number[]
  instapGedaan: boolean
}

/** De volgende tijd na een poging: met de echte snelheid mee, en bij goed altijd minstens 1 seconde korter. */
export function volgendeLimiet(limietSec: number, uitkomst: Tafeluitkomst, tijdMs: number): number {
  if (uitkomst !== 'goed') return Math.min(MAX_SEC, limietSec + 2)
  return Math.max(MIN_SEC, Math.min(limietSec - 1, Math.ceil(tijdMs / 1000) + 1))
}

function vlotAantal(sommen: Map<string, Somstand>, b: number, soort: Somsoort = 'keer'): number {
  return sommenVanTafel(b, soort).filter((s) => sommen.get(s.id)!.vlot).length
}

/** Speelt alle pogingen op volgorde na: zo blijft een tafel die erbij kwam altijd actief. */
export function tafelstand(pogingen: Tafelpoging[], tijdzone: string): Tafelstand {
  const op = [...pogingen].sort((x, y) => x.tijdstip.localeCompare(y.tijdstip))
  const instap = op.filter((p) => p.instap)
  const snel = TAFELVOLGORDE.filter((b) => {
    const eigen = instap.filter((p) => ontleed(p.som).b === b)
    return eigen.length >= 2 && eigen.every((p) => p.uitkomst === 'goed' && p.tijdMs <= BEHEERST_MS)
  })
  const sommen = new Map<string, Somstand>()
  for (const b of TAFELVOLGORDE)
    for (const s of [...sommenVanTafel(b), ...sommenVanTafel(b, 'deel')])
      sommen.set(s.id, {
        som: s,
        limietSec: s.soort === 'keer' && snel.includes(b) ? BEGIN_SNELLE_TAFEL_SEC : MAX_SEC,
        keer: 0,
        vlot: false,
        beheerst: false,
        laatst: null,
        laatsteGoedMs: null,
      })
  const actief: number[] = TAFELVOLGORDE.slice(0, STARTTAFELS).map(Number)
  const voegToe = (b: number) => {
    if (!actief.includes(b)) actief.push(b)
  }
  const actiefDeel: number[] = []
  let deelOpen = false
  const snelleDagen = new Map<string, Set<string>>()
  const ontgrendel = () => {
    for (;;) {
      const volgende = TAFELVOLGORDE.find((b) => !actief.includes(b))
      if (volgende === undefined || !actief.every((b) => vlotAantal(sommen, b) >= VLOT_VOOR_VOLGENDE)) break
      voegToe(volgende)
    }
    if (!deelOpen && TAFELVOLGORDE.every((b) => sommenVanTafel(b).every((x) => sommen.get(x.id)!.beheerst))) {
      deelOpen = true
      actiefDeel.push(...TAFELVOLGORDE.slice(0, STARTTAFELS))
    }
    if (!deelOpen) return
    for (;;) {
      const volgende = TAFELVOLGORDE.find((b) => !actiefDeel.includes(b))
      if (volgende === undefined || !actiefDeel.every((b) => vlotAantal(sommen, b, 'deel') >= VLOT_VOOR_VOLGENDE)) return
      actiefDeel.push(volgende)
    }
  }
  let instapKlaar = false
  for (const p of op) {
    const st = sommen.get(p.som)
    if (!st) continue
    if (!p.instap && !instapKlaar) {
      instapKlaar = true
      snel.forEach(voegToe)
    }
    st.limietSec = volgendeLimiet(st.limietSec, p.uitkomst, p.tijdMs)
    st.keer++
    st.laatst = p.tijdstip
    st.vlot = p.uitkomst === 'goed' && p.tijdMs <= VLOT_MS
    if (p.uitkomst === 'goed') st.laatsteGoedMs = p.tijdMs
    if (p.uitkomst === 'goed' && p.tijdMs <= BEHEERST_MS) {
      const dagen = snelleDagen.get(p.som) ?? new Set<string>()
      dagen.add(kalenderdag(p.tijdstip, tijdzone))
      snelleDagen.set(p.som, dagen)
      if (dagen.size >= BEHEERST_DAGEN) st.beheerst = true
    }
    if (instapKlaar) ontgrendel()
  }
  const instapGedaan = instap.length > 0
  if (instapGedaan && !instapKlaar) {
    snel.forEach(voegToe)
    ontgrendel()
  }
  return { sommen, actief, snel, instapGedaan, deelOpen, actiefDeel }
}

/** Een willekeurig getal tussen 0 en 1; in tests vast, zodat de uitkomst voorspelbaar is. */
export type Toeval = () => number

function schud<T>(lijst: T[], toeval: Toeval): T[] {
  const uit = [...lijst]
  for (let i = uit.length - 1; i > 0; i--) {
    const j = Math.floor(toeval() * (i + 1))
    ;[uit[i], uit[j]] = [uit[j], uit[i]]
  }
  return uit
}

/** Zet de sommen zo dat dezelfde tafel niet twee keer achter elkaar komt, als dat kan (door elkaar oefenen). */
export function doorElkaar(sommen: Som[]): Som[] {
  const rest = [...sommen]
  const uit: Som[] = []
  while (rest.length > 0) {
    const vorige = uit[uit.length - 1]
    let i = rest.findIndex((s) => !vorige || (s.b !== vorige.b && s.a !== vorige.b))
    if (i < 0) i = 0
    uit.push(rest.splice(i, 1)[0])
  }
  return uit
}

/** De instapronde: van elke tafel 2 sommen, om te zien wat de leerling al vlot kan. */
export function instapronde(toeval: Toeval): Som[] {
  const sommen = TAFELVOLGORDE.flatMap((b) => schud([3, 4, 6, 7, 8, 9], toeval).slice(0, 2).map((a) => som(a, b)))
  return doorElkaar(schud(sommen, toeval))
}

function gewicht(st: Somstand, nu: string, tijdzone: string): number {
  // Beheerst, maar de laatste keer niet meer vlot: weer volop oefenen.
  if (st.beheerst && !st.vlot) return 4
  if (st.beheerst) {
    const dagen = st.laatst ? dagenTussen(st.laatst, nu, tijdzone) : 99
    return dagen >= HERHAAL_BEHEERST_NA_DAGEN ? 1 : 0.15
  }
  if (st.keer === 0) return 2.5
  if (!st.vlot) return 4
  return 2
}

function dagenTussen(van: string, tot: string, tijdzone: string): number {
  const a = Date.parse(kalenderdag(van, tijdzone))
  const b = Date.parse(kalenderdag(tot, tijdzone))
  return Math.round((b - a) / 86_400_000)
}

/**
 * Een gewone ronde uit de actieve tafels: sommen die nog niet vlot gaan het vaakst, nieuwe sommen ook, beheerste
 * sommen af en toe (gespreid). De eerste keer is het de instapronde.
 */
export function kiesRonde(
  stand: Tafelstand,
  nu: string,
  tijdzone: string,
  toeval: Toeval,
  aantal = SOMMEN_PER_RONDE,
  /** Sommen die er zeker in moeten, zoals de som waar de leerling een plan voor maakte. */
  voorrang: string[] = [],
): { sommen: Som[]; instap: boolean } {
  if (!stand.instapGedaan) return { sommen: instapronde(toeval), instap: true }
  const trek = (pool: { st: Somstand; w: number }[], n: number, in_: Som[]) => {
    while (n-- > 0 && pool.length > 0) {
      const totaal = pool.reduce((t, k) => t + k.w, 0)
      let r = toeval() * totaal
      let i = 0
      for (; i < pool.length - 1; i++) {
        r -= pool[i].w
        if (r <= 0) break
      }
      in_.push(pool.splice(i, 1)[0].st.som)
    }
  }
  const metGewicht = (ids: Som[]) =>
    ids.filter((x) => !voorrang.includes(x.id)).map((x) => stand.sommen.get(x.id)!).map((st) => ({ st, w: gewicht(st, nu, tijdzone) }))
  const gekozen: Som[] = voorrang.filter((id) => stand.sommen.has(id)).map(ontleed)
  const keer = metGewicht(stand.actief.flatMap((b) => sommenVanTafel(b)))
  if (stand.deelOpen) {
    // Deeltafels, met een paar keersommen als onderhoud (spec tafels, beslissing 9).
    trek(keer, Math.max(0, Math.min(ONDERHOUD_PER_RONDE, aantal - gekozen.length)), gekozen)
    trek(metGewicht(stand.actiefDeel.flatMap((b) => sommenVanTafel(b, 'deel'))), aantal - gekozen.length, gekozen)
  } else trek(keer, aantal - gekozen.length, gekozen)
  return { sommen: doorElkaar(schud(gekozen, toeval)), instap: false }
}

export type Trucsoort = 'keersom' | 'blijft' | 'nul-erachter' | 'omdraaien' | 'dubbel' | 'dubbel-dubbel' | 'drie-keer-dubbel' | 'helft-van-tien' | 'tien-min' | 'vijf-plus' | 'vijf-twee' | 'twee-plus'

export interface Truc {
  soort: Trucsoort
  naam: string
  uitleg: string
}

function trucMet(t: number, n: number, uitkomst: number): Truc {
  switch (t) {
    case 1:
      return { soort: 'blijft', naam: 'Keer 1', uitleg: `Keer 1 verandert niets: het blijft ${uitkomst}.` }
    case 10:
      return { soort: 'nul-erachter', naam: 'Keer 10', uitleg: `Keer 10: zet een 0 achter ${n}. Dat is ${uitkomst}.` }
    case 2:
      return { soort: 'dubbel', naam: 'Dubbel', uitleg: `Keer 2 is het dubbele: ${n} + ${n} = ${uitkomst}.` }
    case 5:
      return { soort: 'helft-van-tien', naam: 'Helft van keer 10', uitleg: `Keer 5 is de helft van keer 10: de helft van ${n * 10} is ${uitkomst}.` }
    case 9:
      return { soort: 'tien-min', naam: 'Keer 10, één keer eraf', uitleg: `Keer 9 is keer 10 min één keer: ${n * 10} − ${n} = ${uitkomst}.` }
    case 4:
      return { soort: 'dubbel-dubbel', naam: 'Dubbel dubbel', uitleg: `Keer 4 is twee keer verdubbelen: ${n} → ${n * 2} → ${uitkomst}.` }
    case 8:
      return { soort: 'drie-keer-dubbel', naam: 'Drie keer dubbel', uitleg: `Keer 8 is drie keer verdubbelen: ${n} → ${n * 2} → ${n * 4} → ${uitkomst}.` }
    case 3:
      return { soort: 'twee-plus', naam: 'Keer 2, één keer erbij', uitleg: `Keer 3 is keer 2 plus één keer: ${n * 2} + ${n} = ${uitkomst}.` }
    case 6:
      return { soort: 'vijf-plus', naam: 'Keer 5, één keer erbij', uitleg: `Keer 6 is keer 5 plus één keer: ${n * 5} + ${n} = ${uitkomst}.` }
    default:
      return { soort: 'vijf-twee', naam: 'Keer 5 plus keer 2', uitleg: `Keer 7 is keer 5 plus keer 2: ${n * 5} + ${n * 2} = ${uitkomst}.` }
  }
}

/** Alle trucs die bij deze som werken: via het ene of het andere getal, of door om te draaien. */
export function trucsVoor(s: Som, stand?: Tafelstand): Truc[] {
  // Delen: zoek de keersom die je al kent.
  if (s.soort === 'deel')
    return [{ soort: 'keersom', naam: 'Zoek de keersom', uitleg: `Welke som van de tafel van ${s.b} is ${s.uitkomst}? ${s.a} × ${s.b} = ${s.uitkomst}, dus ${s.uitkomst} : ${s.b} = ${s.a}.` }]
  const { a, b, uitkomst } = s
  const uit: Truc[] = []
  const om = stand?.sommen.get(`${b}x${a}`)
  if (a !== b && om?.vlot) uit.push({ soort: 'omdraaien', naam: 'Omdraaien', uitleg: `Draai hem om: ${b} × ${a} weet je al. Dat is ook ${uitkomst}.` })
  // De handigste truc eerst.
  const voorkeur = [1, 10, 2, 5, 9, 4, 3, 6, 8, 7]
  for (const t of voorkeur) {
    if (t === b) uit.push(trucMet(t, a, uitkomst))
    else if (t === a) uit.push(trucMet(t, b, uitkomst))
  }
  return uit.filter((t, i) => uit.findIndex((x) => x.soort === t.soort) === i)
}

/**
 * De handigste truc voor deze som (strategieontwikkeling): hoe je een som die je nog niet weet uitrekent vanuit
 * wat je wel weet. Omdraaien eerst, als de omgekeerde som al vlot gaat.
 */
export function trucVoor(s: Som, stand?: Tafelstand): Truc {
  return trucsVoor(s, stand)[0]
}

export interface Trucoptie {
  truc: Truc
  /** Werkt deze truc bij deze som? */
  past: boolean
  /** Bij een truc die niet past: bij welke tafel hij wel hoort. */
  hoortBij?: number
}

const TAFEL_VAN_TRUC: [Trucsoort, number][] = [
  ['dubbel', 2],
  ['helft-van-tien', 5],
  ['tien-min', 9],
  ['dubbel-dubbel', 4],
  ['drie-keer-dubbel', 8],
  ['twee-plus', 3],
  ['vijf-plus', 6],
  ['vijf-twee', 7],
]

/**
 * Drie trucs om uit te kiezen na een fout (spec tafels, beslissing 6): de leerling kiest zelf welke truc bij de
 * som past en gebruikt hem. Hooguit twee die passen, de rest hoort bij een andere tafel.
 */
export function trucopties(s: Som, stand: Tafelstand | undefined, toeval: Toeval): Trucoptie[] {
  const passend = trucsVoor(s, stand).filter((t) => t.soort !== 'blijft' && t.soort !== 'nul-erachter').slice(0, 2)
  const goed = passend.length > 0 ? passend : trucsVoor(s, stand).slice(0, 1)
  const soorten = new Set(goed.map((t) => t.soort))
  const anders = schud(
    TAFEL_VAN_TRUC.filter(([soort, t]) => !soorten.has(soort) && t !== s.a && t !== s.b),
    toeval,
  )
    .slice(0, 3 - goed.length)
    .map(([, t]) => ({ truc: trucMet(t, s.a, t * s.a), past: false, hoortBij: t }))
  return schud([...goed.map((truc) => ({ truc, past: true })), ...anders], toeval)
}

/** Een voornemen na de ronde bij één som die misging; de app kijkt de volgende keer of het werkte. */
export interface Tafelvoornemen {
  som: string
  plan: string
  tijdstip: string
}

/** De plannen om uit te kiezen, met de truc en het omdraaien voor deze som erin. */
export function tafelplannen(s: Som, stand?: Tafelstand): { id: string; tekst: string }[] {
  const truc = trucsVoor(s, stand).find((t) => t.soort !== 'omdraaien') ?? trucVoor(s, stand)
  const plannen = [{ id: 'truc', tekst: `🧰 De truc gebruiken: ${truc.naam.toLowerCase()}` }]
  if (s.soort === 'keer' && s.a !== s.b) plannen.push({ id: 'omdraaien', tekst: `🔄 Omdraaien: ${s.b} × ${s.a}` })
  plannen.push({ id: 'hardop', tekst: `🗣️ Een paar keer hardop zeggen: ${somTekst(s)} = ${antwoordVan(s)}` })
  plannen.push({ id: 'rustig', tekst: '🧠 Eerst rustig rekenen in plaats van gokken' })
  return plannen
}

/** De vraag na de ronde, in een paar formuleringen: nooit twee keer achter elkaar dezelfde. */
export function tafelplanVraag(variant: number, s: Som): string {
  const som = somTekst(s)
  return [
    `Bij ${som} ging het nog mis. Wat doe je de volgende keer?`,
    `${som} was lastig. Hoe pak je hem de volgende keer aan?`,
    `Welk plan kies je voor ${som}? Die komt de volgende ronde terug.`,
  ][variant % 3]
}

/** De som die het meest misging in deze ronde: eerst fout of te laat, en het langzaamst. */
export function lastigsteSom(alle: Tafelpoging[], rondeId: string): Som | undefined {
  const eerste = new Map<string, Tafelpoging>()
  for (const p of alle) if (p.rondeId === rondeId && !p.instap && !eerste.has(p.som)) eerste.set(p.som, p)
  const mis = [...eerste.values()].filter((p) => p.uitkomst !== 'goed').sort((x, y) => y.tijdMs - x.tijdMs)
  return mis[0] ? ontleed(mis[0].som) : undefined
}

/** Hoe het voornemen afliep, als de som na het voornemen langskwam: binnen de tijd goed, of nog niet. */
export function uitkomstTafelvoornemen(voornemen: Tafelvoornemen | null, alle: Tafelpoging[]): { uitkomst: 'gelukt' | 'nog-niet'; poging: Tafelpoging } | null {
  if (!voornemen) return null
  const poging = alle
    .filter((p) => p.som === voornemen.som && p.tijdstip > voornemen.tijdstip)
    .sort((x, y) => x.tijdstip.localeCompare(y.tijdstip))[0]
  if (!poging) return null
  return { uitkomst: poging.uitkomst === 'goed' ? 'gelukt' : 'nog-niet', poging }
}

export interface Rondebewijs {
  /** Sommen die nu sneller goed gingen dan de vorige keer. */
  sneller: number
  /** Sommen die nu binnen 3 seconden goed gingen. */
  opDoel: number
  goed: number
  totaal: number
  /** Tafels die door deze ronde erbij kwamen. */
  nieuweTafels: number[]
  /** Deeltafels die door deze ronde erbij kwamen (bij de eerste keer open: de starttafels). */
  nieuweDeeltafels: number[]
  /** Sommen die door deze ronde beheerst zijn. */
  nuBeheerst: number
}

/** Het eigen bewijs na een ronde: vergeleken met de vorige keer, niet met een ander. */
export function rondebewijs(alle: Tafelpoging[], rondeId: string, tijdzone: string): Rondebewijs {
  const ronde = alle.filter((p) => p.rondeId === rondeId)
  const eerder = alle.filter((p) => p.rondeId !== rondeId)
  const voor = tafelstand(eerder, tijdzone)
  const na = tafelstand(alle, tijdzone)
  const eerste = new Map<string, Tafelpoging>()
  for (const p of ronde) if (!eerste.has(p.som)) eerste.set(p.som, p)
  let sneller = 0
  for (const p of eerste.values()) {
    const vorig = voor.sommen.get(p.som)?.laatsteGoedMs
    if (p.uitkomst === 'goed' && vorig != null && p.tijdMs < vorig) sneller++
  }
  return {
    sneller,
    opDoel: [...eerste.values()].filter((p) => p.uitkomst === 'goed' && p.tijdMs <= BEHEERST_MS).length,
    goed: [...eerste.values()].filter((p) => p.uitkomst === 'goed').length,
    totaal: eerste.size,
    nieuweTafels: na.actief.filter((b) => !voor.actief.includes(b) && voor.instapGedaan),
    nieuweDeeltafels: na.actiefDeel.filter((b) => !voor.actiefDeel.includes(b)),
    nuBeheerst: [...na.sommen.values()].filter((s) => s.beheerst && !voor.sommen.get(s.som.id)!.beheerst).length,
  }
}

/** Waar een som staat, voor het raster: kennis apart van strategie. */
export type Somstatus = 'nieuw' | 'bezig' | 'vlot' | 'beheerst'

export function somstatus(st: Somstand): Somstatus {
  if (st.beheerst) return 'beheerst'
  if (st.vlot) return 'vlot'
  return st.keer === 0 ? 'nieuw' : 'bezig'
}

/** Zoveel rondes per dag is het dagdoel: kort en vaak, met een duidelijk eindpunt (spec tafels, beslissing 8). */
export const DAGDOEL_RONDES = 2
/** Een ronde telt mee voor het dagdoel als er minstens zoveel sommen in zitten (niet na twee sommen gestopt). */
export const SOMMEN_VOOR_VOLLE_RONDE = 15

/** Hoe lang een ronde duurde: van het begin van de eerste som tot het eind van de laatste. */
export function rondeduurMs(alle: Tafelpoging[], rondeId: string): number {
  const ronde = alle.filter((p) => p.rondeId === rondeId).sort((x, y) => x.tijdstip.localeCompare(y.tijdstip))
  if (ronde.length === 0) return 0
  return Date.parse(ronde[ronde.length - 1].tijdstip) - (Date.parse(ronde[0].tijdstip) - ronde[0].tijdMs)
}

/** De rondes van vandaag die meetellen voor het dagdoel, de oudste eerst. */
export function rondesVandaag(alle: Tafelpoging[], nu: string, tijdzone: string): string[] {
  const dag = kalenderdag(nu, tijdzone)
  const aantal = new Map<string, { n: number; eerste: string }>()
  for (const p of alle) {
    if (kalenderdag(p.tijdstip, tijdzone) !== dag) continue
    const r = aantal.get(p.rondeId) ?? { n: 0, eerste: p.tijdstip }
    r.n++
    if (p.tijdstip < r.eerste) r.eerste = p.tijdstip
    aantal.set(p.rondeId, r)
  }
  return [...aantal.entries()]
    .filter(([, r]) => r.n >= SOMMEN_VOOR_VOLLE_RONDE)
    .sort((a, b) => a[1].eerste.localeCompare(b[1].eerste))
    .map(([id]) => id)
}

/** De ronde vóór deze (uit eerdere pogingen, geen instapronde), om de duur mee te vergelijken. */
export function vorigeRonde(alle: Tafelpoging[], rondeId: string): string | undefined {
  const start = new Map<string, string>()
  for (const p of alle) if (!p.instap && (!start.has(p.rondeId) || p.tijdstip < start.get(p.rondeId)!)) start.set(p.rondeId, p.tijdstip)
  const deze = start.get(rondeId)
  if (!deze) return undefined
  const volle = new Set(
    [...start.keys()].filter((id) => alle.filter((p) => p.rondeId === id).length >= SOMMEN_VOOR_VOLLE_RONDE),
  )
  return [...start.entries()]
    .filter(([id, t]) => id !== rondeId && t < deze && volle.has(id))
    .sort((a, b) => b[1].localeCompare(a[1]))[0]?.[0]
}

/** Een duur als "2 min 10 s" of "50 s". */
export function duurTekst(ms: number): string {
  const s = Math.max(1, Math.round(ms / 1000))
  const min = Math.floor(s / 60)
  return min === 0 ? `${s} s` : `${min} min ${String(s % 60).padStart(2, '0')} s`
}

/**
 * Mijlpalen (spec tafels, beslissing 10): een tafel helemaal vol sterren levert punten op, meer voor de
 * moeilijke tafels; 7 en 8 geven er ook een eigen spul bij. Alle tafels vol: kampioen, met een medaille.
 */
export const TAFELBONUS: Record<number, number> = { 1: 25, 2: 25, 5: 25, 10: 25, 3: 50, 4: 50, 9: 50, 6: 75, 7: 100, 8: 100 }
export const KAMPIOEN_BONUS = 250
const TAFELSPUL: Partial<Record<number, string>> = { 7: 'maatje-zevenster', 8: 'rug-octoarmen' }

export interface Tafelmijlpaal {
  id: string
  soort: Somsoort
  /** De tafel, of null voor kampioen (alle tafels). */
  tafel: number | null
  punten: number
  /** Een spul voor de bemanning, als er een bij hoort. */
  spul?: string
  tekst: string
}

export function tafelmijlpalen(stand: Tafelstand): Tafelmijlpaal[] {
  const uit: Tafelmijlpaal[] = []
  for (const soort of ['keer', 'deel'] as const) {
    const vol = TAFELVOLGORDE.filter((b) => sommenVanTafel(b, soort).every((x) => stand.sommen.get(x.id)?.beheerst))
    const naam = soort === 'keer' ? 'Tafel' : 'Deeltafel'
    for (const b of vol)
      uit.push({
        id: `${soort}-${b}`,
        soort,
        tafel: b,
        punten: TAFELBONUS[b],
        spul: soort === 'keer' ? TAFELSPUL[b] : undefined,
        tekst: `${naam} van ${b} vol sterren!`,
      })
    if (vol.length === TAFELVOLGORDE.length)
      uit.push({
        id: `${soort}-kampioen`,
        soort,
        tafel: null,
        punten: KAMPIOEN_BONUS,
        spul: soort === 'keer' ? 'badge-keerkampioen' : 'badge-deelkampioen',
        tekst: soort === 'keer' ? 'Keerkampioen: alle keertafels vol sterren!' : 'Deelkampioen: alle deeltafels vol sterren!',
      })
  }
  return uit
}
