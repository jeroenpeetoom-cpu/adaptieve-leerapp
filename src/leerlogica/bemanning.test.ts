import { describe, expect, it } from 'vitest'
import {
  BEGINSTAND,
  claim,
  claimbaar,
  claimVerrassing,
  doelOpties,
  keerOefenenNodig,
  kiesDoel,
  spaardoel,
  kiesPoppetje,
  komendeStappen,
  SPULLEN,
  sterrenroute,
  trekAan,
  vooruitgangUit,
  zoekVerrassing,
  STANDAARD_INSTELLINGEN,
  type Leeritem,
  type Poging,
} from './index'

describe('de sterrenroute', () => {
  it('ligt vast: elke 100 punten een stap, zonder zeldzame spullen', () => {
    const route = sterrenroute()
    expect(route).toEqual(sterrenroute())
    expect(route[0]).toMatchObject({ vanaf: 100, beloning: { soort: 'spul', id: 'pak-rood' } })
    const zeldzaam = SPULLEN.filter((s) => s.zeldzaam || s.reeks || s.mijlpaal).map((s) => s.id)
    for (const s of route) {
      const ids = s.beloning.soort === 'keuze' ? s.beloning.ids : [s.beloning.id]
      for (const id of ids) expect(zeldzaam).not.toContain(id)
    }
  })
  it('gaat na Admiraal verder, met grotere stappen en elk spul één keer', () => {
    const tweede = sterrenroute().filter((s) => s.id.startsWith('stap2-'))
    expect(tweede[0].vanaf).toBe(3200)
    expect(tweede.at(-1)!.vanaf).toBeGreaterThan(12500)
    const ids = sterrenroute().flatMap((s) => (s.beloning.soort === 'keuze' ? s.beloning.ids : s.beloning.soort === 'spul' ? [s.beloning.id] : []))
    // Elk spul op de route komt één keer voor, behalve de keuzes die later terugkomen.
    expect(new Set(ids).size).toBe(SPULLEN.filter((s) => !s.zeldzaam && !s.reeks && !s.mijlpaal).length)
    // Wie nu net voorbij het oude eind zit, heeft weer iets om voor te sparen.
    expect(komendeStappen(4975, 1)[0]).toMatchObject({ vanaf: 5000 })
  })
  it('geeft bij elke nieuwe rang een poppetje', () => {
    const poppetjes = sterrenroute().filter((s) => s.beloning.soort === 'poppetje')
    expect(poppetjes.map((s) => s.vanaf)).toEqual([250, 750, 1500, 3000, 5000, 7500, 10000, 12500])
  })
  it('laat bij een keuze niets voorgoed liggen: het andere spul komt later terug', () => {
    let stand = BEGINSTAND
    const punten = 20000
    for (const stap of claimbaar(punten, stand)) {
      const b = stap.beloning
      stand = claim(stand, punten, stap.id, b.soort === 'keuze' ? b.ids.find((id) => !stand.bezit.includes(id)) : undefined)
    }
    const opRoute = SPULLEN.filter((s) => !s.zeldzaam && !s.reeks && !s.mijlpaal).map((s) => s.id)
    expect([...stand.bezit].sort()).toEqual([...opRoute].sort())
    expect(stand.poppetjes).toHaveLength(9)
    expect(claimbaar(punten, stand)).toEqual([])
  })
})

describe('claimen', () => {
  it('kan alleen wat bereikt is', () => {
    expect(claimbaar(99, BEGINSTAND)).toEqual([])
    expect(claimbaar(250, BEGINSTAND).map((s) => s.id)).toEqual(['stap-1', 'stap-2', 'rang-piloot'])
    expect(claim(BEGINSTAND, 150, 'stap-2')).toBe(BEGINSTAND)
  })
  it('geeft bij een keuze alleen een van de twee', () => {
    const stand = claim(BEGINSTAND, 400, 'stap-4', 'badge-ster')
    expect(stand.bezit).toEqual(['badge-ster'])
    expect(claim(BEGINSTAND, 400, 'stap-4', 'pak-goud')).toBe(BEGINSTAND)
    expect(claim(BEGINSTAND, 400, 'stap-4')).toBe(BEGINSTAND)
  })
  it('claimt een stap maar één keer', () => {
    const een = claim(BEGINSTAND, 100, 'stap-1')
    expect(claim(een, 100, 'stap-1')).toBe(een)
    expect(komendeStappen(100, 2).map((s) => s.id)).toEqual(['stap-2', 'rang-piloot'])
  })
})

describe('aankleden', () => {
  it('trekt alleen spullen aan die hij heeft, in het goede vak, per poppetje', () => {
    let stand = claim(BEGINSTAND, 100, 'stap-1')
    stand = trekAan(stand, 'pak', 'pak-rood')
    expect(stand.aan.nova).toEqual({ pak: 'pak-rood' })
    expect(trekAan(stand, 'hoofd', 'pak-rood')).toBe(stand)
    expect(trekAan(stand, 'hoofd', 'hoofd-kroon')).toBe(stand)
    expect(trekAan(stand, 'pak', null).aan.nova).toEqual({})
    expect(kiesPoppetje(stand, 'vonk')).toBe(stand)
  })
})

describe('verrassingen', () => {
  const v = (sleutel: string) => ({ sleutel, reden: `reden ${sleutel}` })
  it('komt bij nieuwe vooruitgang, met een zeldzaam spul en de reden', () => {
    const stand = zoekVerrassing(BEGINSTAND, [v('a')], '2026-12-05T15:00:00.000Z')
    expect(stand.verrassingen).toHaveLength(1)
    expect(stand.verrassingen[0]).toMatchObject({ reden: 'reden a', geclaimd: false })
    expect(SPULLEN.find((s) => s.id === stand.verrassingen[0].spulId)?.zeldzaam).toBe(true)
    const geclaimd = claimVerrassing(stand, stand.verrassingen[0].id)
    expect(geclaimd.bezit).toContain(stand.verrassingen[0].spulId)
    expect(claimVerrassing(geclaimd, stand.verrassingen[0].id)).toBe(geclaimd)
  })
  it('hoogstens één per 5 dagen, en oude vooruitgang stapelt niet op', () => {
    const een = zoekVerrassing(BEGINSTAND, [v('a'), v('b')], '2026-12-05T15:00:00.000Z')
    expect(een.verrassingen).toHaveLength(1)
    const twee = zoekVerrassing(een, [v('a'), v('b'), v('c')], '2026-12-07T15:00:00.000Z')
    expect(twee.verrassingen).toHaveLength(1)
    // Na 5 dagen, maar zonder nieuwe vooruitgang: niets.
    expect(zoekVerrassing(twee, [v('a'), v('b'), v('c')], '2026-12-12T15:00:00.000Z').verrassingen).toHaveLength(1)
    expect(zoekVerrassing(twee, [v('d')], '2026-12-12T15:00:00.000Z').verrassingen).toHaveLength(2)
  })
})

describe('vooruitgang', () => {
  const item: Leeritem = { id: 'r', soort: 'woordpaar', bronId: 'b', woordpaarId: 'wp', bronversie: 1, oefenrichting: { van: 'en', naar: 'nl' }, vraag: 'bridge', toegestaneAntwoorden: ['brug'] }
  let n = 0
  const p = (dag: number, oordeel: Poging['oordeel'], extra: Partial<Poging> = {}): Poging => ({
    id: `p${++n}`,
    sessieId: `s${dag}`,
    leeritemId: 'r',
    bronversie: 1,
    antwoord: '',
    oordeel,
    hulp: 'vrij opgehaald',
    antwoordZelfToegevoegd: false,
    strategie: null,
    ingesproken: false,
    tijdstip: `2026-11-${String(dag).padStart(2, '0')}T10:00:00.000Z`,
    regelversie: 1,
    ...extra,
  })
  it('telt doorzetten: eerst vaak mis, nu dagen later nog goed', () => {
    const mis = [p(1, 'fout'), p(1, 'niet geweten'), p(2, 'fout')]
    const later = [p(3, 'goed'), p(5, 'goed'), p(9, 'goed'), p(16, 'goed')]
    expect(vooruitgangUit(mis, [item], STANDAARD_INSTELLINGEN, {})).toEqual([])
    const uit = vooruitgangUit([...mis, ...later], [item], STANDAARD_INSTELLINGEN, {})
    expect(uit.map((v) => v.sleutel)).toEqual(['doorzetten:r'])
    expect(uit[0].reden).toContain('bridge')
  })
  it('telt een foutloze toetsronde en een zelf gekozen strategie', () => {
    const ronde = Array.from({ length: 5 }, () => p(20, 'goed', { toetsvorm: true, sessieId: 'toets' }))
    const uit = vooruitgangUit(ronde, [], STANDAARD_INSTELLINGEN, { 'beelden koppelen': 4, geheugenroute: 2 })
    expect(uit.map((v) => v.sleutel)).toEqual(['toetsronde:toets', 'strategie:beelden koppelen'])
    expect(vooruitgangUit([...ronde.slice(0, 4), p(20, 'fout', { toetsvorm: true, sessieId: 'toets' })], [], STANDAARD_INSTELLINGEN, {})).toEqual([])
  })
})

describe('spaardoel', () => {
  it('is zonder keuze de eerstvolgende stap, gerekend vanaf de laatste bereikte stap', () => {
    const d = spaardoel(160, BEGINSTAND)!
    expect(d).toMatchObject({ stap: { id: 'stap-2' }, start: 100, nog: 40, zelfGekozen: false })
    expect(d.voortgang).toBeCloseTo(0.6)
    expect(d.tussen).toEqual([])
  })
  it('laat kiezen uit de komende stappen en het eerstvolgende poppetje, niet verder', () => {
    const opties = doelOpties(260, BEGINSTAND).map((s) => s.id)
    expect(opties).toEqual(['stap-3', 'stap-4', 'stap-5', 'stap-6', 'rang-kapitein'])
    expect(kiesDoel(BEGINSTAND, 260, 'stap-9')).toBe(BEGINSTAND)
  })
  it('houdt een gekozen doel vast, met de stappen onderweg, tot het geclaimd is', () => {
    let stand = kiesDoel(BEGINSTAND, 260, 'rang-kapitein')
    let d = spaardoel(260, stand)!
    expect(d).toMatchObject({ stap: { id: 'rang-kapitein' }, start: 250, nog: 490, zelfGekozen: true })
    expect(d.tussen.length).toBe(5)
    // Onderweg gaat de balk niet terug naar nul.
    d = spaardoel(520, stand)!
    expect(d.start).toBe(250)
    expect(d.voortgang).toBeCloseTo(0.54)
    // Gehaald maar nog niet geclaimd: vol.
    expect(spaardoel(800, stand)).toMatchObject({ nog: 0, voortgang: 1 })
    stand = claim(stand, 800, 'rang-kapitein')
    expect(spaardoel(800, stand)).toMatchObject({ stap: { id: 'stap-9' }, zelfGekozen: false })
  })
  it('schat hoe vaak hij nog moet oefenen', () => {
    expect(keerOefenenNodig(40, 300, 6)).toBe(1)
    expect(keerOefenenNodig(160, 300, 6)).toBe(4)
    expect(keerOefenenNodig(40, 0, 0)).toBeNull()
  })
})
