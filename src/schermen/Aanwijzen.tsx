import { useLayoutEffect, useRef, useState } from 'react'
import type { Kaart } from '../bronnen/model'
import {
  SOORTEN,
  beoordeelTik,
  omschrijfLigging,
  windrichting,
  type Hulp,
  type Leeritem,
  type Oordeel,
  type Poging,
} from '../leerlogica'
import { Voorleesknop } from '../weergave/voorlezen'

const LETTERS = ['A', 'B', 'C', 'D']
const ZOOMSTAPPEN = [1, 1.5, 2.2, 3]

function leesTik(antwoord: string | null): { x: number; y: number } | null {
  if (!antwoord) return null
  const [x, y] = antwoord.split(',').map(Number)
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null
}

interface Props {
  item: Leeritem
  kaart: Kaart
  vorm: 'typen' | 'meerkeuze'
  hulp: Hulp
  afgesloten: boolean
  /** De laatste poging op dit leeritem hier, als die er is. */
  laatste: Poging | undefined
  leermoment: boolean
  bezig: boolean
  /** Andere plekken om uit te kiezen bij meerkeuze (de goede zit er niet in). */
  andereOpties: Leeritem[]
  zaad: string
  /** Hint met een anker; zonder anker de ligging op de kaart. */
  hint: string | null
  /** Het leeritem is nieuw: de eerste tik is een gok. */
  nieuw: boolean
  /** Toetsronde: geen hulp. */
  toets?: boolean
  onAntwoord: (antwoord: string | null, oordeel: Oordeel) => void
  onHulp: (soort: 'met hint' | 'herkend' | 'na voorbeeld') => void
  onVolgende: () => void
}

/** Aanwijzen: "Waar ligt …?" De leerling tikt op de blinde kaart. */
/** De vraag na een foute tik wisselt van woorden, zodat hij niet steeds hetzelfde leest. */
const HULPVRAGEN = ['Wat helpt je nu?', 'Welke hulp kies je?', 'Waarmee kom je verder?', 'Wat heb je nodig om het te vinden?']

function hash(tekst: string): number {
  let h = 0
  for (const c of tekst) h = (h * 31 + c.charCodeAt(0)) | 0
  return h
}

export function Aanwijzen({ item, kaart, vorm, hulp, afgesloten, laatste, leermoment, bezig, andereOpties, zaad, hint, nieuw, toets, onAntwoord, onHulp, onVolgende }: Props) {
  const [zoom, setZoom] = useState(1)
  const vensterRef = useRef<HTMLDivElement>(null)
  /** Het midden van wat de leerling zag, zodat in- en uitzoomen daar blijft. */
  const midden = useRef({ x: 0.5, y: 0.5 })

  function zoomNaar(nieuw: number) {
    const v = vensterRef.current
    if (v) {
      midden.current = {
        x: (v.scrollLeft + v.clientWidth / 2) / v.scrollWidth,
        y: (v.scrollTop + v.clientHeight / 2) / v.scrollHeight,
      }
    }
    setZoom(nieuw)
  }

  useLayoutEffect(() => {
    const v = vensterRef.current
    if (!v) return
    v.scrollLeft = midden.current.x * v.scrollWidth - v.clientWidth / 2
    v.scrollTop = midden.current.y * v.scrollHeight - v.clientHeight / 2
  }, [zoom])
  const index = ZOOMSTAPPEN.indexOf(zoom)
  const [hulpOpen, setHulpOpen] = useState(false)
  /** Hulp die de leerling bij deze vraag al koos; "laat zien" kan pas na een andere hulp (spec topografie). */
  const [gekozen, setGekozen] = useState<('met hint' | 'herkend')[]>([])
  const plek = item.plek!
  const verhouding = kaart.hoogte / kaart.breedte
  const tik = leesTik(laatste?.antwoord ?? null)
  const toonDoel = afgesloten || leermoment || hulp === 'na voorbeeld'

  // Meerkeuze: de goede plek en drie andere, in een vaste volgorde per poging.
  const opties = (() => {
    if (vorm !== 'meerkeuze' || afgesloten) return []
    let h = 0
    for (const c of zaad) h = (h * 31 + c.charCodeAt(0)) | 0
    const alle = [item, ...andereOpties.slice(0, 3)]
    return alle
      .map((o, i) => ({ o, k: Math.abs(Math.imul(h ^ (i + 1), 2654435761)) }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.o)
  })()

  function kaartTik(x: number, y: number) {
    if (bezig || afgesloten || leermoment || vorm === 'meerkeuze') return
    const { oordeel } = beoordeelTik({ x, y }, plek, plek.soort, verhouding)
    onAntwoord(`${x.toFixed(4)},${y.toFixed(4)}`, oordeel)
  }

  // Na een foute tik biedt de app meteen hulp aan; de leerling kiest zelf welke (spec topografie, hulp na een fout).
  const naFout = !!laatste && !afgesloten && !leermoment && laatste.oordeel !== 'goed'
  const menuOpen = !afgesloten && !leermoment && (hulpOpen || (naFout && gekozen.length === 0))
  const hintGezien = gekozen.includes('met hint')

  function kies(soort: 'met hint' | 'herkend' | 'na voorbeeld') {
    if (soort !== 'na voorbeeld') setGekozen((g) => [...g, soort])
    // Na een fout staat de hint al als hulp vast; tonen is dan alleen nog lokaal.
    if (!(soort === 'met hint' && hulp !== 'vrij opgehaald')) onHulp(soort)
    setHulpOpen(false)
  }

  let feedback: string | null = null
  if (leermoment) feedback = `Nieuw: hier ligt ${item.vraag}. Kijk goed waar het is; straks vraag ik het je nog een keer.`
  else if (laatste) {
    if (laatste.oordeel === 'goed') feedback = laatste.hulp === 'vrij opgehaald' ? 'Goed zo, dat wist je helemaal zelf!' : 'Goed! Je had er hulp bij, dus het komt snel terug.'
    else if (!afgesloten && hulp === 'na voorbeeld') feedback = `Hier ligt ${item.vraag}. Tik er nu zelf op.`
    else if (!afgesloten && vorm === 'meerkeuze') feedback = 'Het is een van deze vier. Tik op de goede letter.'
    else if (!afgesloten) {
      const begin = laatste.oordeel === 'bijna' && tik ? `Bijna! Iets meer naar het ${windrichting(tik, plek, verhouding)}.` : 'Dat is het niet.'
      feedback = hintGezien ? `${begin} Hint: ${hint ?? `het ligt ${omschrijfLigging(plek)}.`}` : `${begin} ${HULPVRAGEN[Math.abs(hash(zaad)) % HULPVRAGEN.length]}`
    }
    else if (laatste.oordeel === 'niet geweten') feedback = `Geeft niet. Hier ligt ${item.vraag}. Het komt straks terug.`
    else feedback = `Hier ligt ${item.vraag}. Het komt straks terug.`
  } else if (hintGezien) feedback = `Hint: ${hint ?? `het ligt ${omschrijfLigging(plek)}.`}`
  else if (hulp === 'na voorbeeld') feedback = `Hier ligt ${item.vraag}. Tik er nu zelf op.`

  return (
    <>
      <div className="sessie-antwoord">
      <p className="vraag vraag-kaart">
        Waar ligt {item.vraag}? <Voorleesknop tekst={`Waar ligt ${item.vraag}?`} taal="nl" />
      </p>
      <p className="vraaglabel">
        {nieuw && !laatste && !afgesloten && <span className="chip">✨ nieuw · raad maar, fout tikken is niet erg</span>}
        <span>
          {SOORTEN[plek.soort].emoji} {SOORTEN[plek.soort].naam}
          {vorm === 'meerkeuze' && !afgesloten ? ' · tik op de goede letter' : ' · tik op de kaart'}
        </span>
      </p>

      {feedback && (
        <div className={`feedback feedback-${(laatste?.oordeel ?? 'hint').replace(' ', '-')}`} role="status">
          <p>{feedback}</p>
        </div>
      )}

      {afgesloten || leermoment ? (
        <button className="knop knop-breed" onClick={onVolgende} autoFocus>
          Volgende
        </button>
      ) : (
        <p className="tekstlinks">
          <button className="link" disabled={bezig} onClick={() => onAntwoord(null, 'niet geweten')}>
            Weet ik niet
          </button>
          {!toets && (
            <>
              <span aria-hidden="true">·</span>
              <button className="link" aria-expanded={menuOpen} disabled={bezig || hulp === 'na voorbeeld' || menuOpen} onClick={() => setHulpOpen(!hulpOpen)}>
                Hulp
              </button>
            </>
          )}
        </p>
      )}
      {menuOpen && (
        <div className="hulpmenu hulpmenu-rij" role="group" aria-label="Kies hulp">
          <button type="button" className="knop knop-rustig" disabled={bezig || hintGezien} onClick={() => kies('met hint')}>
            💡 Hint
          </button>
          <button type="button" className="knop knop-rustig" disabled={bezig || vorm === 'meerkeuze'} onClick={() => kies('herkend')}>
            🔤 Kies uit 4
          </button>
          <button type="button" className="knop knop-rustig" disabled={bezig || gekozen.length === 0} title={gekozen.length === 0 ? 'Probeer eerst een andere hulp' : undefined} onClick={() => kies('na voorbeeld')}>
            📍 Laat zien
          </button>
        </div>
      )}
      </div>
      <div className="sessie-vraag">
      <div className="zoomknoppen" role="group" aria-label="Zoomen">
        <button type="button" className="icoonknop" aria-label="Uitzoomen" disabled={index <= 0} onClick={() => zoomNaar(ZOOMSTAPPEN[index - 1])}>
          −
        </button>
        <button type="button" className="icoonknop" aria-label="Inzoomen" disabled={index >= ZOOMSTAPPEN.length - 1} onClick={() => zoomNaar(ZOOMSTAPPEN[index + 1])}>
          +
        </button>
        {zoom > 1 && <span className="gedempt">Schuif met je vinger over de kaart</span>}
      </div>
      <div className="kaartvenster kaartvenster-passend" ref={vensterRef}>
        <div
          className={`kaartbeeld ${!afgesloten && !leermoment && vorm !== 'meerkeuze' ? 'tikbaar' : ''}`}
          // Bij zoom 1 past de hele kaart in het vak; inzoomen maakt hem groter binnen het vak.
          style={{ height: `${zoom * 100}%`, width: 'auto', aspectRatio: `${kaart.breedte} / ${kaart.hoogte}` }}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            kaartTik((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
          }}
        >
          <img src={kaart.beeld} alt="Blinde kaart" draggable={false} />
          {tik && (laatste?.oordeel !== 'goed' || afgesloten) && (
            <span className={`tikpunt ${laatste?.oordeel === 'goed' ? 'goed' : ''}`} style={{ left: `${tik.x * 100}%`, top: `${tik.y * 100}%` }} aria-hidden="true" />
          )}
          {toonDoel && (
            <span
              className={`doelpunt doel-${plek.soort}`}
              style={{ left: `${plek.x * 100}%`, top: `${plek.y * 100}%` }}
              aria-label={`Hier ligt ${item.vraag}`}
            />
          )}
          {opties.map((o, i) => (
            <button
              key={o.id}
              className="kaartstip optie-stip"
              style={{ left: `${o.plek!.x * 100}%`, top: `${o.plek!.y * 100}%` }}
              disabled={bezig}
              onClick={(e) => {
                e.stopPropagation()
                onAntwoord(o.id === item.id ? `${plek.x},${plek.y}` : `${o.plek!.x},${o.plek!.y}`, o.id === item.id ? 'goed' : 'fout')
              }}
            >
              {LETTERS[i]}
            </button>
          ))}
        </div>
      </div>
      </div>
    </>
  )
}
