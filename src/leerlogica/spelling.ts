// Spelling (spec .scratch/spelling): foutcodering, status per vaardigheid uit bewijs, herhaling en het actieve
// leerdoel. Alles wordt afgeleid uit de pogingen; er wordt geen niveau of diagnose opgeslagen.
import { VAARDIGHEDEN, vaardigheidMetId, type Band, type Itemsoort, type Vaardigheid, type Woorditem } from './spellingcatalogus'
import { kalenderdag, telDagenOp } from './tijd'

export * from './spellingcatalogus'

/** De foutsoort is de vaardigheid die bij de fout hoort, of 'onzeker' als de oorzaak niet betrouwbaar te zeggen is. */
export type Foutcode = string

export type Spellingvorm = 'probe' | 'school' | 'les' | 'herhaling' | 'zin'

export interface Spellingpoging {
  id: string
  vaardigheid: string
  woord: string
  itemsoort: Itemsoort | 'school'
  vorm: Spellingvorm
  antwoord: string
  goed: boolean
  foutcode: Foutcode | null
  /** Een aanwijzing gebruikt vóór het antwoord. */
  hint: boolean
  /** Bij de reflectie: koos of benoemde het kind de denkstap die past (bewijs van expliciete kennis)? */
  denkstap?: boolean
  zeker?: 'zeker' | 'twijfel'
  /** De les waar deze poging bij hoort (voor punten: een afgeronde les telt als volhouden). */
  lesId?: string
  tijdstip: string
}

// ── Foutcodering ─────────────────────────────────────────────────────────────

export const normaliseerSpelling = (w: string): string => w.trim().toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ')

const KLINKERS = 'aeiouy'
const isMedeklinker = (ch: string | undefined) => !!ch && /[a-z]/.test(ch) && !KLINKERS.includes(ch)

function overal(woord: string, van: string, naar: string): string[] {
  const uit: string[] = []
  for (let i = woord.indexOf(van); i >= 0; i = woord.indexOf(van, i + 1)) uit.push(woord.slice(0, i) + naar + woord.slice(i + van.length))
  return uit
}

/** Verkeerde vormen per foutsoort: zo herkent de app een fout zonder te gokken. */
const VARIANTEN: Record<string, (w: string) => string[]> = {
  verlengen: (w) => {
    const uit: string[] = []
    if (/d$/.test(w) && !/dt$/.test(w)) uit.push(w.slice(0, -1) + 't', w + 't')
    if (/b$/.test(w)) uit.push(w.slice(0, -1) + 'p')
    if (/[^d]t$/.test(w)) uit.push(w.slice(0, -1) + 'd')
    if (/p$/.test(w)) uit.push(w.slice(0, -1) + 'b')
    return uit
  },
  'ww-dt': (w) => {
    if (/dt$/.test(w)) return [w.slice(0, -1), w.slice(0, -2) + 't', w.slice(0, -2) + 'tt']
    if (/d$/.test(w)) return [w + 't', w.slice(0, -1) + 't']
    if (/t$/.test(w)) return [w + 't', w.slice(0, -1) + 'd', w.slice(0, -1) + 'dt']
    return []
  },
  'kort-dubbel': (w) => {
    const uit: string[] = []
    for (let i = 1; i < w.length; i++) if (w[i] === w[i - 1] && isMedeklinker(w[i]) && KLINKERS.includes(w[i - 2] ?? '')) uit.push(w.slice(0, i) + w.slice(i + 1))
    return uit
  },
  'lang-enkel': (w) => {
    const uit: string[] = []
    for (let i = 0; i < w.length; i++) {
      const k = w[i]
      if (!'aeou'.includes(k)) continue
      if (KLINKERS.includes(w[i - 1] ?? '') || KLINKERS.includes(w[i + 1] ?? '')) continue
      // Open klankgroep: na de klinker één medeklinker en dan weer een klinker.
      if (isMedeklinker(w[i + 1]) && KLINKERS.includes(w[i + 2] ?? '')) {
        uit.push(w.slice(0, i + 1) + k + w.slice(i + 1))
        uit.push(w.slice(0, i + 2) + w[i + 1] + w.slice(i + 2))
      }
    }
    return uit
  },
  'aai-ooi-oei': (w) => [...overal(w, 'aai', 'aa'), ...overal(w, 'aai', 'ai'), ...overal(w, 'ooi', 'oo'), ...overal(w, 'ooi', 'oi'), ...overal(w, 'oei', 'oe'), ...overal(w, 'oei', 'oi')],
  'ei-ij': (w) => [...overal(w, 'ei', 'ij'), ...overal(w, 'ij', 'ei'), ...overal(w, 'ij', 'y'), ...overal(w, 'ei', 'y')],
  'au-ou': (w) => [...overal(w, 'au', 'ou'), ...overal(w, 'ou', 'au')],
  'eeuw-ieuw': (w) => [...overal(w, 'eeuw', 'eeu'), ...overal(w, 'eeuw', 'eew'), ...overal(w, 'ieuw', 'ieu'), ...overal(w, 'ieuw', 'iew'), ...(/uw$/.test(w) && !/[ei]euw$/.test(w) ? [w.slice(0, -1)] : [])],
  'ig-lijk': (w) => {
    if (/lijk$/.test(w)) return ['luk', 'lek', 'lik', 'leik', 'lijkt'].map((e) => w.slice(0, -4) + e)
    if (/ig$/.test(w)) return ['ug', 'ich', 'igh', 'eg', 'uch'].map((e) => w.slice(0, -2) + e)
    return []
  },
  verkleinwoord: (w) => {
    const m = /^(.*?)(etje|tje|pje|je)$/.exec(w)
    if (!m) return []
    let stam = m[1]
    // Bij -etje staat er een dubbele medeklinker voor: bal-letje.
    if (m[2] === 'etje' && stam.length > 1 && stam.at(-1) === stam.at(-2)) stam = stam.slice(0, -1)
    const vormen = ['je', 'tje', 'pje', 'etje'].map((e) => stam + e)
    vormen.push(stam + stam.at(-1) + 'etje', stam + 'tjes')
    return vormen.filter((v) => v !== w)
  },
  samenstelling: (w) => VARIANTEN['kort-dubbel'](w).concat(overal(w, 'dd', 'd'), overal(w, 'dt', 't'), overal(w, 'ss', 's'), overal(w, 'tt', 't')),
}

/** Een letter weg of twee letters omgedraaid: klanken missen of in de verkeerde volgorde. */
function klankfout(doel: string, antwoord: string): boolean {
  if (antwoord.length === doel.length - 1) {
    for (let i = 0; i < doel.length; i++) if (doel.slice(0, i) + doel.slice(i + 1) === antwoord) return true
  }
  if (antwoord.length === doel.length) {
    for (let i = 0; i < doel.length - 1; i++) if (doel.slice(0, i) + doel[i + 1] + doel[i] + doel.slice(i + 2) === antwoord) return true
  }
  return false
}

/**
 * De foutsoort van een antwoord, of null als het goed is. Eerst de vaardigheid van het woord zelf, dan de rest.
 * Lukt het niet om de oorzaak betrouwbaar te bepalen (een tikfout, meer fouten tegelijk): 'onzeker'.
 */
export function codeerFout(doel: string, antwoord: string, vaardigheid?: string): Foutcode | null {
  const d = normaliseerSpelling(doel)
  const a = normaliseerSpelling(antwoord)
  if (d === a) return null
  if (a === '') return 'onzeker'
  const volgorde = [...(vaardigheid && VARIANTEN[vaardigheid] ? [vaardigheid] : []), ...Object.keys(VARIANTEN).filter((k) => k !== vaardigheid && k !== 'ww-dt' && k !== 'samenstelling')]
  for (const soort of volgorde) if (VARIANTEN[soort](d).includes(a)) return soort
  if (klankfout(d, a)) return 'klank-teken'
  return 'onzeker'
}

// ── Status per vaardigheid ───────────────────────────────────────────────────

/** De statussen uit de brief, plus de stap ervoor: één fout is nog geen patroon. */
export type Spellingstatus = 'niet in beeld' | 'onzeker' | 'in beeld' | 'wordt geoefend' | 'zelfstandig' | 'transfer gezien' | 'onderhoud'
export const STATUSVOLGORDE: Spellingstatus[] = ['niet in beeld', 'onzeker', 'in beeld', 'wordt geoefend', 'zelfstandig', 'transfer gezien', 'onderhoud']

/**
 * Startwaarden voor de beslisregels. Geen gevalideerde norm (spec spelling): bijstellen na gebruik.
 */
export const SPELLINGREGELS = {
  /** Zoveel verschillende woorden met dezelfde foutsoort voordat een patroon "in beeld" is. */
  foutenVoorPatroon: 2,
  /** Zelfstandig: zoveel verschillende oefenwoorden zonder hint goed … */
  zelfstandigWoorden: 3,
  /** … verspreid over zoveel dagen. */
  zelfstandigDagen: 2,
  /** Transfer: zoveel nieuwe woorden zonder hint goed, op een latere dag dan de eerste les … */
  transferWoorden: 2,
  /** … en zoveel zinnen goed. */
  transferZinnen: 1,
  /** Onderhoud: een herhaling zonder hint goed, minstens zoveel dagen na de transfer. */
  onderhoudNaDagen: 7,
  /** Intervallen in dagen voor de herhaling, per stap (startwaarden). */
  intervallen: [1, 3, 7, 14, 30],
}

export interface Spellingbewijs {
  /** Geoefende woorden later (op een andere dag) zonder hint goed. */
  laterGoed: number
  /** Keren dat het kind de passende denkstap koos of benoemde. */
  denkstap: number
  /** Nieuwe woorden zonder hint goed. */
  nieuweWoorden: number
  /** Zinnen goed. */
  zinnen: number
  /** Voorbeelden voor de ouder: de laatste pogingen. */
  voorbeelden: Spellingpoging[]
}

export interface Vaardigheidstand {
  vaardigheid: Vaardigheid
  status: Spellingstatus
  bewijs: Spellingbewijs
  /** Verschillende woorden waarin deze foutsoort is gezien (probe, school en les). */
  fouten: string[]
  /** Volgende herhaling (kalenderdag), of null als er nog niets te herhalen is. */
  volgende: string | null
  stap: number
}

const dagVan = (p: Spellingpoging, tz: string) => kalenderdag(p.tijdstip, tz)

function stand(v: Vaardigheid, alle: Spellingpoging[], tz: string): Vaardigheidstand {
  const R = SPELLINGREGELS
  const fouten = [...new Set(alle.filter((p) => p.foutcode === v.id).map((p) => normaliseerSpelling(p.woord)))]
  const eigen = alle.filter((p) => p.vaardigheid === v.id && p.vorm !== 'probe' && p.vorm !== 'school').sort((a, b) => a.tijdstip.localeCompare(b.tijdstip))
  const eersteLesdag = eigen[0] ? dagVan(eigen[0], tz) : null
  const vrij = eigen.filter((p) => p.goed && !p.hint)
  const oefenGoed = vrij.filter((p) => p.itemsoort === 'oefen' && p.vorm !== 'zin')
  const nieuwGoed = vrij.filter((p) => p.itemsoort === 'nieuw' && p.vorm !== 'zin' && dagVan(p, tz) !== eersteLesdag)
  const zinnen = vrij.filter((p) => p.vorm === 'zin')
  const bewijs: Spellingbewijs = {
    laterGoed: new Set(oefenGoed.filter((p) => dagVan(p, tz) !== eersteLesdag).map((p) => p.woord)).size,
    denkstap: eigen.filter((p) => p.denkstap).length,
    nieuweWoorden: new Set(nieuwGoed.map((p) => p.woord)).size,
    zinnen: zinnen.length,
    voorbeelden: [...alle.filter((p) => p.vaardigheid === v.id || p.foutcode === v.id)].slice(-6),
  }

  let status: Spellingstatus = fouten.length >= R.foutenVoorPatroon ? 'in beeld' : fouten.length === 1 ? 'onzeker' : 'niet in beeld'
  if (eigen.length > 0) status = 'wordt geoefend'
  const zelfstandig =
    new Set(oefenGoed.map((p) => p.woord)).size >= R.zelfstandigWoorden && new Set(oefenGoed.map((p) => dagVan(p, tz))).size >= R.zelfstandigDagen
  let transferDag: string | null = null
  if (zelfstandig) {
    status = 'zelfstandig'
    if (bewijs.nieuweWoorden >= R.transferWoorden && bewijs.zinnen >= R.transferZinnen) {
      status = 'transfer gezien'
      transferDag = [...nieuwGoed, ...zinnen].map((p) => dagVan(p, tz)).sort().at(-1)!
      const laterGoed = vrij.some((p) => p.vorm === 'herhaling' && dagVan(p, tz) >= telDagenOp(transferDag!, R.onderhoudNaDagen))
      if (laterGoed) status = 'onderhoud'
    }
  }
  // Twee keer achter elkaar fout op dit patroon: weer gewoon oefenen (spec spelling, beslisregels).
  const laatste = eigen.slice(-2)
  if (laatste.length === 2 && laatste.every((p) => !p.goed) && STATUSVOLGORDE.indexOf(status) > STATUSVOLGORDE.indexOf('wordt geoefend')) status = 'wordt geoefend'

  // Herhaling per dag: zelfstandig goed → een stap verder; met hint → morgen weer; fout → terug naar het begin.
  let stap = 0
  let volgende: string | null = null
  const perDag = new Map<string, Spellingpoging[]>()
  for (const p of eigen) perDag.set(dagVan(p, tz), [...(perDag.get(dagVan(p, tz)) ?? []), p])
  for (const [dag, pogingen] of perDag) {
    if (pogingen.some((p) => !p.goed)) stap = 0
    else if (pogingen.every((p) => !p.hint)) stap = Math.min(stap + 1, R.intervallen.length)
    const interval = stap === 0 ? 1 : R.intervallen[stap - 1]
    volgende = telDagenOp(dag, pogingen.some((p) => p.hint) ? 1 : interval)
  }
  return { vaardigheid: v, status, bewijs, fouten, volgende, stap }
}

export interface Spellingprofiel {
  vaardigheden: Vaardigheidstand[]
}

export function spellingprofiel(pogingen: Spellingpoging[], tijdzone: string): Spellingprofiel {
  return { vaardigheden: VAARDIGHEDEN.map((v) => stand(v, pogingen, tijdzone)) }
}

const statusVan = (p: Spellingprofiel, id: string) => p.vaardigheden.find((s) => s.vaardigheid.id === id)!.status
const rang = (s: Spellingstatus) => STATUSVOLGORDE.indexOf(s)

/** Statussen waarbij een vaardigheid nog geoefend moet worden. */
const NOG_TE_DOEN: Spellingstatus[] = ['in beeld', 'wordt geoefend', 'zelfstandig']

/**
 * Het ene actieve leerdoel: de vaardigheid die al geoefend wordt maar nog geen transfer heeft, anders de eerste
 * die in beeld is. Ontbreekt er voorkennis die zelf in beeld is, dan eerst die (het kleinste ontbrekende stuk).
 */
export function actiefDoel(profiel: Spellingprofiel): Vaardigheid | null {
  const bezig = profiel.vaardigheden.filter((s) => s.status === 'wordt geoefend' || s.status === 'zelfstandig').sort((a, b) => a.vaardigheid.volgorde - b.vaardigheid.volgorde)
  if (bezig[0]) return bezig[0].vaardigheid
  const kandidaten = profiel.vaardigheden.filter((s) => NOG_TE_DOEN.includes(s.status)).sort((a, b) => a.vaardigheid.volgorde - b.vaardigheid.volgorde)
  for (const k of kandidaten) {
    const ontbreekt = voorkennisDieOntbreekt(profiel, k.vaardigheid)
    return ontbreekt ?? k.vaardigheid
  }
  return null
}

function voorkennisDieOntbreekt(profiel: Spellingprofiel, v: Vaardigheid): Vaardigheid | null {
  for (const id of v.voorkennis) {
    const s = statusVan(profiel, id)
    if (rang(s) >= rang('in beeld') && rang(s) < rang('transfer gezien')) {
      const dieper = voorkennisDieOntbreekt(profiel, vaardigheidMetId(id)!)
      return dieper ?? vaardigheidMetId(id)!
    }
  }
  return null
}

/** Eerder geleerde vaardigheden die vandaag terug moeten komen (onderhoud), naast het actieve doel. */
export function herhaalstapel(profiel: Spellingprofiel, vandaag: string, actief: Vaardigheid | null): Vaardigheid[] {
  return profiel.vaardigheden
    .filter((s) => s.vaardigheid.id !== actief?.id && rang(s.status) >= rang('zelfstandig') && s.volgende !== null && s.volgende <= vandaag)
    .map((s) => s.vaardigheid)
}

// ── Instapcheck ──────────────────────────────────────────────────────────────

const BANDEN: Band[] = ['groep 4-5', 'groep 5-6', 'groep 6-8']

/** De band die bij een leerjaar past; standaardaanbod, geen harde grens. */
export function bandVoor(leerjaar: string): Band {
  const groep = Number(/(\d+)/.exec(leerjaar)?.[1] ?? 6)
  return groep <= 4 ? 'groep 4-5' : groep <= 5 ? 'groep 5-6' : 'groep 6-8'
}

/**
 * De korte, brede scan (spec spelling, instappunt): één woord per vaardigheid die binnen de band valt. Een
 * vaardigheid met één fout ("onzeker") krijgt daarna een tweede woord, in een andere vorm (in een zin).
 */
export function instapwoorden(band: Band, gedaan: Spellingpoging[]): { vaardigheid: Vaardigheid; item: Woorditem; inZin: boolean }[] {
  const tot = BANDEN.indexOf(band)
  const uit: { vaardigheid: Vaardigheid; item: Woorditem; inZin: boolean }[] = []
  for (const v of VAARDIGHEDEN.filter((x) => BANDEN.indexOf(x.band) <= tot)) {
    const probes = gedaan.filter((p) => p.vorm === 'probe' && p.vaardigheid === v.id)
    const oefen = v.woorden.filter((w) => w.soort === 'oefen')
    if (probes.length === 0) uit.push({ vaardigheid: v, item: oefen[0], inZin: false })
    else if (probes.length === 1 && !probes[0].goed) uit.push({ vaardigheid: v, item: oefen[1], inZin: true })
  }
  return uit
}

// ── Een les samenstellen ─────────────────────────────────────────────────────

export interface Lesitem {
  vaardigheid: Vaardigheid
  item: Woorditem
  vorm: 'les' | 'herhaling' | 'zin'
}

/** Zoveel oefenwoorden per les; met contrast, transfer en herhaling erbij blijft een les kort. */
export const OEFENWOORDEN_PER_LES = 4

/**
 * De les van vandaag (spec spelling, oefenlus): oefenwoorden van het actieve doel (eerst wat nog niet zelfstandig
 * lukt), één contrastwoord, en zodra het zelfstandig gaat nieuwe woorden en een zin voor transfer. Daarachter één
 * woord per vaardigheid uit de herhaalstapel, steeds een ander woord.
 */
export function stelLesSamen(profiel: Spellingprofiel, doel: Vaardigheid, pogingen: Spellingpoging[], vandaag: string): Lesitem[] {
  const st = profiel.vaardigheden.find((s) => s.vaardigheid.id === doel.id)!
  const eigen = pogingen.filter((p) => p.vaardigheid === doel.id && p.vorm !== 'probe' && p.vorm !== 'school')
  const zelfGoed = new Set(eigen.filter((p) => p.goed && !p.hint).map((p) => p.woord))
  const laatst = (woord: string) => eigen.filter((p) => p.woord === woord).map((p) => p.tijdstip).sort().at(-1) ?? ''
  const oefen = doel.woorden
    .filter((w) => w.soort === 'oefen')
    .sort((a, b) => Number(zelfGoed.has(a.woord)) - Number(zelfGoed.has(b.woord)) || laatst(a.woord).localeCompare(laatst(b.woord)))
    .slice(0, OEFENWOORDEN_PER_LES)
  const items: Lesitem[] = oefen.map((item) => ({ vaardigheid: doel, item, vorm: 'les' }))
  const contrast = doel.woorden.filter((w) => w.soort === 'contrast')
  if (contrast.length > 0) {
    const keuze = contrast[eigen.length % contrast.length]
    items.splice(Math.min(2, items.length), 0, { vaardigheid: doel, item: keuze, vorm: 'les' })
  }
  if (rang(st.status) >= rang('zelfstandig')) {
    const nieuw = doel.woorden.filter((w) => w.soort === 'nieuw').sort((a, b) => Number(zelfGoed.has(a.woord)) - Number(zelfGoed.has(b.woord)))
    items.push(...nieuw.slice(0, 2).map((item) => ({ vaardigheid: doel, item, vorm: 'les' as const })))
    const zin = nieuw[2] ?? nieuw[0]
    if (zin) items.push({ vaardigheid: doel, item: zin, vorm: 'zin' })
  }
  for (const v of herhaalstapel(profiel, vandaag, doel)) {
    const gedaan = pogingen.filter((p) => p.vaardigheid === v.id).length
    const kandidaten = v.woorden.filter((w) => w.soort !== 'contrast')
    items.push({ vaardigheid: v, item: kandidaten[gedaan % kandidaten.length], vorm: 'herhaling' })
  }
  return items
}

/** Drie denkstappen om uit te kiezen bij de reflectie: de passende, twee andere en "ik wist het gewoon". */
export function denkstapOpties(doel: Vaardigheid, variant: number): { tekst: string; past: boolean }[] {
  const anderen = [...new Set(VAARDIGHEDEN.map((v) => v.denkstap).filter((d) => d !== doel.denkstap))]
  const twee = [anderen[variant % anderen.length], anderen[(variant + 3) % anderen.length]]
  const opties = [{ tekst: doel.denkstap, past: true }, ...twee.map((tekst) => ({ tekst, past: false }))]
  // Elke keer een andere volgorde, zodat de passende niet altijd bovenaan staat.
  const draai = variant % opties.length
  return [...opties.slice(draai), ...opties.slice(0, draai), { tekst: 'Ik wist het gewoon', past: false }]
}

/** De strategievraag na het spellen, in een paar formuleringen: nooit twee keer achter elkaar dezelfde. */
export function spellingReflectievraag(variant: number): string {
  return ['Wat deed je in je hoofd?', 'Hoe kwam je bij deze spelling?', 'Welke aanwijzing gebruikte je?'][variant % 3]
}

// ── Punten ───────────────────────────────────────────────────────────────────

/**
 * Punten voor spelling (spec spelling, beslissing 13), zoals bij woorden en tafels: volhouden (een les afgemaakt,
 * de instapcheck gedaan) en vooruitgang (zelf goed geschreven, een vaardigheid die zelfstandig gaat, transfer,
 * onderhoud). Geen punten voor snelheid of een reeks.
 */
export const SPELLINGPUNTEN = { instap: 20, les: 10, zelfGoed: 1, zelfstandig: 25, transfer: 50, onderhoud: 25 } as const
/** Een les telt als afgemaakt vanaf zoveel woorden. */
export const WOORDEN_VOOR_VOLLE_LES = 4

export function spellingpunten(pogingen: Spellingpoging[], tijdzone: string, band: Band): number {
  const P = SPELLINGPUNTEN
  const perLes = new Map<string, number>()
  for (const p of pogingen) if (p.lesId) perLes.set(p.lesId, (perLes.get(p.lesId) ?? 0) + 1)
  const lessen = [...perLes.values()].filter((n) => n >= WOORDEN_VOOR_VOLLE_LES).length
  const zelfGoed = pogingen.filter((p) => p.vorm !== 'probe' && p.vorm !== 'school' && p.goed && !p.hint).length
  const instap = pogingen.some((p) => p.vorm === 'probe') && instapwoorden(band, pogingen).length === 0 ? P.instap : 0
  let stappen = 0
  for (const s of spellingprofiel(pogingen, tijdzone).vaardigheden) {
    const r = rang(s.status)
    if (r >= rang('zelfstandig')) stappen += P.zelfstandig
    if (r >= rang('transfer gezien')) stappen += P.transfer
    if (r >= rang('onderhoud')) stappen += P.onderhoud
  }
  return instap + lessen * P.les + zelfGoed * P.zelfGoed + stappen
}
