import { useEffect, useState } from 'react'
import {
  claim,
  claimbaar,
  claimVerrassing,
  doelOpties,
  keerOefenenNodig,
  kiesDoel,
  kiesPoppetje,
  komendeStappen,
  POPPETJES,
  poppetjeMetId,
  rangVan,
  SLOTEN,
  spaardoel,
  SPULLEN,
  spulMetId,
  STANDAARD_INSTELLINGEN,
  trekAan,
  type Bemanningsstand,
  type Routestap,
  type Slot,
} from '../leerlogica'
import { echteDb } from '../opslag/database'
import { schrijfBemanning, telOefendagen, werkVerrassingenBij } from '../opslag/bemanning'
import { leesPunten } from '../opslag/punten'
import { PoppetjeTekening } from '../weergave/Poppetje'

const nu = () => new Date().toISOString()

const DOELVRAGEN = ['Waar spaar je voor?', 'Wat wil je als volgende verdienen?', 'Waar ga je voor?', 'Wat wil je hierna hebben?']

/** Plaatje van een routestap: een nieuw poppetje, of het spul op het gekozen poppetje. */
function StapPlaatje({ stap, stand, grootte }: { stap: Routestap; stand: Bemanningsstand; grootte: number }) {
  const b = stap.beloning
  if (b.soort === 'poppetje') return <PoppetjeTekening poppetjeId={b.id} grootte={grootte} label="" />
  const id = b.soort === 'spul' ? b.id : (b.ids.find((i) => !stand.bezit.includes(i)) ?? b.ids[0])
  return <SpulOpPoppetje stand={stand} spulId={id} grootte={grootte} label="" />
}

/** Het gekozen poppetje met punten, en de balk naar het spaardoel (spec bemanning, beslissingen 6 en 7). */
export function BemanningKaart({ punten, onOpen }: { punten: number; onOpen: () => void }) {
  const [stand, setStand] = useState<Bemanningsstand | null>(null)
  const [oefendagen, setOefendagen] = useState(0)
  const [kiezen, setKiezen] = useState(false)
  const [vraag] = useState(() => DOELVRAGEN[new Date().getDate() % DOELVRAGEN.length])
  useEffect(() => {
    void werkVerrassingenBij(echteDb, STANDAARD_INSTELLINGEN, nu()).then(setStand)
    void telOefendagen(echteDb, STANDAARD_INSTELLINGEN.tijdzone).then(setOefendagen)
  }, [punten])
  if (!stand) return null
  const rang = rangVan(punten)
  const klaar = claimbaar(punten, stand).length + stand.verrassingen.filter((v) => !v.geclaimd).length
  const verrassing = stand.verrassingen.some((v) => !v.geclaimd)
  const doel = spaardoel(punten, stand)
  const keer = doel ? keerOefenenNodig(doel.nog, punten, oefendagen) : null

  async function kies(stapId: string) {
    const volgende = kiesDoel(stand!, punten, stapId)
    setStand(volgende)
    setKiezen(false)
    await schrijfBemanning(echteDb, volgende)
  }

  return (
    <section className="bemanningkaart">
      <button className="bemanningkaart-kop" onClick={onOpen} aria-label={`Je bemanning: ${punten} punten, rang ${rang.naam}${klaar ? `, ${klaar} te claimen` : ''}`}>
        <PoppetjeTekening poppetjeId={stand.gekozen} aan={stand.aan[stand.gekozen]} grootte={56} label="" />
        <span className="bemanningkaart-tekst">
          <strong>
            🚀 {punten.toLocaleString('nl-NL')} punten · {rang.naam}
          </strong>
          {klaar > 0 ? (
            <span className={`claimchip ${verrassing ? 'claimchip-verrassing' : ''}`}>{verrassing ? '🎁 Verrassing! Claim' : `🎁 ${klaar} te claimen`}</span>
          ) : (
            <span className="gedempt">👕 Aankleden en je sterrenroute</span>
          )}
        </span>
      </button>

      {doel && (
        <button className="spaardoel" aria-expanded={kiezen} onClick={() => setKiezen(!kiezen)}>
          <StapPlaatje stap={doel.stap} stand={stand} grootte={44} />
          <span className="spaardoel-tekst">
            <span>
              🎯 {doel.zelfGekozen ? 'Je spaart voor' : 'Volgende'}: <strong>{doelNaam(doel.stap)}</strong>
            </span>
            <span className="spaarbalk" role="progressbar" aria-valuemin={doel.start} aria-valuemax={doel.stap.vanaf} aria-valuenow={Math.min(punten, doel.stap.vanaf)} aria-label="Hoe ver je bent">
              <span className="spaarbalk-vulling" style={{ width: `${Math.round(doel.voortgang * 100)}%` }} />
              {doel.tussen.map((t) => (
                <span key={t} className={`spaarbalk-stip ${t <= doel.voortgang ? 'bereikt' : ''}`} style={{ left: `${t * 100}%` }} aria-hidden="true" />
              ))}
            </span>
            <span className="gedempt">
              {doel.nog === 0
                ? 'Gehaald! Claim het bij je bemanning.'
                : `Nog ${doel.nog.toLocaleString('nl-NL')} punten${keer ? ` · ongeveer ${keer === 1 ? 'één keer' : `${keer} keer`} oefenen` : ''}`}
              {' · '}
              <span className="spaardoel-wissel">{doel.zelfGekozen ? 'ander doel' : 'kies je doel'}</span>
            </span>
          </span>
        </button>
      )}

      {doel && kiezen && (
        <div className="doelkeuze">
          <p>
            <strong>{vraag}</strong>
          </p>
          <div className="doelopties">
            {doelOpties(punten, stand).map((stap) => (
              <button key={stap.id} className={`doeloptie ${doel.stap.id === stap.id ? 'gekozen' : ''}`} aria-pressed={doel.stap.id === stap.id} onClick={() => void kies(stap.id)}>
                <StapPlaatje stap={stap} stand={stand} grootte={52} />
                <span>{doelNaam(stap)}</span>
                <span className="gedempt">nog {(stap.vanaf - punten).toLocaleString('nl-NL')}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

/** Naam als doel: bij een keuze gewoon "Rugzak of Sterbadge". */
function doelNaam(stap: Routestap): string {
  const b = stap.beloning
  return b.soort === 'keuze' ? `${spulMetId(b.ids[0])?.naam} of ${spulMetId(b.ids[1])?.naam}` : beloningNaam(stap)
}

function beloningNaam(stap: Routestap): string {
  const b = stap.beloning
  if (b.soort === 'poppetje') return `Nieuw poppetje: ${poppetjeMetId(b.id)?.naam}`
  if (b.soort === 'spul') return spulMetId(b.id)?.naam ?? ''
  return `Kies: ${spulMetId(b.ids[0])?.naam} of ${spulMetId(b.ids[1])?.naam}`
}

/** Een spul getoond op het gekozen poppetje, zodat hij ziet hoe het staat. */
function SpulOpPoppetje({ stand, spulId, grootte = 56, label }: { stand: Bemanningsstand; spulId: string; grootte?: number; label?: string }) {
  const spul = spulMetId(spulId)!
  return <PoppetjeTekening poppetjeId={stand.gekozen} aan={{ ...stand.aan[stand.gekozen], [spul.slot]: spulId }} grootte={grootte} label={label ?? spul.naam} />
}

export function Bemanning({ onTerug }: { onTerug: () => void }) {
  const [stand, setStand] = useState<Bemanningsstand | null>(null)
  const [punten, setPunten] = useState<number | null>(null)
  const [nieuw, setNieuw] = useState<string | null>(null)
  const [vak, setVak] = useState<Slot>('pak')

  useEffect(() => {
    void (async () => {
      const p = (await leesPunten(echteDb, STANDAARD_INSTELLINGEN)).totaal
      setPunten(p)
      setStand(await werkVerrassingenBij(echteDb, STANDAARD_INSTELLINGEN, nu()))
    })()
  }, [])

  if (!stand || punten === null) return null

  async function bewaar(volgende: Bemanningsstand, melding?: string) {
    if (volgende === stand) return
    setStand(volgende)
    if (melding) setNieuw(melding)
    await schrijfBemanning(echteDb, volgende)
  }

  const teClaimen = claimbaar(punten, stand)
  const verrassingen = stand.verrassingen.filter((v) => !v.geclaimd)
  const poppetje = poppetjeMetId(stand.gekozen)!
  const aan = stand.aan[stand.gekozen] ?? {}
  const inVak = SPULLEN.filter((s) => s.slot === vak && stand.bezit.includes(s.id))

  return (
    <section className="kaart bemanning">
      <h2>Je bemanning</h2>
      <div className="bemanning-held">
        <PoppetjeTekening poppetjeId={stand.gekozen} aan={aan} grootte={150} />
        <p>
          <strong>{poppetje.naam}</strong>
          <br />
          <span className="gedempt">
            🚀 {punten.toLocaleString('nl-NL')} punten · {rangVan(punten).naam}
          </span>
        </p>
      </div>

      {nieuw && (
        <p className="feedback feedback-goed claimmelding" role="status">
          ✨ {nieuw}
        </p>
      )}

      {(verrassingen.length > 0 || teClaimen.length > 0) && (
        <>
          <h3>🎁 Klaar om te claimen</h3>
          <ul className="claimlijst">
            {verrassingen.map((v) => (
              <li key={v.id} className="claimstap claimstap-verrassing">
                <SpulOpPoppetje stand={stand} spulId={v.spulId} />
                <div>
                  <strong>Verrassing: {spulMetId(v.spulId)?.naam}</strong>
                  <p className="gedempt">{v.reden}</p>
                  <button className="knop" onClick={() => void bewaar(claimVerrassing(stand, v.id), `${spulMetId(v.spulId)?.naam} is van jou!`)}>
                    Claim!
                  </button>
                </div>
              </li>
            ))}
            {teClaimen.map((stap) => {
              const b = stap.beloning
              return (
                <li key={stap.id} className="claimstap">
                  {b.soort === 'poppetje' ? (
                    <PoppetjeTekening poppetjeId={b.id} grootte={56} />
                  ) : b.soort === 'spul' ? (
                    <SpulOpPoppetje stand={stand} spulId={b.id} />
                  ) : null}
                  <div>
                    <strong>{beloningNaam(stap)}</strong>
                    <p className="gedempt">bij {stap.vanaf.toLocaleString('nl-NL')} punten</p>
                    {b.soort === 'keuze' ? (
                      <div className="keuze-uit-twee">
                        {b.ids.map((id) => (
                          <button
                            key={id}
                            className="knop knop-rustig keuzeknop"
                            disabled={stand.bezit.includes(id)}
                            onClick={() => void bewaar(claim(stand, punten, stap.id, id), `${spulMetId(id)?.naam} is van jou!`)}
                          >
                            <SpulOpPoppetje stand={stand} spulId={id} grootte={48} />
                            {spulMetId(id)?.naam}
                            {stand.bezit.includes(id) && ' (heb je al)'}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <button
                        className="knop"
                        onClick={() =>
                          void bewaar(claim(stand, punten, stap.id), b.soort === 'poppetje' ? `${poppetjeMetId(b.id)?.naam} hoort nu bij je bemanning!` : `${spulMetId(b.id)?.naam} is van jou!`)
                        }
                      >
                        Claim!
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <h3>👕 Aankleden</h3>
      {stand.poppetjes.length > 1 && (
        <div className="poppetjeskeuze" role="group" aria-label="Kies een poppetje">
          {POPPETJES.filter((p) => stand.poppetjes.includes(p.id)).map((p) => (
            <button key={p.id} className={`poppetjeknop ${p.id === stand.gekozen ? 'gekozen' : ''}`} aria-pressed={p.id === stand.gekozen} onClick={() => void bewaar(kiesPoppetje(stand, p.id))}>
              <PoppetjeTekening poppetjeId={p.id} aan={stand.aan[p.id]} grootte={48} label="" />
              {p.naam}
            </button>
          ))}
        </div>
      )}
      <div className="vakken" role="tablist" aria-label="Kies wat je wilt aanpassen">
        {SLOTEN.map((s) => (
          <button key={s.slot} role="tab" aria-selected={vak === s.slot} className={`vakknop ${vak === s.slot ? 'gekozen' : ''}`} onClick={() => setVak(s.slot)}>
            {s.naam}
          </button>
        ))}
      </div>
      {inVak.length === 0 ? (
        <p className="gedempt">Nog niets in dit vak. Kijk hieronder wat er op je sterrenroute komt.</p>
      ) : (
        <div className="kast">
          <button className={`kastknop ${!aan[vak] ? 'gekozen' : ''}`} aria-pressed={!aan[vak]} onClick={() => void bewaar(trekAan(stand, vak, null))}>
            <span className="kast-geen" aria-hidden="true">
              ✕
            </span>
            Niets
          </button>
          {inVak.map((s) => (
            <button key={s.id} className={`kastknop ${aan[vak] === s.id ? 'gekozen' : ''}`} aria-pressed={aan[vak] === s.id} onClick={() => void bewaar(trekAan(stand, vak, s.id))}>
              <SpulOpPoppetje stand={stand} spulId={s.id} grootte={52} />
              {s.naam}
              {s.zeldzaam && ' ✨'}
              {s.reeks && ' 🔥'}
            </button>
          ))}
        </div>
      )}

      <h3>⭐ Je sterrenroute</h3>
      <ul className="routelijst">
        {komendeStappen(punten, 3).map((stap) => (
          <li key={stap.id}>
            <span>
              {stand.doel?.stapId === stap.id && '🎯 '}
              {beloningNaam(stap)}
            </span>
            <span className="gedempt">nog {(stap.vanaf - punten).toLocaleString('nl-NL')} punten</span>
          </li>
        ))}
        {komendeStappen(punten, 1).length === 0 && <li>Je hebt de hele route gehaald! Knap gedaan.</li>}
      </ul>
      <p className="gedempt">Punten verdien je met zelf onthouden, later nog weten, volhouden en tafels. Soms wacht er een verrassing als je echt vooruitgaat.</p>

      <button className="knop knop-rustig knop-breed" onClick={onTerug}>
        ← Terug
      </button>
    </section>
  )
}
