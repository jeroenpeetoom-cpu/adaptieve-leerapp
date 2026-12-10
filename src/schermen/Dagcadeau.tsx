import { useEffect, useState } from 'react'
import { dagcadeau, kalenderdag, openCadeau, STANDAARD_INSTELLINGEN, type Dagcadeau } from '../leerlogica'
import { echteDb } from '../opslag/database'
import { leesGeopendeCadeaus, schrijfGeopendeCadeaus } from '../opslag/dagcadeau'

const TIK = ['Tik om te openen!', 'Maak het open!', 'Pak je punten!', 'Open je cadeau!']

/** Het dagcadeau op het startscherm: een lokkertje om de app te openen (spec dagcadeau). */
export function DagcadeauKaart({ onGeopend }: { onGeopend: () => void }) {
  const [cadeau, setCadeau] = useState<Dagcadeau | null>(null)
  const [netOpen, setNetOpen] = useState(false)
  const [vandaag] = useState(() => kalenderdag(new Date().toISOString(), STANDAARD_INSTELLINGEN.tijdzone))
  const [tik] = useState(() => TIK[new Date().getDate() % TIK.length])

  useEffect(() => {
    void leesGeopendeCadeaus(echteDb).then((g) => setCadeau(dagcadeau(g, vandaag)))
  }, [vandaag])

  if (!cadeau) return null

  async function open() {
    const geopend = openCadeau(await leesGeopendeCadeaus(echteDb), vandaag)
    await schrijfGeopendeCadeaus(echteDb, geopend)
    setCadeau(dagcadeau(geopend, vandaag))
    setNetOpen(true)
    onGeopend()
  }

  const reeks = cadeau.dag > 1 ? `🔥 Dag ${cadeau.dag} op rij` : '🔥 Dag 1 van je reeks'
  if (!cadeau.open) {
    return (
      <button className="dagcadeau dagcadeau-dicht" onClick={() => void open()}>
        <span className="dagcadeau-doos" aria-hidden="true">
          🎁
        </span>
        <span>
          <strong>Je dagcadeau: +{cadeau.punten} punten</strong>
          <br />
          <span className="gedempt">
            {reeks} · {tik}
          </span>
        </span>
      </button>
    )
  }
  return (
    <p className={`dagcadeau ${netOpen ? 'dagcadeau-net' : ''}`} role="status">
      {netOpen ? <strong>✨ +{cadeau.punten} punten! </strong> : null}
      <span className={netOpen ? '' : 'gedempt'}>
        {reeks}. Morgen zit er +{cadeau.morgen} in je cadeau.
      </span>
    </p>
  )
}
