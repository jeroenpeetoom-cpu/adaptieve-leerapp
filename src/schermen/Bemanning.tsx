import { useEffect, useState } from 'react'
import {
  claim,
  claimbaar,
  claimVerrassing,
  kiesPoppetje,
  komendeStappen,
  POPPETJES,
  poppetjeMetId,
  rangVan,
  SLOTEN,
  SPULLEN,
  spulMetId,
  STANDAARD_INSTELLINGEN,
  trekAan,
  type Bemanningsstand,
  type Routestap,
  type Slot,
} from '../leerlogica'
import { echteDb } from '../opslag/database'
import { schrijfBemanning, werkVerrassingenBij } from '../opslag/bemanning'
import { leesPunten } from '../opslag/punten'
import { PoppetjeTekening } from '../weergave/Poppetje'

const nu = () => new Date().toISOString()

/** Het gekozen poppetje met punten en rang, op het startscherm (spec bemanning, beslissing 6). */
export function BemanningKaart({ punten, onOpen }: { punten: number; onOpen: () => void }) {
  const [stand, setStand] = useState<Bemanningsstand | null>(null)
  useEffect(() => {
    void werkVerrassingenBij(echteDb, STANDAARD_INSTELLINGEN, nu()).then(setStand)
  }, [punten])
  if (!stand) return null
  const rang = rangVan(punten)
  const klaar = claimbaar(punten, stand).length + stand.verrassingen.filter((v) => !v.geclaimd).length
  const verrassing = stand.verrassingen.some((v) => !v.geclaimd)
  return (
    <button className="bemanningkaart" onClick={onOpen} aria-label={`Je bemanning: ${punten} punten, rang ${rang.naam}${klaar ? `, ${klaar} te claimen` : ''}`}>
      <PoppetjeTekening poppetjeId={stand.gekozen} aan={stand.aan[stand.gekozen]} grootte={64} label="" />
      <span className="bemanningkaart-tekst">
        <strong>
          🚀 {punten.toLocaleString('nl-NL')} punten · {rang.naam}
        </strong>
        {rang.volgende && (
          <span className="balk" aria-hidden="true">
            <span className="balk-vulling" style={{ width: `${Math.round(rang.voortgang * 100)}%` }} />
          </span>
        )}
        {klaar > 0 ? (
          <span className={`claimchip ${verrassing ? 'claimchip-verrassing' : ''}`}>{verrassing ? '🎁 Verrassing! Claim' : `🎁 ${klaar} te claimen`}</span>
        ) : (
          <span className="gedempt">👕 Aankleden en je sterrenroute</span>
        )}
      </span>
    </button>
  )
}

function beloningNaam(stap: Routestap): string {
  const b = stap.beloning
  if (b.soort === 'poppetje') return `Nieuw poppetje: ${poppetjeMetId(b.id)?.naam}`
  if (b.soort === 'spul') return spulMetId(b.id)?.naam ?? ''
  return `Kies: ${spulMetId(b.ids[0])?.naam} of ${spulMetId(b.ids[1])?.naam}`
}

/** Een spul getoond op het gekozen poppetje, zodat hij ziet hoe het staat. */
function SpulOpPoppetje({ stand, spulId, grootte = 56 }: { stand: Bemanningsstand; spulId: string; grootte?: number }) {
  const spul = spulMetId(spulId)!
  return <PoppetjeTekening poppetjeId={stand.gekozen} aan={{ ...stand.aan[stand.gekozen], [spul.slot]: spulId }} grootte={grootte} label={spul.naam} />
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
            </button>
          ))}
        </div>
      )}

      <h3>⭐ Je sterrenroute</h3>
      <ul className="routelijst">
        {komendeStappen(punten, 3).map((stap) => (
          <li key={stap.id}>
            <span>{beloningNaam(stap)}</span>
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
