import { describe, expect, it } from 'vitest'
import { BEGINSTAND, dagcadeau, geefSpul, oefenreeks, openCadeau, volgendReeksspul } from './index'

describe('oefenreeks', () => {
  it('telt oefendagen op rij, met hoogstens één dag ertussen', () => {
    expect(oefenreeks([], '2026-12-10')).toBe(0)
    expect(oefenreeks(['2026-12-08', '2026-12-09', '2026-12-10'], '2026-12-10')).toBe(3)
    // Eén dag overgeslagen: de reeks loopt door.
    expect(oefenreeks(['2026-12-06', '2026-12-08', '2026-12-10'], '2026-12-10')).toBe(3)
    // Twee dagen overgeslagen: een nieuwe reeks.
    expect(oefenreeks(['2026-12-05', '2026-12-06', '2026-12-09', '2026-12-10'], '2026-12-10')).toBe(2)
  })
  it('loopt nog als hij vandaag of gisteren nog niet geoefend heeft, maar niet langer', () => {
    expect(oefenreeks(['2026-12-08', '2026-12-09'], '2026-12-10')).toBe(2)
    expect(oefenreeks(['2026-12-07', '2026-12-08'], '2026-12-10')).toBe(2)
    expect(oefenreeks(['2026-12-06', '2026-12-07'], '2026-12-10')).toBe(0)
  })
})

describe('dagcadeau', () => {
  const open = (...dagen: string[]) => Object.fromEntries(dagen.map((d) => [d, 10]))
  it('ligt elke dag klaar en zegt wat erin zit', () => {
    expect(dagcadeau({}, '2026-12-10')).toEqual({ dag: 1, punten: 10, open: false, morgen: 15, spulOver: 6 })
    expect(dagcadeau(open('2026-12-08', '2026-12-09'), '2026-12-10')).toEqual({ dag: 3, punten: 20, open: false, morgen: 25, spulOver: 4 })
  })
  it('gaat één keer per dag open', () => {
    const geopend = openCadeau(open('2026-12-08', '2026-12-09'), '2026-12-10')
    expect(geopend['2026-12-10']).toBe(20)
    expect(dagcadeau(geopend, '2026-12-10')).toMatchObject({ open: true, punten: 20 })
    expect(openCadeau(geopend, '2026-12-10')).toBe(geopend)
  })
  it('groeit tot 50 punten, en begint opnieuw na twee dagen niet geopend', () => {
    const veel = open(...Array.from({ length: 12 }, (_, i) => `2026-11-${19 + i}`))
    expect(dagcadeau(veel, '2026-12-01').punten).toBe(50)
    expect(dagcadeau(veel, '2026-12-03').dag).toBe(1)
  })
})

describe('reeksspul', () => {
  const dagen = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`2026-12-0${i + 1}`, 10]))
  it('zit elke 7e dag in het cadeau, en is vooraf te zien', () => {
    expect(dagcadeau(dagen(6), '2026-12-07')).toMatchObject({ dag: 7, spulOver: 0, open: false })
    expect(dagcadeau(openCadeau(dagen(6), '2026-12-07'), '2026-12-07')).toMatchObject({ open: true, spulOver: 7 })
    expect(dagcadeau(dagen(5), '2026-12-06').spulOver).toBe(1)
  })
  it('komt in een vaste volgorde, zonder iets dubbel', () => {
    let stand = BEGINSTAND
    const gekregen: string[] = []
    for (let i = 0; i < 12; i++) {
      const spul = volgendReeksspul(stand)
      if (!spul) break
      gekregen.push(spul.id)
      stand = geefSpul(stand, spul.id)
    }
    expect(gekregen[0]).toBe('hoofd-vlammenpet')
    expect(gekregen).toHaveLength(10)
    expect(new Set(gekregen).size).toBe(10)
    expect(volgendReeksspul(stand)).toBeNull()
  })
})
