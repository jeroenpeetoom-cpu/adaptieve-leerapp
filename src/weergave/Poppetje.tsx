// Eigen tekeningen voor de bemanning (spec bemanning, beslissing 4): een poppetje in lagen, zoals een aankleedpop.
import type { JSX } from 'react'
import { poppetjeMetId, type PoppetjeSoort, type Slot } from '../leerlogica'

const PAKKLEUR: Record<string, { pak: string; rand: string }> = {
  standaard: { pak: '#E8EEF8', rand: '#8A99B3' },
  'pak-rood': { pak: '#E5484D', rand: '#A8282D' },
  'pak-groen': { pak: '#3DB26B', rand: '#23804A' },
  'pak-paars': { pak: '#8B5CF6', rand: '#5B36B8' },
  'pak-oranje': { pak: '#F59E0B', rand: '#B4720A' },
  'pak-zwart': { pak: '#2A3147', rand: '#121828' },
  'pak-goud': { pak: '#F4C430', rand: '#B38B12' },
  'pak-sterrenstof': { pak: '#1E2A6B', rand: '#0E1540' },
  'pak-regenboog': { pak: 'url(#regenboog)', rand: '#7A4FD0' },
}

const HUID: Record<PoppetjeSoort, { kleur: string; rand: string }> = {
  astronaut: { kleur: '#F6D2B4', rand: '#C99A78' },
  robot: { kleur: '#B8C4D6', rand: '#6E7D96' },
  alien: { kleur: '#8EDB7A', rand: '#4E9A3E' },
  kat: { kleur: '#F2A65A', rand: '#B86E2A' },
  draak: { kleur: '#5CC8B8', rand: '#2F8A7C' },
}

function Hoofd({ soort }: { soort: PoppetjeSoort }) {
  const h = HUID[soort]
  const ogen = (
    <>
      <circle cx="51" cy="46" r="4" fill="#1B2233" />
      <circle cx="69" cy="46" r="4" fill="#1B2233" />
      <circle cx="52.4" cy="44.6" r="1.3" fill="#fff" />
      <circle cx="70.4" cy="44.6" r="1.3" fill="#fff" />
    </>
  )
  const mond = <path d="M54 56 Q60 61 66 56" fill="none" stroke="#1B2233" strokeWidth="2.2" strokeLinecap="round" />
  switch (soort) {
    case 'astronaut':
      return (
        <g>
          <circle cx="60" cy="46" r="27" fill="#F4F7FC" stroke="#8A99B3" strokeWidth="2.5" />
          <circle cx="60" cy="48" r="19" fill={h.kleur} stroke={h.rand} strokeWidth="1.5" />
          {ogen}
          {mond}
          <path d="M44 34 Q50 27 58 28" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.9" />
        </g>
      )
    case 'robot':
      return (
        <g>
          <line x1="60" y1="20" x2="60" y2="10" stroke={h.rand} strokeWidth="2.5" />
          <circle cx="60" cy="9" r="4" fill="#E5484D" />
          <rect x="36" y="20" width="48" height="44" rx="10" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          <rect x="44" y="38" width="12" height="10" rx="3" fill="#2FD3FF" stroke="#1B2233" strokeWidth="1.5" />
          <rect x="64" y="38" width="12" height="10" rx="3" fill="#2FD3FF" stroke="#1B2233" strokeWidth="1.5" />
          <rect x="50" y="54" width="20" height="4" rx="2" fill="#1B2233" />
        </g>
      )
    case 'alien':
      return (
        <g>
          <line x1="48" y1="24" x2="42" y2="12" stroke={h.rand} strokeWidth="2.5" />
          <line x1="72" y1="24" x2="78" y2="12" stroke={h.rand} strokeWidth="2.5" />
          <circle cx="42" cy="11" r="3.5" fill="#F4C430" />
          <circle cx="78" cy="11" r="3.5" fill="#F4C430" />
          <ellipse cx="60" cy="44" rx="25" ry="23" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          <circle cx="49" cy="43" r="4.5" fill="#1B2233" />
          <circle cx="60" cy="36" r="4.5" fill="#1B2233" />
          <circle cx="71" cy="43" r="4.5" fill="#1B2233" />
          <circle cx="50.4" cy="41.6" r="1.4" fill="#fff" />
          <circle cx="61.4" cy="34.6" r="1.4" fill="#fff" />
          <circle cx="72.4" cy="41.6" r="1.4" fill="#fff" />
          <path d="M53 54 Q60 60 67 54" fill="none" stroke="#1B2233" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )
    case 'kat':
      return (
        <g>
          <path d="M38 34 L40 14 L54 24 Z" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M82 34 L80 14 L66 24 Z" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="60" cy="44" r="24" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          {ogen}
          <path d="M57 52 L63 52 L60 55 Z" fill="#E5687A" />
          <path d="M60 55 Q56 59 53 57 M60 55 Q64 59 67 57" fill="none" stroke="#1B2233" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M40 50 L30 48 M40 54 L30 56 M80 50 L90 48 M80 54 L90 56" stroke={h.rand} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )
    case 'draak':
      return (
        <g>
          <path d="M44 26 L38 10 L52 22 Z" fill="#F4E3A1" stroke="#B89B3E" strokeWidth="2" strokeLinejoin="round" />
          <path d="M76 26 L82 10 L68 22 Z" fill="#F4E3A1" stroke="#B89B3E" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="60" cy="42" rx="24" ry="22" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          <ellipse cx="60" cy="55" rx="15" ry="9" fill="#8EE0D3" stroke={h.rand} strokeWidth="2" />
          <circle cx="55" cy="54" r="1.5" fill="#1B2233" />
          <circle cx="65" cy="54" r="1.5" fill="#1B2233" />
          {ogen}
        </g>
      )
  }
}

/** Spullen voor op het hoofd. */
function HoofdSpul({ id, soort }: { id: string; soort: PoppetjeSoort }) {
  const top = soort === 'robot' ? 20 : soort === 'astronaut' ? 19 : 21
  switch (id) {
    case 'hoofd-pet':
      return (
        <g>
          <path d={`M38 ${top + 10} Q60 ${top - 12} 82 ${top + 10} Z`} fill="#2F5BEA" stroke="#1C3A9E" strokeWidth="2" />
          <path d={`M76 ${top + 9} L96 ${top + 13} Q90 ${top + 6} 80 ${top + 5} Z`} fill="#2F5BEA" stroke="#1C3A9E" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )
    case 'hoofd-koptelefoon':
      return (
        <g>
          <path d="M33 46 Q33 14 60 14 Q87 14 87 46" fill="none" stroke="#2A3147" strokeWidth="4" />
          <rect x="27" y="38" width="11" height="18" rx="5" fill="#E5484D" stroke="#2A3147" strokeWidth="2" />
          <rect x="82" y="38" width="11" height="18" rx="5" fill="#E5484D" stroke="#2A3147" strokeWidth="2" />
        </g>
      )
    case 'hoofd-bril':
      return (
        <g>
          <rect x="42" y="40" width="16" height="11" rx="4" fill="#1B2233" />
          <rect x="62" y="40" width="16" height="11" rx="4" fill="#1B2233" />
          <line x1="58" y1="44" x2="62" y2="44" stroke="#1B2233" strokeWidth="2.5" />
          <path d="M45 43 L50 43" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </g>
      )
    case 'hoofd-muts':
      return (
        <g>
          <path d={`M37 ${top + 12} Q38 ${top - 14} 60 ${top - 14} Q82 ${top - 14} 83 ${top + 12} Z`} fill="#3DB26B" stroke="#23804A" strokeWidth="2" />
          <rect x="35" y={top + 6} width="50" height="9" rx="4.5" fill="#F4F7FC" stroke="#23804A" strokeWidth="2" />
          <circle cx="60" cy={top - 16} r="6" fill="#F4F7FC" stroke="#23804A" strokeWidth="2" />
        </g>
      )
    case 'hoofd-kroon':
    case 'hoofd-sterrenkroon': {
      const ster = id === 'hoofd-sterrenkroon'
      return (
        <g>
          <path
            d={`M42 ${top + 4} L42 ${top - 12} L51 ${top - 4} L60 ${top - 16} L69 ${top - 4} L78 ${top - 12} L78 ${top + 4} Z`}
            fill={ster ? '#C9B6FF' : '#F4C430'}
            stroke={ster ? '#6E48D8' : '#B38B12'}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="60" cy={top - 3} r="3" fill={ster ? '#FFF6B0' : '#E5484D'} />
          {ster && <Ster x={60} y={top - 9} r={5} kleur="#FFE45C" />}
        </g>
      )
    }
    default:
      return null
  }
}

function Ster({ x, y, r, kleur }: { x: number; y: number; r: number; kleur: string }) {
  const punten = Array.from({ length: 10 }, (_, i) => {
    const hoek = (Math.PI / 5) * i - Math.PI / 2
    const straal = i % 2 === 0 ? r : r * 0.45
    return `${(x + straal * Math.cos(hoek)).toFixed(1)},${(y + straal * Math.sin(hoek)).toFixed(1)}`
  }).join(' ')
  return <polygon points={punten} fill={kleur} stroke="#B38B12" strokeWidth="1" strokeLinejoin="round" />
}

/** Spullen op de rug: achter het lichaam getekend. */
function RugSpul({ id }: { id: string }) {
  switch (id) {
    case 'rug-rugzak':
      return <rect x="34" y="72" width="52" height="38" rx="10" fill="#F59E0B" stroke="#B4720A" strokeWidth="2" />
    case 'rug-cape':
    case 'rug-regenboog':
      return <path d="M40 70 L80 70 L94 130 Q60 138 26 130 Z" fill={id === 'rug-cape' ? '#E5484D' : 'url(#regenboog)'} stroke={id === 'rug-cape' ? '#A8282D' : '#7A4FD0'} strokeWidth="2" strokeLinejoin="round" />
    case 'rug-jetpack':
      return (
        <g>
          <rect x="28" y="70" width="16" height="36" rx="6" fill="#B8C4D6" stroke="#6E7D96" strokeWidth="2" />
          <rect x="76" y="70" width="16" height="36" rx="6" fill="#B8C4D6" stroke="#6E7D96" strokeWidth="2" />
          <path d="M31 106 Q36 122 41 106 Z M79 106 Q84 122 89 106 Z" fill="#F59E0B" />
        </g>
      )
    case 'rug-vleugels':
      return (
        <g fill="#FFFFFF" stroke="#8A99B3" strokeWidth="2" strokeLinejoin="round">
          <path d="M42 80 Q14 58 6 78 Q16 84 10 96 Q26 96 42 92 Z" />
          <path d="M78 80 Q106 58 114 78 Q104 84 110 96 Q94 96 78 92 Z" />
        </g>
      )
    default:
      return null
  }
}

function Badge({ id }: { id: string }) {
  const x = 69
  const y = 88
  switch (id) {
    case 'badge-ster':
      return <Ster x={x} y={y} r={6.5} kleur="#F4C430" />
    case 'badge-bliksem':
      return <path d={`M${x + 1} ${y - 8} L${x - 5} ${y + 1} L${x} ${y + 1} L${x - 2} ${y + 8} L${x + 5} ${y - 2} L${x} ${y - 2} Z`} fill="#F4C430" stroke="#B38B12" strokeWidth="1" strokeLinejoin="round" />
    case 'badge-planeet':
      return (
        <g>
          <circle cx={x} cy={y} r="5" fill="#2FD3FF" stroke="#1B2233" strokeWidth="1" />
          <ellipse cx={x} cy={y} rx="9" ry="2.5" fill="none" stroke="#F4C430" strokeWidth="1.5" />
        </g>
      )
    case 'badge-hart':
      return <path d={`M${x} ${y + 6} C${x - 9} ${y} ${x - 6} ${y - 7} ${x} ${y - 3} C${x + 6} ${y - 7} ${x + 9} ${y} ${x} ${y + 6} Z`} fill="#E5484D" />
    case 'badge-diamant':
      return <path d={`M${x - 6} ${y - 3} L${x - 3} ${y - 7} L${x + 3} ${y - 7} L${x + 6} ${y - 3} L${x} ${y + 6} Z`} fill="#7FE7FF" stroke="#2A8FB0" strokeWidth="1.2" strokeLinejoin="round" />
    default:
      return null
  }
}

/** Het maatje zweeft rechts onder. */
function Maatje({ id }: { id: string }) {
  switch (id) {
    case 'maatje-ufo':
      return (
        <g transform="translate(100 118)">
          <ellipse cx="0" cy="-4" rx="6" ry="6" fill="#7FE7FF" stroke="#2A8FB0" strokeWidth="1.5" />
          <ellipse cx="0" cy="2" rx="14" ry="5" fill="#B8C4D6" stroke="#6E7D96" strokeWidth="1.5" />
          <circle cx="-7" cy="2" r="1.5" fill="#F4C430" />
          <circle cx="0" cy="3" r="1.5" fill="#F4C430" />
          <circle cx="7" cy="2" r="1.5" fill="#F4C430" />
        </g>
      )
    case 'maatje-robothond':
      return (
        <g transform="translate(100 124)" stroke="#6E7D96" strokeWidth="1.5">
          <rect x="-10" y="-6" width="18" height="10" rx="4" fill="#B8C4D6" />
          <rect x="4" y="-14" width="10" height="9" rx="3" fill="#B8C4D6" />
          <circle cx="11" cy="-10" r="1.3" fill="#2FD3FF" stroke="none" />
          <path d="M-8 4 L-8 10 M5 4 L5 10" />
          <path d="M-10 -4 L-15 -10" />
        </g>
      )
    case 'maatje-maan':
      return <path d="M106 112 A12 12 0 1 0 106 134 A9 9 0 1 1 106 112 Z" fill="#FFE9A0" stroke="#C9A93A" strokeWidth="1.5" />
    case 'maatje-raket':
      return (
        <g transform="translate(102 122) rotate(25)">
          <path d="M0 -14 Q7 -6 6 8 L-6 8 Q-7 -6 0 -14 Z" fill="#F4F7FC" stroke="#8A99B3" strokeWidth="1.5" />
          <circle cx="0" cy="-3" r="2.5" fill="#2FD3FF" />
          <path d="M-6 4 L-10 10 L-6 8 Z M6 4 L10 10 L6 8 Z" fill="#E5484D" />
          <path d="M-3 9 Q0 17 3 9 Z" fill="#F59E0B" />
        </g>
      )
    case 'maatje-komeet':
      return (
        <g>
          <path d="M86 108 Q98 116 110 128 Q96 122 84 114 Z" fill="#C9B6FF" opacity="0.8" />
          <Ster x={108} y={126} r={8} kleur="#FFE45C" />
        </g>
      )
    default:
      return null
  }
}

interface Props {
  poppetjeId: string
  aan?: Partial<Record<Slot, string>>
  /** Breedte in pixels; de hoogte volgt. */
  grootte?: number
  label?: string
}

/** Een poppetje met wat het aan heeft. */
export function PoppetjeTekening({ poppetjeId, aan = {}, grootte = 96, label }: Props): JSX.Element {
  const soort = poppetjeMetId(poppetjeId)?.soort ?? 'astronaut'
  const pak = PAKKLEUR[aan.pak ?? 'standaard'] ?? PAKKLEUR.standaard
  const sterrenstof = aan.pak === 'pak-sterrenstof'
  return (
    <svg viewBox="0 0 120 140" width={grootte} height={(grootte * 140) / 120} role="img" aria-label={label ?? poppetjeMetId(poppetjeId)?.naam}>
      <defs>
        <linearGradient id="regenboog" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E5484D" />
          <stop offset="0.25" stopColor="#F59E0B" />
          <stop offset="0.5" stopColor="#3DB26B" />
          <stop offset="0.75" stopColor="#2F5BEA" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      {aan.rug && <RugSpul id={aan.rug} />}
      {/* Benen en laarzen */}
      <rect x="44" y="104" width="13" height="24" rx="6" fill={pak.pak} stroke={pak.rand} strokeWidth="2" />
      <rect x="63" y="104" width="13" height="24" rx="6" fill={pak.pak} stroke={pak.rand} strokeWidth="2" />
      <rect x="41" y="122" width="18" height="9" rx="4.5" fill="#2A3147" />
      <rect x="61" y="122" width="18" height="9" rx="4.5" fill="#2A3147" />
      {/* Armen */}
      <rect x="25" y="74" width="14" height="32" rx="7" fill={pak.pak} stroke={pak.rand} strokeWidth="2" transform="rotate(12 32 74)" />
      <rect x="81" y="74" width="14" height="32" rx="7" fill={pak.pak} stroke={pak.rand} strokeWidth="2" transform="rotate(-12 88 74)" />
      <circle cx="26" cy="106" r="6" fill={HUID[soort].kleur} stroke={HUID[soort].rand} strokeWidth="1.5" />
      <circle cx="94" cy="106" r="6" fill={HUID[soort].kleur} stroke={HUID[soort].rand} strokeWidth="1.5" />
      {/* Lijf */}
      <rect x="38" y="68" width="44" height="42" rx="14" fill={pak.pak} stroke={pak.rand} strokeWidth="2.5" />
      <rect x="48" y="80" width="14" height="10" rx="3" fill="#FFFFFF" opacity="0.55" />
      {sterrenstof && (
        <g fill="#FFE45C">
          <circle cx="46" cy="98" r="1.4" />
          <circle cx="74" cy="76" r="1.2" />
          <circle cx="56" cy="104" r="1" />
          <circle cx="78" cy="100" r="1.4" />
          <circle cx="44" cy="76" r="1" />
        </g>
      )}
      {aan.badge && <Badge id={aan.badge} />}
      <Hoofd soort={soort} />
      {aan.hoofd && <HoofdSpul id={aan.hoofd} soort={soort} />}
      {aan.maatje && <Maatje id={aan.maatje} />}
    </svg>
  )
}

/** Een los spul als plaatje, voor de route en de kast: getekend op een kaal poppetje of alleen het spul. */
export function SpulTekening({ spulId, slot, grootte = 56 }: { spulId: string; slot: Slot; grootte?: number }) {
  return <PoppetjeTekening poppetjeId="nova" aan={{ [slot]: spulId }} grootte={grootte} label="" />
}
