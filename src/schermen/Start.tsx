import { useCallback, useEffect, useState } from 'react'
import type { Leerling } from '../bronnen/leerling'
import { bronInfo, leeritemsVanBron } from '../bronnen/leeritems'
import type { Bron, Plek, Woordpaar } from '../bronnen/model'
import { actiefDoel, bandVoor, DAGDOEL_RONDES, instapwoorden, kalenderdag, spellingprofiel, vandaagToets, rondesVandaag, STANDAARD_INSTELLINGEN, tafelstand } from '../leerlogica'
import { echteDb } from '../opslag/database'
import { verwijderBron } from '../opslag/verwijderen'
import { GROEPSCODE, haalGedeeldeBronnen } from '../opslag/delen'
import { leesPunten } from '../opslag/punten'
import { BemanningKaart } from './Bemanning'
import { DagcadeauKaart } from './Dagcadeau'
import { Oefenroute } from './Oefenroute'
import { ToetsReflectie } from './ToetsReflectie'

const nu = () => new Date().toISOString()

/** Herinner aan een back-up als de laatste langer dan dit aantal dagen geleden is. */
const BACKUP_HERINNERING_DAGEN = 7

interface Props {
  leerling: Leerling
  onInstellingen: () => void
  onInzichten: () => void
  onNieuweBron: () => void
  onOpenBron: (bronId: string, topo: boolean) => void
  onTestfunctie: () => void
  onTafels: () => void
  onSpelling: () => void
  onBemanning: () => void
}

export function Start({ leerling, onInstellingen, onInzichten, onNieuweBron, onOpenBron, onTestfunctie, onTafels, onSpelling, onBemanning }: Props) {
  const [bronnen, setBronnen] = useState<Bron[] | null>(null)
  const [paren, setParen] = useState<Woordpaar[]>([])
  const [plekken, setPlekken] = useState<Plek[]>([])
  const [bezig, setBezig] = useState(false)
  const [laatsteBackup, setLaatsteBackup] = useState<string | null>(null)
  const [sessieMinuten, setSessieMinuten] = useState(STANDAARD_INSTELLINGEN.sessieMinuten)
  const [punten, setPunten] = useState<number | null>(null)
  /** De bron waarvoor de leerling nu de reflectie na de toets doet. */
  const [reflectieVoor, setReflectieVoor] = useState<string | null>(null)

  const [nieuwVanGroep, setNieuwVanGroep] = useState<string[]>([])
  const [tafelrondes, setTafelrondes] = useState<number | null>(null)
  const [deeltafels, setDeeltafels] = useState(false)
  const [spelling, setSpelling] = useState<string | null>(null)
  const laad = useCallback(async () => {
    setBronnen((await echteDb.bronnen.toArray()).sort((a, b) => b.aangemaakt.localeCompare(a.aangemaakt)))
    setParen(await echteDb.woordparen.toArray())
    setPlekken(await echteDb.plekken.toArray())
    setLaatsteBackup(await echteDb.leesMeta<string | null>('laatsteBackup', null))
    setSessieMinuten(await echteDb.leesMeta('sessieMinuten', STANDAARD_INSTELLINGEN.sessieMinuten))
    setPunten((await leesPunten(echteDb, STANDAARD_INSTELLINGEN)).totaal)
    const tafels = await echteDb.tafelpogingen.toArray()
    setTafelrondes(tafels.length > 0 ? rondesVandaag(tafels, nu(), STANDAARD_INSTELLINGEN.tijdzone).length : null)
    setDeeltafels(tafels.length > 0 && tafelstand(tafels, STANDAARD_INSTELLINGEN.tijdzone).deelOpen)
    const sp = await echteDb.spellingpogingen.toArray()
    const doel = actiefDoel(spellingprofiel(sp, STANDAARD_INSTELLINGEN.tijdzone))
    setSpelling(
      instapwoorden(bandVoor(leerling.leerjaar), sp).length > 0
        ? sp.length === 0
          ? 'Eerst kijken wat je al kunt (ongeveer 5 minuten).'
          : 'Nog een paar woorden om te kijken.'
        : doel
          ? `Je leert: ${doel.naam.toLowerCase()}.`
          : 'Alles bij. Voeg fouten uit schoolwerk toe als je iets ziet terugkomen.',
    )
  }, [leerling.leerjaar])

  useEffect(() => {
    void laad()
  }, [laad])

  // Gedeelde bronnen van de groep vanzelf ophalen (spec delen); zonder internet of groep gebeurt er niets.
  useEffect(() => {
    void (async () => {
      try {
        const nieuw = await haalGedeeldeBronnen(echteDb, GROEPSCODE, import.meta.env.BASE_URL)
        if (nieuw.length > 0) {
          setNieuwVanGroep(nieuw)
          await laad()
        }
      } catch {
        // Geen internet of de groep is (nog) leeg: de volgende keer opnieuw.
      }
    })()
  }, [laad])

  if (bronnen === null) return null
  const vandaag = kalenderdag(nu(), STANDAARD_INSTELLINGEN.tijdzone)
  const leeritems = bronnen.flatMap((b) => leeritemsVanBron(b, paren, plekken))
  const info = bronnen.map((b) => bronInfo(b, vandaag))
  const wachtend = bronnen.filter((b) => info.find((i) => i.bronId === b.id)?.wachtOpReflectie)
  const toetsVandaag = bronnen.filter((b) => vandaagToets(b, vandaag))

  const reflectieBron = bronnen.find((b) => b.id === reflectieVoor)
  if (reflectieBron) {
    return (
      <ToetsReflectie
        bron={reflectieBron}
        leeritems={leeritems.filter((i) => i.bronId === reflectieBron.id)}
        onKlaar={() => {
          setReflectieVoor(null)
          void laad()
        }}
        onTerug={() => setReflectieVoor(null)}
        opToetsdag={reflectieBron.toetsdag === vandaag}
      />
    )
  }
  const plekkenVan = (bronId: string) => plekken.filter((p) => p.bronId === bronId)
  const backupNodig =
    leeritems.length > 0 &&
    (laatsteBackup === null || Date.now() - new Date(laatsteBackup).getTime() > BACKUP_HERINNERING_DAGEN * 86_400_000)

  return (
    <>
      {!bezig && <p className="groet">Hoi {leerling.bijnaam}!</p>}
      {!bezig && nieuwVanGroep.length > 0 && (
        <p className="feedback feedback-goed" role="status">
          📥 Nieuw van je groep: {nieuwVanGroep.join(', ')}
        </p>
      )}
      {!bezig && (
        <DagcadeauKaart
          onGeopend={() => void leesPunten(echteDb, STANDAARD_INSTELLINGEN).then((t) => setPunten(t.totaal))}
        />
      )}
      {!bezig && punten !== null && <BemanningKaart punten={punten} onOpen={onBemanning} />}
      <Oefenroute
        db={echteDb}
        bronnamen={Object.fromEntries(bronnen.map((b) => [b.id, b.naam]))}
        leeritems={leeritems}
        bronnen={info}
        boven={
          wachtend.length + toetsVandaag.length > 0 ? (
            <section className="kaart afrondkaarten">
              {toetsVandaag.map((b) => (
                <button key={b.id} className="bron-knop afrondkaart" onClick={() => setReflectieVoor(b.id)}>
                  <strong>📝 Vandaag toets: {b.naam}. Al gehad?</strong>
                  <span className="gedempt">Kijk dan nu terug, nu je het nog weet. Nog niet geweest? Dan kun je gewoon oefenen.</span>
                </button>
              ))}
              {wachtend.map((b) => (
                <button key={b.id} className="bron-knop afrondkaart" onClick={() => setReflectieVoor(b.id)}>
                  <strong>
                    🏁 {b.naam}: toets geweest?
                  </strong>
                  <span className="gedempt">Drie korte vragen, en dan kies je: blijven onthouden of klaar.</span>
                </button>
              ))}
            </section>
          ) : undefined
        }
        nu={nu}
        instellingen={{ ...STANDAARD_INSTELLINGEN, sessieMinuten }}
        onBezig={setBezig}
        leeg={<p>Nog niets om te oefenen. Maak een foto van je woordenlijst of topokaart om te beginnen.</p>}
        onder={() => (
          <section className="kaart">
            <h2>Je bronnen</h2>
            {bronnen.length === 0 ? (
              <p className="gedempt">Nog geen bronnen.</p>
            ) : (
              <ul className="bronnen">
                {bronnen.map((b) => {
                  const eigen = paren.filter((wp) => wp.bronId === b.id)
                  const klaar = eigen.filter((wp) => wp.bevestigd).length
                  const open = eigen.length - klaar
                  return (
                    <li key={b.id} className="bron-regel">
                      <button className="bron-knop" onClick={() => onOpenBron(b.id, b.soort === 'topo')}>
                        <strong>
                          {b.soort === 'topo' ? '🗺️ ' : '📝 '}
                          {b.naam}
                        </strong>
                        <span className="gedempt">
                          {b.soort === 'topo' ? (
                            `${plekkenVan(b.id).length} ${plekkenVan(b.id).length === 1 ? 'plek' : 'plekken'}${
                              plekkenVan(b.id).length > 0 && !plekkenVan(b.id).every((p) => p.bevestigd) ? ' · nog controleren' : ''
                            }`
                          ) : (
                            <>
                              {klaar} {klaar === 1 ? 'woord' : 'woorden'}
                              {open > 0 && ` · ${open} nog controleren`}
                            </>
                          )}
                          {b.afgerond && ' · afgerond'}
                        </span>
                      </button>
                      <button
                        className="icoonknop verwijder"
                        aria-label={`${b.naam} verwijderen`}
                        onClick={() => {
                          if (!window.confirm(`"${b.naam}" helemaal verwijderen, met je voortgang? Dit kan niet ongedaan worden gemaakt.`)) return
                          void verwijderBron(echteDb, b.id).then(laad)
                        }}
                      >
                        🗑
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            <button className="knop" onClick={onNieuweBron}>
              + Nieuwe bron (woordenlijst of kaart)
            </button>
          </section>
        )}
      />
      {!bezig && (
        <>
          <section className="kaart">
            <button className="bron-knop" onClick={onTafels}>
              <strong>{deeltafels ? '➗ Tafels oefenen: deeltafels' : '✖️ Tafels oefenen'}</strong>
              <span className="gedempt">
                {deeltafels && 'Keertafels ⭐ 100/100 · '}
                {tafelrondes === null
                  ? 'Elke som een beetje sneller, tot 3 seconden.'
                  : tafelrondes >= DAGDOEL_RONDES
                    ? '🎉 Vandaag klaar.'
                    : `Vandaag ${tafelrondes} van de ${DAGDOEL_RONDES} rondes.`}
              </span>
            </button>
            <button className="bron-knop" onClick={onSpelling}>
              <strong>✏️ Spelling</strong>
              <span className="gedempt">{spelling}</span>
            </button>
          </section>
          {backupNodig && (
            <p className="feedback" role="note">
              {laatsteBackup ? 'Je laatste back-up is meer dan een week oud.' : 'Je hebt nog geen back-up gemaakt.'}{' '}
              <button className="link" onClick={onInstellingen}>
                Maak een back-up
              </button>
            </p>
          )}
          <div className="knoppen">
            <button className="link" onClick={onInzichten}>
              📊 Inzichten
            </button>
            <button className="link" onClick={onInstellingen}>
              ⚙️ Profiel en back-up
            </button>
          </div>
          <p className="melding" role="note">
            <span aria-hidden="true">🔒 </span>
            Alles wat je hier doet, blijft alleen op dit apparaat staan.
          </p>
          <button className="link" onClick={onTestfunctie}>
            Testfunctie voor de begeleider
          </button>
        </>
      )}
    </>
  )
}
