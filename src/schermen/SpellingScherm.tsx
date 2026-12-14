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
  spellingpunten,
  SPELLINGPUNTEN,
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
  | { soort: 'les'; doel: Vaardigheid; opdrachten: Opdracht[]; i: number; voor: Spellingprofiel; start: string; lesId: string; puntenVoor: number }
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
      tekst: [
        `🏅 +${SPELLINGPUNTEN.instap} punten`,
        'Klaar met kijken. Dank je!',
        doel ? `Je eerste leerdoel: ${doel.doel}` : 'Er is nu geen spelling die extra oefening nodig heeft. Knap!',
      ],
    })
  }

  function startLes(doel: Vaardigheid) {
    void db.schrijfMeta('spellingVariant', variant + 1)
    setVariant(variant + 1)
    const items = stelLesSamen(profiel!, doel, pogingen!, vandaag)
    setFase({
      soort: 'les',
      doel,
      opdrachten: items.map((x) => ({ vaardigheid: x.vaardigheid, item: x.item, vorm: x.vorm })),
      i: 0,
      voor: profiel!,
      start: nu(),
      lesId: crypto.randomUUID(),
      puntenVoor: spellingpunten(pogingen!, TZ, band),
    })
  }

  function lesKlaar(f: Extract<Fase, { soort: 'les' }>, alle: Spellingpoging[]) {
    const na = spellingprofiel(alle, TZ)
    const les = alle.filter((p) => p.tijdstip >= f.start)
    const erbij = spellingpunten(alle, TZ, band) - f.puntenVoor
    const tekst = [`Les klaar: ${les.filter((p) => p.goed && !p.hint).length} van de ${les.length} zelf goed.`]
    if (erbij > 0) tekst.unshift(`🏅 +${erbij} punten`)
    const zeker = les.filter((p) => p.zeker === 'zeker')
    if (zeker.length > 0) tekst.push(`Als je zeker was, had je het ${zeker.filter((p) => p.goed).length} van de ${zeker.length} keer goed.`)
    for (const st of na.vaardigheden) {
      const was = f.voor.vaardigheden.find((x) => x.vaardigheid.id === st.vaardigheid.id)!.status
      if (STATUSVOLGORDE.indexOf(st.status) > STATUSVOLGORDE.indexOf(was) && STATUSVOLGORDE.indexOf(st.status) >= STATUSVOLGORDE.indexOf('zelfstandig'))
        tekst.push(`🎉 ${st.vaardigheid.naam}: ${STATUSTEKST[st.status]}!`)
    }
    setFase({ soort: 'klaar', tekst })
  }

  if (fase.soort === 'check' || fase.soort === 'les') {
    const o = fase.opdrachten[fase.i]
    return (
      <section className="kaart spelling sessie-twee">
        <p className="voortgang">
          {fase.soort === 'check' ? 'Kijken wat je al kunt' : fase.doel.naam} · {fase.i + 1} van {fase.opdrachten.length}
        </p>
        <Dictee
          key={`${fase.soort}-${fase.i}`}
          opdracht={o}
          metHulp={fase.soort === 'les'}
          variant={variant + fase.i}
          onKlaar={async (poging) => {
            const p = fase.soort === 'les' ? { ...poging, lesId: fase.lesId } : poging
            await bewaar(p)
            const alle = [...pogingen!, p]
            let opdrachten = fase.opdrachten
            // Na een fout komt later in de les een ander woord met hetzelfde patroon (spec spelling, zelfreflectie).
            if (fase.soort === 'les' && !p.goed) {
              const al = new Set(opdrachten.map((x) => x.item.woord))
              const ander = o.vaardigheid.woorden.find((w) => w.soort === 'oefen' && !al.has(w.woord))
              if (ander) {
                opdrachten = [...opdrachten]
                opdrachten.splice(Math.min(fase.i + 3, opdrachten.length), 0, { vaardigheid: o.vaardigheid, item: ander, vorm: o.vorm === 'zin' ? 'les' : o.vorm })
              }
            }
            const verder = () => {
              if (fase.i + 1 < opdrachten.length) return setFase({ ...fase, opdrachten, i: fase.i + 1 })
              if (fase.soort === 'check') return startCheck(alle)
              lesKlaar(fase, alle)
            }
            if (fase.soort === 'check') verder()
            else return verder
          }}
        />
        <button className="link" onClick={() => setFase({ soort: 'thuis' })}>
          ✓ Klaar voor nu
        </button>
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

/**
 * Eén woord dicteren (spec spelling, oefenlus en zelfreflectie): eerst zelf spellen zonder het woord te zien, dan
 * aangeven hoe zeker je bent en wat je deed, dan feedback, en na een fout het woord nog eens uit je geheugen schrijven.
 */
function Dictee({
  opdracht: o,
  metHulp,
  variant,
  onKlaar,
}: {
  opdracht: Opdracht
  metHulp: boolean
  variant: number
  /** Bewaart de poging; geeft de functie terug om door te gaan (bij de les, na de feedback). */
  onKlaar: (p: Spellingpoging) => Promise<(() => void) | void>
}) {
  const voorlezen = useVoorlezer('nl')
  const [invoer, setInvoer] = useState('')
  const [hulp, setHulp] = useState(0)
  const [stap, setStap] = useState<'schrijf' | 'reflectie' | 'feedback'>('schrijf')
  const [zeker, setZeker] = useState<'zeker' | 'twijfel' | null>(null)
  const [strategie, setStrategie] = useState<{ tekst: string; past: boolean } | null>(null)
  const [uitslag, setUitslag] = useState<{ goed: boolean; geschreven: string; verder: () => void } | null>(null)
  /** Na een fout: eerst kijken, dan het woord verbergen en uit het geheugen schrijven. */
  const [herstel, setHerstel] = useState<{ fase: 'kijk' | 'schrijf'; invoer: string; mis: boolean }>({ fase: 'kijk', invoer: '', mis: false })
  const [toon, setToon] = useState(false)
  const veld = useRef<HTMLInputElement>(null)
  const zin = o.vorm === 'zin'
  const tekstVoorlezen = zin ? o.item.zin : o.inZin ? `${o.item.zin} Schrijf: ${o.item.woord}.` : `${o.item.woord}. ${o.item.zin} ${o.item.woord}.`
  const opties = useMemo(() => denkstapOpties(o.vaardigheid, variant), [o.vaardigheid, variant])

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

  async function bewaar(z: 'zeker' | 'twijfel' | null, s: { tekst: string; past: boolean } | null) {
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
      zeker: z ?? undefined,
      denkstap: s && s.tekst !== 'Ik wist het gewoon' ? s.past : undefined,
      tijdstip: nu(),
    }
    const verder = await onKlaar(p)
    if (verder) {
      setUitslag({ goed, geschreven, verder })
      setStap('feedback')
    }
  }

  function klaar() {
    if (invoer.trim() === '') return
    setToon(false)
    // De instapcheck is geen les: geen reflectie, geen feedback.
    if (!metHulp) void bewaar(null, null)
    else setStap('reflectie')
  }

  const doelTekst = zin ? o.item.zin : o.item.woord

  if (stap === 'reflectie') {
    const kies = (z: typeof zeker, s: typeof strategie) => {
      setZeker(z)
      setStrategie(s)
      if (z && s) void bewaar(z, s)
    }
    return (
      <div className="sessie-antwoord spellingreflectie">
        <p className="gedempt">Jij schreef: <strong>{invoer.trim()}</strong></p>
        <p><strong>Hoe zeker ben je?</strong></p>
        <div className="spellingknoppen">
          {(['zeker', 'twijfel'] as const).map((z) => (
            <button key={z} className={`knop knop-rustig ${zeker === z ? 'gekozen' : ''}`} aria-pressed={zeker === z} onClick={() => kies(z, strategie)}>
              {z === 'zeker' ? '👍 Zeker' : '🤔 Ik twijfel'}
            </button>
          ))}
        </div>
        <p><strong>{spellingReflectievraag(variant)}</strong></p>
        <div className="opties-lijst">
          {opties.map((x) => (
            <button key={x.tekst} className={`knop knop-rustig optie ${strategie?.tekst === x.tekst ? 'gekozen' : ''}`} aria-pressed={strategie?.tekst === x.tekst} onClick={() => kies(zeker, x)}>
              {x.tekst}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (stap === 'feedback' && uitslag) {
    const hersteld = normaliseerSpelling(herstel.invoer) === normaliseerSpelling(doelTekst)
    const kalibratie =
      zeker === 'zeker' && !uitslag.goed
        ? 'Je was er zeker van, maar het zit anders. Goed om te weten!'
        : zeker === 'twijfel' && uitslag.goed
          ? 'Je twijfelde, maar je had het goed.'
          : null
    const strategieTekst =
      strategie && strategie.tekst !== 'Ik wist het gewoon'
        ? strategie.past
          ? `Goede keuze: ${o.vaardigheid.denkstap.toLowerCase()} helpt hier.`
          : `Hier helpt vooral: ${o.vaardigheid.denkstap.toLowerCase()}.`
        : !uitslag.goed
          ? `Hier helpt: ${o.vaardigheid.denkstap.toLowerCase()}.`
          : null
    return (
      <div className="sessie-antwoord">
        {uitslag.goed ? (
          <div className="feedback feedback-goed" role="status">
            <p>
              <strong>Goed!</strong> {hulp > 0 ? 'Met de aanwijzing erbij. Straks probeer je het zonder.' : ''}
            </p>
            {kalibratie && <p>{kalibratie}</p>}
            {strategieTekst && <p>{strategieTekst}</p>}
            {o.item.soort === 'contrast' && <p>Let op: hier werkt het anders. {o.item.hulp}.</p>}
          </div>
        ) : (
          <div className="feedback feedback-bijna" role="status">
            <p>{watGoedGing(o.item.woord, uitslag.geschreven) ?? 'Bijna.'}</p>
            {kalibratie && <p>{kalibratie}</p>}
            {herstel.fase === 'kijk' ? (
              <>
                <p>
                  Het is: <strong className="spellingwoord">{doelTekst}</strong>
                </p>
                <p>💡 {o.item.hulp}</p>
                {strategieTekst && <p>{strategieTekst}</p>}
                <p className="gedempt">Kijk goed. Daarna verdwijnt het en schrijf je het zelf.</p>
                <button className="knop knop-breed" onClick={() => setHerstel({ fase: 'schrijf', invoer: '', mis: false })}>
                  Ik heb het onthouden
                </button>
              </>
            ) : (
              <>
                <p>Schrijf {zin ? 'de hele zin' : 'het woord'} nu uit je geheugen.</p>
                {herstel.mis && <p className="gedempt">Nog niet helemaal. Kijk nog eens, of probeer opnieuw.</p>}
                <input
                  className="invoer"
                  autoFocus
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={herstel.invoer}
                  aria-label="Uit je geheugen schrijven"
                  onChange={(e) => setHerstel({ ...herstel, invoer: e.target.value, mis: false })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !hersteld) setHerstel({ ...herstel, mis: true })
                  }}
                />
                {!hersteld && (
                  <button className="link" onClick={() => setHerstel({ fase: 'kijk', invoer: '', mis: false })}>
                    👀 Nog eens kijken
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {(uitslag.goed || (herstel.fase === 'schrijf' && hersteld)) && (
          <button className="knop knop-breed" onClick={uitslag.verder}>
            {uitslag.goed ? 'Volgende' : '✓ Goed! Volgende'}
          </button>
        )}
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
            if (e.key === 'Enter') klaar()
          }}
        />
        <button className="knop knop-breed" disabled={invoer.trim() === ''} onClick={klaar}>
          Klaar
        </button>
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
