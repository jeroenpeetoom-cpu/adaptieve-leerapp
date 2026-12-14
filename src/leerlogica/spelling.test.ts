import { describe, expect, it } from 'vitest'
import {
  actiefDoel,
  bandVoor,
  codeerFout,
  spellingpunten,
  SPELLINGPUNTEN,
  denkstapOpties,
  stelLesSamen,
  herhaalstapel,
  instapwoorden,
  normaliseerSpelling,
  spellingprofiel,
  VAARDIGHEDEN,
  vaardigheidMetId,
  type Spellingpoging,
} from './index'

const TZ = 'Europe/Amsterdam'
let n = 0
const p = (vaardigheid: string, woord: string, goed: boolean, dag: number, extra: Partial<Spellingpoging> = {}): Spellingpoging => ({
  id: `s${++n}`,
  vaardigheid,
  woord,
  itemsoort: 'oefen',
  vorm: 'les',
  antwoord: goed ? woord : '',
  goed,
  foutcode: goed ? null : vaardigheid,
  hint: false,
  tijdstip: `2026-12-${String(dag).padStart(2, '0')}T15:00:00.000Z`,
  ...extra,
})

describe('de woordenbank', () => {
  it('heeft per vaardigheid genoeg oefenwoorden en nieuwe woorden, en elk woord staat in zijn zin', () => {
    for (const v of VAARDIGHEDEN) {
      expect(v.woorden.filter((w) => w.soort === 'oefen').length, v.id).toBeGreaterThanOrEqual(5)
      expect(v.woorden.filter((w) => w.soort === 'nieuw').length, v.id).toBeGreaterThanOrEqual(3)
      for (const w of v.woorden) expect(normaliseerSpelling(w.zin), `${v.id}: ${w.woord}`).toMatch(new RegExp(`\\b${w.woord}\\b`))
      for (const k of v.voorkennis) expect(vaardigheidMetId(k), k).toBeDefined()
    }
  })
  it('een nieuw woord komt nooit ook als oefenwoord voor', () => {
    for (const v of VAARDIGHEDEN) {
      const oefen = v.woorden.filter((w) => w.soort === 'oefen').map((w) => w.woord)
      for (const w of v.woorden.filter((x) => x.soort === 'nieuw')) expect(oefen, `${v.id}: ${w.woord}`).not.toContain(w.woord)
    }
  })
  it('herkent bij elk oefenwoord de typische fout van zijn eigen vaardigheid', () => {
    const voorbeeld: Record<string, [string, string]> = {
      'lang-enkel': ['bomen', 'boomen'],
      'kort-dubbel': ['katten', 'katen'],
      verlengen: ['hond', 'hont'],
      'aai-ooi-oei': ['haai', 'haa'],
      'ei-ij': ['trein', 'trijn'],
      'au-ou': ['goud', 'gaud'],
      'eeuw-ieuw': ['leeuw', 'leeu'],
      'ig-lijk': ['vrolijk', 'vroluk'],
      verkleinwoord: ['balletje', 'baltje'],
      samenstelling: ['handdoek', 'handoek'],
      'ww-dt': ['vindt', 'vind'],
      'klank-teken': ['plant', 'pant'],
    }
    for (const v of VAARDIGHEDEN) {
      const [doel, fout] = voorbeeld[v.id]
      expect(codeerFout(doel, fout, v.id), v.id).toBe(v.id)
    }
  })
})

describe('foutcodering', () => {
  it('goed is geen fout, ook met hoofdletter of spatie', () => {
    expect(codeerFout('hond', ' Hond ')).toBeNull()
  })
  it('herkent de foutsoort ook buiten de eigen vaardigheid', () => {
    expect(codeerFout('paard', 'paart')).toBe('verlengen')
    expect(codeerFout('bomen', 'bommen')).toBe('lang-enkel')
    expect(codeerFout('gezellig', 'gezellug')).toBe('ig-lijk')
  })
  it('laat het onzeker bij een tikfout of meer fouten tegelijk', () => {
    expect(codeerFout('hond', 'honf')).toBe('onzeker')
    expect(codeerFout('handdoek', 'hantoek')).toBe('onzeker')
    expect(codeerFout('hond', '')).toBe('onzeker')
  })
})

describe('status per vaardigheid', () => {
  const status = (pogingen: Spellingpoging[], id: string) => spellingprofiel(pogingen, TZ).vaardigheden.find((s) => s.vaardigheid.id === id)!.status

  it('één fout is onzeker, dezelfde fout in een tweede woord is in beeld', () => {
    const een = [p('verlengen', 'hond', false, 1, { vorm: 'probe' })]
    expect(status(een, 'verlengen')).toBe('onzeker')
    const twee = [...een, p('samenstelling', 'paard', false, 1, { vorm: 'school', foutcode: 'verlengen' })]
    expect(status(twee, 'verlengen')).toBe('in beeld')
  })
  it('zelfstandig pas na drie oefenwoorden zonder hint op twee dagen', () => {
    const les = [p('verlengen', 'hond', true, 1), p('verlengen', 'hand', true, 1), p('verlengen', 'bord', true, 1)]
    expect(status(les, 'verlengen')).toBe('wordt geoefend')
    const met = [...les, p('verlengen', 'paard', true, 2, { hint: true })]
    expect(status(met, 'verlengen')).toBe('wordt geoefend')
    expect(status([...les, p('verlengen', 'paard', true, 2)], 'verlengen')).toBe('zelfstandig')
  })
  it('transfer pas met nieuwe woorden op een latere dag en een zin, nooit door één antwoord', () => {
    const basis = [p('verlengen', 'hond', true, 1), p('verlengen', 'hand', true, 1), p('verlengen', 'bord', true, 2)]
    const eenNieuw = [...basis, p('verlengen', 'vriend', true, 3, { itemsoort: 'nieuw' })]
    expect(status(eenNieuw, 'verlengen')).toBe('zelfstandig')
    const transfer = [...eenNieuw, p('verlengen', 'wind', true, 3, { itemsoort: 'nieuw' }), p('verlengen', 'bed', true, 3, { itemsoort: 'nieuw', vorm: 'zin' })]
    expect(status(transfer, 'verlengen')).toBe('transfer gezien')
    expect(status([...transfer, p('verlengen', 'hond', true, 11, { vorm: 'herhaling' })], 'verlengen')).toBe('onderhoud')
  })
  it('twee keer achter elkaar fout: weer gewoon oefenen', () => {
    const goed = [p('verlengen', 'hond', true, 1), p('verlengen', 'hand', true, 1), p('verlengen', 'bord', true, 2)]
    expect(status([...goed, p('verlengen', 'woord', false, 5), p('verlengen', 'brood', false, 5)], 'verlengen')).toBe('wordt geoefend')
  })
  it('herhaalt sneller na een hint of fout, en later na zelfstandig goed', () => {
    const v = (pogingen: Spellingpoging[]) => spellingprofiel(pogingen, TZ).vaardigheden.find((s) => s.vaardigheid.id === 'verlengen')!.volgende
    expect(v([p('verlengen', 'hond', true, 1)])).toBe('2026-12-02')
    expect(v([p('verlengen', 'hond', true, 1), p('verlengen', 'hand', true, 2)])).toBe('2026-12-05')
    expect(v([p('verlengen', 'hond', true, 1), p('verlengen', 'hand', true, 2, { hint: true })])).toBe('2026-12-03')
    expect(v([p('verlengen', 'hond', true, 1), p('verlengen', 'hand', false, 2)])).toBe('2026-12-03')
  })
})

describe('het actieve doel', () => {
  it('kiest één doel, en eerst de voorkennis als die zelf in beeld is', () => {
    const fouten = [
      p('samenstelling', 'handdoek', false, 1, { vorm: 'probe', foutcode: 'samenstelling' }),
      p('samenstelling', 'tandarts', false, 1, { vorm: 'probe', foutcode: 'samenstelling' }),
      p('verlengen', 'hond', false, 1, { vorm: 'probe' }),
      p('verlengen', 'paard', false, 1, { vorm: 'probe' }),
    ]
    expect(actiefDoel(spellingprofiel(fouten, TZ))?.id).toBe('verlengen')
    expect(actiefDoel(spellingprofiel(fouten.slice(0, 2), TZ))?.id).toBe('samenstelling')
  })
  it('twee kinderen met dezelfde band kunnen een ander doel hebben', () => {
    const kindA = [p('ei-ij', 'trein', false, 1, { vorm: 'probe' }), p('ei-ij', 'klein', false, 1, { vorm: 'probe' })]
    const kindB = [p('kort-dubbel', 'katten', false, 1, { vorm: 'probe' }), p('kort-dubbel', 'zakken', false, 1, { vorm: 'probe' })]
    expect(actiefDoel(spellingprofiel(kindA, TZ))?.id).toBe('ei-ij')
    expect(actiefDoel(spellingprofiel(kindB, TZ))?.id).toBe('kort-dubbel')
  })
  it('zet geleerde vaardigheden in de herhaalstapel als ze aan de beurt zijn', () => {
    const geleerd = [p('verlengen', 'hond', true, 1), p('verlengen', 'hand', true, 1), p('verlengen', 'bord', true, 2)]
    const profiel = spellingprofiel(geleerd, TZ)
    expect(herhaalstapel(profiel, '2026-12-03', null)).toEqual([])
    expect(herhaalstapel(profiel, '2026-12-10', null).map((v) => v.id)).toEqual(['verlengen'])
  })
})

describe('instapcheck', () => {
  it('één woord per vaardigheid in de band, een tweede woord bij een fout', () => {
    expect(bandVoor('groep 7')).toBe('groep 6-8')
    expect(instapwoorden('groep 4-5', []).map((x) => x.vaardigheid.id)).toEqual(['klank-teken', 'lang-enkel', 'kort-dubbel', 'verlengen', 'aai-ooi-oei'])
    expect(instapwoorden('groep 6-8', [])).toHaveLength(VAARDIGHEDEN.length)
    const gedaan = instapwoorden('groep 6-8', []).map((x) => p(x.vaardigheid.id, x.item.woord, x.vaardigheid.id !== 'verlengen', 1, { vorm: 'probe' }))
    const tweede = instapwoorden('groep 6-8', gedaan)
    expect(tweede).toEqual([expect.objectContaining({ inZin: true, vaardigheid: expect.objectContaining({ id: 'verlengen' }) })])
  })
})

describe('een les', () => {
  const doel = vaardigheidMetId('verlengen')!
  it('eerst oefenwoorden met één contrast, nog geen nieuwe woorden', () => {
    const items = stelLesSamen(spellingprofiel([], TZ), doel, [], '2026-12-01')
    expect(items.filter((i) => i.item.soort === 'oefen')).toHaveLength(4)
    expect(items.filter((i) => i.item.soort === 'contrast')).toHaveLength(1)
    expect(items.some((i) => i.item.soort === 'nieuw' || i.vorm === 'zin')).toBe(false)
  })
  it('na zelfstandig ook nieuwe woorden en een zin, en wat al lukt komt achteraan', () => {
    const geleerd = [p('verlengen', 'hond', true, 1), p('verlengen', 'hand', true, 1), p('verlengen', 'bord', true, 2)]
    const items = stelLesSamen(spellingprofiel(geleerd, TZ), doel, geleerd, '2026-12-03')
    expect(items.filter((i) => i.item.soort === 'nieuw' && i.vorm === 'les')).toHaveLength(2)
    expect(items.filter((i) => i.vorm === 'zin')).toHaveLength(1)
    expect(items[0].item.woord).not.toBe('hond')
  })
  it('neemt eerder geleerde vaardigheden mee als herhaling', () => {
    const ei = [p('ei-ij', 'klein', true, 1), p('ei-ij', 'trein', true, 1), p('ei-ij', 'geit', true, 2)]
    const items = stelLesSamen(spellingprofiel(ei, TZ), doel, ei, '2026-12-20')
    expect(items.filter((i) => i.vorm === 'herhaling').map((i) => i.vaardigheid.id)).toEqual(['ei-ij'])
  })
  it('de reflectie heeft één passende denkstap, steeds op een andere plek', () => {
    const a = denkstapOpties(doel, 0)
    const b = denkstapOpties(doel, 1)
    expect(a.filter((x) => x.past)).toHaveLength(1)
    expect(a.findIndex((x) => x.past)).not.toBe(b.findIndex((x) => x.past))
    expect(a.at(-1)!.tekst).toBe('Ik wist het gewoon')
  })
})

describe('spellingpunten', () => {
  it('voor de instapcheck, een afgemaakte les, zelf goed en een vaardigheid die zelfstandig gaat', () => {
    const probes = instapwoorden('groep 4-5', []).map((x) => p(x.vaardigheid.id, x.item.woord, true, 1, { vorm: 'probe' }))
    expect(spellingpunten(probes, TZ, 'groep 4-5')).toBe(SPELLINGPUNTEN.instap)
    const les = ['hond', 'hand', 'bord', 'paard'].map((w, i) => p('verlengen', w, i !== 3, 2, { lesId: 'l1', hint: i === 2 }))
    // 4 woorden = een les (10), 2 zelf goed (2).
    expect(spellingpunten([...probes, ...les], TZ, 'groep 4-5')).toBe(SPELLINGPUNTEN.instap + 10 + 2)
    const zelfstandig = [...les, p('verlengen', 'woord', true, 3), p('verlengen', 'brood', true, 3)]
    expect(spellingpunten(zelfstandig, TZ, 'groep 4-5')).toBe(10 + 4 + SPELLINGPUNTEN.zelfstandig)
  })
})
