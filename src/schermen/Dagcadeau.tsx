import { useEffect, useState } from 'react'
import {
  dagcadeau,
  geefSpul,
  kalenderdag,
  openCadeau,
  STANDAARD_INSTELLINGEN,
  volgendReeksspul,
  type Bemanningsstand,
  type Dagcadeau,
  type Spul,
} from '../leerlogica'
import { echteDb } from '../opslag/database'
import { leesBemanning, schrijfBemanning } from '../opslag/bemanning'
import { leesGeopendeCadeaus, schrijfGeopendeCadeaus } from '../opslag/dagcadeau'
import { PoppetjeTekening } from '../weergave/Poppetje'

const TIK = ['Tik om te openen!', 'Maak het open!', 'Pak je cadeau!', 'Open je cadeau!']

/** Het dagcadeau op het startscherm: een lokkertje om de app te openen (spec dagcadeau). */
export function DagcadeauKaart({ onGeopend }: { onGeopend: () => void }) {
  const [cadeau, setCadeau] = useState<Dagcadeau | null>(null)
  const [stand, setStand] = useState<Bemanningsstand | null>(null)
  const [gekregen, setGekregen] = useState<Spul | null | undefined>(undefined)
  const [vandaag] = useState(() => kalenderdag(new Date().toISOString(), STANDAARD_INSTELLINGEN.tijdzone))
  const [tik] = useState(() => TIK[new Date().getDate() % TIK.length])

  useEffect(() => {
    void (async () => {
      setStand(await leesBemanning(echteDb))
      setCadeau(dagcadeau(await leesGeopendeCadeaus(echteDb), vandaag))
    })()
  }, [vandaag])

  if (!cadeau || !stand) return null
  const spul = volgendReeksspul(stand)

  async function open() {
    const voor = dagcadeau(await leesGeopendeCadeaus(echteDb), vandaag)
    if (voor.open) return
    const geopend = openCadeau(await leesGeopendeCadeaus(echteDb), vandaag)
    let nieuw: Spul | null = null
    if (voor.spulOver === 0) {
      const huidig = await leesBemanning(echteDb)
      nieuw = volgendReeksspul(huidig)
      if (nieuw) {
        const volgende = geefSpul(huidig, nieuw.id)
        await schrijfBemanning(echteDb, volgende)
        setStand(volgende)
      }
    }
    await schrijfGeopendeCadeaus(echteDb, geopend)
    setCadeau(dagcadeau(geopend, vandaag))
    setGekregen(nieuw)
    onGeopend()
  }

  const reeks = cadeau.dag > 1 ? `🔥 Dag ${cadeau.dag} op rij` : '🔥 Dag 1 van je reeks'
  const spulTekst = spul ? (cadeau.spulOver === 0 ? null : `nog ${cadeau.spulOver === 1 ? '1 dag' : `${cadeau.spulOver} dagen`} tot ${spul.naam}`) : null

  if (!cadeau.open) {
    return (
      <button className="dagcadeau dagcadeau-dicht" onClick={() => void open()}>
        <span className="dagcadeau-doos" aria-hidden="true">
          🎁
        </span>
        <span>
          <strong>
            Je dagcadeau: +{cadeau.punten} punten
            {cadeau.spulOver === 0 && spul && <> én {spul.naam}!</>}
          </strong>
          <br />
          <span className="gedempt">
            {reeks}
            {spulTekst && ` · ${spulTekst}`} · {tik}
          </span>
        </span>
      </button>
    )
  }
  const netOpen = gekregen !== undefined
  return (
    <div className={`dagcadeau ${netOpen ? 'dagcadeau-net' : ''}`} role="status">
      {gekregen && <PoppetjeTekening poppetjeId={stand.gekozen} aan={{ ...stand.aan[stand.gekozen], [gekregen.slot]: gekregen.id }} grootte={56} label={gekregen.naam} />}
      <p>
        {netOpen && (
          <strong>
            ✨ +{cadeau.punten} punten{gekregen && <> en {gekregen.naam}! Trek het aan bij je bemanning.</>}
            {!gekregen && '!'}{' '}
          </strong>
        )}
        <span className={netOpen ? '' : 'gedempt'}>
          {reeks}. Morgen: +{cadeau.morgen}
          {spulTekst && `, en ${spulTekst}`}.
        </span>
      </p>
    </div>
  )
}
