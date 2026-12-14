import { useEffect, useMemo, useRef, useState } from 'react'
import type { Leerling } from '../bronnen/leerling'
import {
  actiefDoel,
  bandVoor,
  codeerFout,
  denkstapOpties,
  instapwoorden,
  kalenderdag,
  normaliseerSpelling,
  spellingprofiel,
  spellingReflectievraag,
  STANDAARD_INSTELLINGEN,
  STATUSVOLGORDE,
  stelLesSamen,
  vaardigheidMetId,
  type Spellingpoging,
  type Spellingprofiel,
  type Spellingstatus,
  type Vaardigheid,
  type Woorditem,
} from '../leerlogica'
import type { Database } from '../opslag/database'
import { useVoorlezer } from '../weergave/voorlezen'

const TZ = STANDAARD_INSTELLINGEN.tijdzone
const nu = () => new Date().toISOString()

/** Eén woord of zin om te dicteren. */
interface Opdracht {
  vaardigheid: Vaardigheid
  item: Woorditem
  vorm: Spellingpoging['vorm']
  /** Bij de instapcheck: het woord staat in een zin (tweede, andere vorm). */
  inZin?: boolean
}

type Fase =
  | { soort: 'thuis' }
  | { soort: 'check'; opdrachten: Opdracht[]; i: number }
  | { soort: 'les'; doel: Vaardigheid; opdrachten: Opdracht[]; i: number; voor: Spellingprofiel; start: string }
  | { soort: 'reflectie'; doel: Vaardigheid; voor: Spellingprofiel; lesIds: string[] }
  | { soort: 'klaar'; tekst: string[] }
  | { soort: 'school' }

/** Woorden uit een zin, zonder leestekens. */
const woordenUit = (zin: string) => normaliseerSpelling(zin).replace(/[.,!?;:"]/g, '').split(' ').filter(Boolean)

/** Kijkt een antwoord na: bij een zin telt het doelwoord op zijn plek in de zin. */
function nakijken(o: Opdracht, antwoord: string): { goed: boolean; foutcode: string | null; geschreven: string } {
  if (o.vorm !== 'zin') {
    const foutcode = codeerFout(o.item.woord, antwoord, o.vaardigheid.id)
    return { goed: foutcode === null, foutcode, geschreven: antwoord }
  }
  const doelwoorden = woordenUit(o.item.zin)
  const plek = doelwoorden.indexOf(normaliseerSpelling(o.item.woord))
  const geschreven = woordenUit(antwoord)
  if (geschreven.includes(normaliseerSpelling(o.item.woord))) return { goed: true, foutcode: null, geschreven: o.item.woord }
  const kandidaat = geschreven[plek] ?? geschreven.find((w) => w[0] === o.item.woord[0]) ?? ''
  return { goed: false, foutcode: codeerFout(o.item.woord, kandidaat, o.vaardigheid.id), geschreven: kandidaat }
}

/** Wat al goed ging, als het antwoord bijna klopte: het begin of het eind. */
function watGoedGing(doel: string, antwoord: string): string | null {
  const d = normaliseerSpelling(doel)
  const a = normaliseerSpelling(antwoord)
  let begin = 0
  while (begin < Math.min(d.length, a.length) && d[begin] === a[begin]) begin++
  let eind = 0
  while (eind < Math.min(d.length, a.length) - begin && d.at(-1 - eind) === a.at(-1 - eind)) eind++
  if (begin >= 2 && eind >= 2) return 'Het begin en het eind had je al goed.'
  if (begin >= 2) return 'Het begin had je al goed.'
  if (eind >= 2) return 'Het eind had je al goed.'
  return null
}

const STATUSTEKST: Partial<Record<Spellingstatus, string>> = {
  'wordt geoefend': 'aan het oefenen',
  zelfstandig: 'lukt zelf',
  'transfer gezien': 'lukt ook bij nieuwe woorden',
  onderhoud: 'zit erin',
}

export function SpellingScherm({ db, leerling, onTerug }: { db: Database; leerling: Leerling; onTerug: () => void }) {
  const [pogingen, setPogingen] = useState<Spellingpoging[] | null>(null)
  const [fase, setFase] = useState<Fase>({ soort: 'thuis' })
  const [variant, setVariant] = useState(0)

  useEffect(() => {
    void (async () => {
      setVariant(await db.leesMeta('spellingVariant', 0))
      setPogingen(await db.spellingpogingen.toArray())
    })()
  }, [db])

  const profiel = useMemo(() => (pogingen ? spellingprofiel(pogingen, TZ) : null), [pogingen])
  if (!pogingen || !profiel) return null

  const band = bandVoor(leerling.leerjaar)
  const vandaag = kalenderdag(nu(), TZ)

  async function bewaar(p: Spellingpoging) {
    await db.spellingpogingen.put(p)
    setPogingen((oud) => [...(oud ?? []).filter((x) => x.id !== p.id), p])
  }

  function startCheck(alle: Spellingpoging[]) {
    const lijst = instapwoorden(band, alle).map((x) => ({ vaardigheid: x.vaardigheid, item: x.item, vorm: 'probe' as const, inZin: x.inZin }))
    if (lijst.length > 0) setFase({ soort: 'check', opdrachten: lijst, i: 0 })
    else naCheck(alle)
  }

  function naCheck(alle: Spellingpoging[]) {
    const doel = actiefDoel(spellingprofiel(alle, TZ))
    setFase({
      soort: 'klaar',
      tekst: doel
        ? ['Klaar met kijken. Dank je!', `Je eerste leerdoel: ${doel.doel}`]
        : ['Klaar met kijken. Dank je!', 'Er is nu geen spelling die extra oefening nodig heeft. Knap!'],
    })
  }

  function startLes(doel: Vaardigheid) {
    const items = stelLesSamen(profiel!, doel, pogingen!, vandaag)
    setFase({ soort: 'les', doel, opdrachten: items.map((x) => ({ vaardigheid: x.vaardigheid, item: x.item, vorm: x.vorm })), i: 0, voor: profiel!, start: nu() })
  }

  if (fase.soort === 'check' || fase.soort === 'les') {
    const o = fase.opdrachten[fase.i]
    const volgende = (alle: Spellingpoging[]) => {
      if (fase.i + 1 < fase.opdrachten.length) return setFase({ ...fase, i: fase.i + 1 })
      if (fase.soort === 'check') return startCheck(alle)
      const lesIds = alle.filter((p) => p.tijdstip >= fase.start).map((p) => p.id)
      setFase({ soort: 'reflectie', doel: fase.doel, voor: fase.voor, lesIds })
    }
    return (
      <section className="kaart spelling sessie-twee">
        <p className="voortgang">
          {fase.soort === 'check' ? 'Kijken wat je al kunt' : fase.doel.naam} · {fase.i + 1} van {fase.opdrachten.length}
        </p>
        <Dictee
          key={`${fase.soort}-${fase.i}`}
          opdracht={o}
          metHulp={fase.soort === 'les'}
          onKlaar={async (p) => {
            await bewaar(p)
            if (fase.soort === 'check') volgende([...pogingen!, p])
            return () => volgende([...pogingen!, p])
          }}
        />
        <button className="link" onClick={() => setFase({ soort: 'thuis' })}>
          ✓ Klaar voor nu
        </button>
      </section>
    )
  }

  if (fase.soort === 'reflectie') {
    const opties = denkstapOpties(fase.doel, variant)
    const kies = async (past: boolean | null) => {
      const laatste = pogingen.filter((p) => fase.lesIds.includes(p.id) && p.vaardigheid === fase.doel.id).at(-1)
      if (laatste && past !== null) await bewaar({ ...laatste, denkstap: past })
      await db.schrijfMeta('spellingVariant', variant + 1)
      setVariant(variant + 1)
      const na = spellingprofiel(pogingen, TZ)
      const les = pogingen.filter((p) => fase.lesIds.includes(p.id))
      const tekst = [`Les klaar: ${les.filter((p) => p.goed && !p.hint).length} van de ${les.length} zelf goed.`]
      for (const s of na.vaardigheden) {
        const was = fase.voor.vaardigheden.find((x) => x.vaardigheid.id === s.vaardigheid.id)!.status
        if (STATUSVOLGORDE.indexOf(s.status) > STATUSVOLGORDE.indexOf(was) && STATUSVOLGORDE.indexOf(s.status) >= STATUSVOLGORDE.indexOf('zelfstandig'))
          tekst.push(`🎉 ${s.vaardigheid.naam}: ${STATUSTEKST[s.status]}!`)
      }
      if (past === true) tekst.push(`Goed gezien: "${fase.doel.denkstap.toLowerCase()}" is precies de denkstap die hier helpt.`)
      if (past === false) tekst.push(`Bij deze woorden helpt vooral: ${fase.doel.denkstap.toLowerCase()}.`)
      setFase({ soort: 'klaar', tekst })
    }
    return (
      <section className="kaart spelling">
        <p className="voortgang">Les klaar · nog één vraag</p>
        <h2>{spellingReflectievraag(variant)}</h2>
        <div className="opties-lijst">
          {opties.map((x) => (
            <button key={x.tekst} className="knop knop-rustig optie" onClick={() => void kies(x.tekst === 'Ik wist het gewoon' ? null : x.past)}>
              {x.tekst}
            </button>
          ))}
        </div>
      </section>
    )
  }

  if (fase.soort === 'klaar') {
    return (
      <section className="kaart spelling">
        <div className="feedback feedback-goed" role="status">
          {fase.tekst.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
        <button className="knop knop-breed" onClick={() => setFase({ soort: 'thuis' })}>
          Verder
        </button>
      </section>
    )
  }

  if (fase.soort === 'school') return <Schoolfouten onBewaar={bewaar} onTerug={() => setFase({ soort: 'thuis' })} />

  // Thuis: wat hij nu leert, wat al lukt, en de instapcheck als die nog niet klaar is.
  const nogTeChecken = instapwoorden(band, pogingen).length
  const probes = pogingen.filter((p) => p.vorm === 'probe').length
  const doel = actiefDoel(profiel)
  const lukt = profiel.vaardigheden.filter((s) => STATUSVOLGORDE.indexOf(s.status) >= STATUSVOLGORDE.indexOf('zelfstandig'))
  return (
    <section className="kaart spelling">
      <h2>✏️ Spelling</h2>
      {nogTeChecken > 0 ? (
        <>
          <p>
            {probes === 0
              ? 'Eerst kijken welke spelling al goed gaat. De app leest een woord voor en jij schrijft het op. Het is geen toets: zo weet de app waar je mee begint.'
              : 'Nog een paar woorden om te kijken wat je al kunt.'}
          </p>
          <button className="knop knop-breed" onClick={() => startCheck(pogingen)}>
            {probes === 0 ? `Start (${nogTeChecken} woorden)` : 'Verder'}
          </button>
        </>
      ) : doel ? (
        <>
          <p className="spellingdoel">
            <strong>Je leert nu:</strong> {doel.doel}
          </p>
          <button className="knop knop-breed" onClick={() => startLes(doel)}>
            Start de les
          </button>
        </>
      ) : (
        <p>Er is nu geen spelling die extra oefening nodig heeft. Knap! Voeg fouten uit schoolwerk toe als je iets ziet terugkomen.</p>
      )}
      {lukt.length > 0 && (
        <>
          <h3>Dit lukt al zelf</h3>
          <ul className="spellinglukt">
            {lukt.map((s) => (
              <li key={s.vaardigheid.id}>
                ✓ {s.vaardigheid.naam} <span className="gedempt">· {STATUSTEKST[s.status]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <Ouderoverzicht profiel={profiel} />
      <button className="link" onClick={() => setFase({ soort: 'school' })}>
        ➕ Fouten uit schoolwerk toevoegen
      </button>
      <button className="link" onClick={onTerug}>
        ← Terug
      </button>
    </section>
  )
}

/** Eén woord dicteren, laten spellen, nakijken en bij een fout het hele woord opnieuw laten schrijven. */
function Dictee({
  opdracht: o,
  metHulp,
  onKlaar,
}: {
  opdracht: Opdracht
  metHulp: boolean
  /** Bewaart de poging; geeft de functie terug om door te gaan (bij de les, na de feedback). */
  onKlaar: (p: Spellingpoging) => Promise<(() => void) | void>
}) {
  const voorlezen = useVoorlezer('nl')
  const [invoer, setInvoer] = useState('')
  const [hulp, setHulp] = useState(0)
  const [twijfel, setTwijfel] = useState(false)
  const [uitslag, setUitslag] = useState<{ goed: boolean; geschreven: string; verder: () => void } | null>(null)
  const [herstel, setHerstel] = useState('')
  const [toon, setToon] = useState(false)
  const veld = useRef<HTMLInputElement>(null)
  const zin = o.vorm === 'zin'
  const tekstVoorlezen = zin ? o.item.zin : o.inZin ? `${o.item.zin} Schrijf: ${o.item.woord}.` : `${o.item.woord}. ${o.item.zin} ${o.item.woord}.`

  useEffect(() => {
    veld.current?.focus()
    if (voorlezen) voorlezen(tekstVoorlezen)
    else {
      // Zonder stem: even laten zien, dan verdwijnt het (kijken, onthouden, schrijven).
      setToon(true)
      const t = window.setTimeout(() => setToon(false), 3000)
      return () => window.clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function klaar() {
    if (invoer.trim() === '') return
    const { goed, foutcode, geschreven } = nakijken(o, invoer)
    const p: Spellingpoging = {
      id: crypto.randomUUID(),
      vaardigheid: o.vaardigheid.id,
      woord: o.item.woord,
      itemsoort: o.item.soort,
      vorm: o.vorm,
      antwoord: invoer.trim(),
      goed,
      foutcode,
      hint: hulp > 0,
      zeker: metHulp ? (twijfel ? 'twijfel' : 'zeker') : undefined,
      tijdstip: nu(),
    }
    const verder = await onKlaar(p)
    if (verder) setUitslag({ goed, geschreven, verder })
  }

  const doelTekst = zin ? o.item.zin : o.item.woord
  if (uitslag) {
    const hersteld = normaliseerSpelling(herstel) === normaliseerSpelling(doelTekst)
    return (
      <div className="sessie-antwoord">
        {uitslag.goed ? (
          <div className="feedback feedback-goed" role="status">
            <p>
              <strong>Goed!</strong> {hulp > 0 ? 'Met de aanwijzing erbij. Straks probeer je het zonder.' : twijfel ? 'Je twijfelde, maar je had het goed.' : ''}
            </p>
            {o.item.soort === 'contrast' && <p>Let op: hier werkt het anders. {o.item.hulp}.</p>}
          </div>
        ) : (
          <div className="feedback feedback-bijna" role="status">
            <p>
              {watGoedGing(o.item.woord, uitslag.geschreven) ?? 'Bijna.'} Het is: <strong>{doelTekst}</strong>
            </p>
            <p>💡 {o.item.hulp}</p>
            <p className="gedempt">Schrijf {zin ? 'de hele zin' : 'het hele woord'} nog een keer goed.</p>
            <input
              className="invoer"
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={herstel}
              aria-label="Nog een keer goed schrijven"
              onChange={(e) => setHerstel(e.target.value)}
            />
          </div>
        )}
        <button className="knop knop-breed" disabled={!uitslag.goed && !hersteld} onClick={uitslag.verder}>
          Volgende
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="sessie-vraag">
        <p className="vraag spellingopdracht">{zin ? 'Schrijf de hele zin.' : o.inZin ? 'Schrijf het woord uit de zin.' : 'Schrijf het woord.'}</p>
        {toon && <p className="vraag">{zin ? o.item.zin : o.item.woord}</p>}
        <div className="spellingknoppen">
          {voorlezen ? (
            <button className="knop knop-rustig" onClick={() => voorlezen(tekstVoorlezen)}>
              🔊 Nog eens
            </button>
          ) : (
            <button className="knop knop-rustig" onClick={() => setToon(true)}>
              👀 Nog eens kijken
            </button>
          )}
          {metHulp && (
            <button className="knop knop-rustig" disabled={hulp >= 2} onClick={() => setHulp(hulp + 1)}>
              💡 Aanwijzing
            </button>
          )}
        </div>
        {hulp >= 1 && <p className="voornemen">💡 {o.vaardigheid.hulpvraag}</p>}
        {hulp >= 2 && <p className="voornemen">👉 {o.item.hulp}</p>}
      </div>
      <div className="sessie-antwoord">
        <input
          ref={veld}
          className="invoer"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={invoer}
          aria-label={zin ? 'De zin' : 'Het woord'}
          onChange={(e) => setInvoer(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void klaar()
          }}
        />
        <div className="spellingknoppen">
          {metHulp && (
            <button className={`knop knop-rustig twijfelknop ${twijfel ? 'gekozen' : ''}`} aria-pressed={twijfel} onClick={() => setTwijfel(!twijfel)}>
              🤔 Ik twijfel
            </button>
          )}
          <button className="knop" disabled={invoer.trim() === ''} onClick={() => void klaar()}>
            Klaar
          </button>
        </div>
      </div>
    </>
  )
}

/** Fouten uit schoolwerk: zo schreef hij het, zo moet het. De app zoekt de foutsoort, of laat het onzeker. */
function Schoolfouten({ onBewaar, onTerug }: { onBewaar: (p: Spellingpoging) => Promise<void>; onTerug: () => void }) {
  const [fout, setFout] = useState('')
  const [goed, setGoed] = useState('')
  const [lijst, setLijst] = useState<{ fout: string; goed: string; code: string | null }[]>([])
  async function voegToe() {
    if (!fout.trim() || !goed.trim()) return
    const code = codeerFout(goed, fout)
    if (code === null) return
    await onBewaar({
      id: crypto.randomUUID(),
      vaardigheid: code,
      woord: normaliseerSpelling(goed),
      itemsoort: 'school',
      vorm: 'school',
      antwoord: fout.trim(),
      goed: false,
      foutcode: code,
      hint: false,
      tijdstip: nu(),
    })
    setLijst([...lijst, { fout, goed, code }])
    setFout('')
    setGoed('')
  }
  return (
    <section className="kaart spelling">
      <h2>Fouten uit schoolwerk</h2>
      <p className="gedempt">
        Neem woorden over uit een recent dictee of schrift. De app zoekt welk soort fout het is. Eén fout is nog geen patroon: pas als dezelfde soort vaker terugkomt, wordt het een leerdoel.
      </p>
      <label>
        Zo stond het er
        <input className="invoer" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={fout} onChange={(e) => setFout(e.target.value)} />
      </label>
      <label>
        Zo moet het
        <input className="invoer" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={goed} onChange={(e) => setGoed(e.target.value)} />
      </label>
      <button className="knop knop-breed" disabled={!fout.trim() || !goed.trim()} onClick={() => void voegToe()}>
        Toevoegen
      </button>
      {lijst.length > 0 && (
        <ul className="spellinglukt">
          {lijst.map((x, i) => (
            <li key={i}>
              {x.fout} → {x.goed}: <span className="gedempt">{x.code === 'onzeker' ? 'soort fout nog onzeker' : vaardigheidMetId(x.code!)?.naam}</span>
            </li>
          ))}
        </ul>
      )}
      <button className="link" onClick={onTerug}>
        ← Terug
      </button>
    </section>
  )
}

const OUDERSTATUS: Record<Spellingstatus, string> = {
  'niet in beeld': 'geen fouten gezien',
  onzeker: 'één fout, nog onzeker',
  'in beeld': 'in beeld',
  'wordt geoefend': 'wordt geoefend',
  zelfstandig: 'zelfstandig op geoefende woorden',
  'transfer gezien': 'transfer gezien',
  onderhoud: 'onderhoud',
}

/** Voor ouders: per vaardigheid de status met het bewijs dat erbij hoort (spec spelling, voortgang). */
function Ouderoverzicht({ profiel }: { profiel: Spellingprofiel }) {
  const relevant = profiel.vaardigheden.filter((s) => s.status !== 'niet in beeld')
  if (relevant.length === 0) return null
  return (
    <details className="ouderoverzicht">
      <summary>Voor ouders: wat de app ziet</summary>
      <ul>
        {relevant.map((s) => (
          <li key={s.vaardigheid.id}>
            <strong>{s.vaardigheid.naam}</strong>: {OUDERSTATUS[s.status]}
            <br />
            <span className="gedempt">
              later goed {s.bewijs.laterGoed} · denkstap benoemd {s.bewijs.denkstap} · nieuwe woorden {s.bewijs.nieuweWoorden} · zinnen {s.bewijs.zinnen}
              {s.fouten.length > 0 && ` · fouten in: ${s.fouten.join(', ')}`}
            </span>
            {s.bewijs.voorbeelden.length > 0 && (
              <span className="gedempt">
                <br />
                Laatst: {s.bewijs.voorbeelden.map((p) => `${p.antwoord || '–'}${p.goed ? ' ✓' : ` (${p.woord})`}`).join(', ')}
              </span>
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}
