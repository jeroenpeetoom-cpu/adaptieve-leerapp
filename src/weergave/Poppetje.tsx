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
  'pak-blauw': { pak: '#2F7BEA', rand: '#1C4FA0' },
  'pak-roze': { pak: '#F472B6', rand: '#B83E80' },
  'pak-zilver': { pak: '#C8D0DC', rand: '#7E8796' },
  'pak-turkoois': { pak: '#14B8A6', rand: '#0D7D71' },
  'pak-lava': { pak: 'url(#lava)', rand: '#8A1F0A' },
  'pak-ijs': { pak: '#BFE8FF', rand: '#5AA7D0' },
  'pak-melkweg': { pak: 'url(#melkweg)', rand: '#2A1660' },
  'pak-vuur': { pak: '#E5484D', rand: '#8A1F0A' },
  'pak-vuur-blauw': { pak: '#2F5BEA', rand: '#162E7A' },
}

/** Vlammenkleuren voor de reeksspullen: oranje, of blauw voor de varianten. */
const vlamkleur = (id: string) => (id.endsWith('-blauw') ? { buiten: '#2FD3FF', binnen: '#E0F7FF', rand: '#1C6FA0' } : { buiten: '#F59E0B', binnen: '#FFE45C', rand: '#B4520A' })

function Vlam({ x, y, h, id }: { x: number; y: number; h: number; id: string }) {
  const k = vlamkleur(id)
  const b = h * 0.55
  return (
    <g>
      <path d={`M${x} ${y - h} Q${x + b} ${y - h * 0.4} ${x + b * 0.7} ${y} Q${x} ${y + h * 0.15} ${x - b * 0.7} ${y} Q${x - b} ${y - h * 0.4} ${x} ${y - h} Z`} fill={k.buiten} stroke={k.rand} strokeWidth="1" strokeLinejoin="round" />
      <path d={`M${x} ${y - h * 0.55} Q${x + b * 0.45} ${y - h * 0.2} ${x + b * 0.3} ${y - h * 0.02} Q${x} ${y + h * 0.05} ${x - b * 0.3} ${y - h * 0.02} Q${x - b * 0.45} ${y - h * 0.2} ${x} ${y - h * 0.55} Z`} fill={k.binnen} />
    </g>
  )
}

const HUID: Record<PoppetjeSoort, { kleur: string; rand: string }> = {
  astronaut: { kleur: '#F6D2B4', rand: '#C99A78' },
  robot: { kleur: '#B8C4D6', rand: '#6E7D96' },
  alien: { kleur: '#8EDB7A', rand: '#4E9A3E' },
  kat: { kleur: '#F2A65A', rand: '#B86E2A' },
  draak: { kleur: '#5CC8B8', rand: '#2F8A7C' },
  pinguin: { kleur: '#2A3147', rand: '#121828' },
  beer: { kleur: '#A8703F', rand: '#6E4521' },
  vos: { kleur: '#F07B2E', rand: '#A84D12' },
  uil: { kleur: '#9C7A54', rand: '#5E4527' },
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
    case 'pinguin':
      return (
        <g>
          <ellipse cx="60" cy="44" rx="25" ry="24" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          <path d="M42 50 Q42 30 60 34 Q78 30 78 50 Q78 64 60 64 Q42 64 42 50 Z" fill="#FFFFFF" />
          {ogen}
          <path d="M54 52 L66 52 L60 60 Z" fill="#F59E0B" stroke="#B4720A" strokeWidth="1.2" strokeLinejoin="round" />
        </g>
      )
    case 'beer':
      return (
        <g>
          <circle cx="40" cy="24" r="9" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          <circle cx="80" cy="24" r="9" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          <circle cx="40" cy="24" r="4" fill="#E0B48A" />
          <circle cx="80" cy="24" r="4" fill="#E0B48A" />
          <circle cx="60" cy="44" r="24" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          <ellipse cx="60" cy="55" rx="11" ry="8" fill="#E0B48A" />
          <ellipse cx="60" cy="51" rx="4" ry="3" fill="#1B2233" />
          {ogen}
          <path d="M56 58 Q60 61 64 58" fill="none" stroke="#1B2233" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )
    case 'vos':
      return (
        <g>
          <path d="M38 34 L36 10 L54 24 Z" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M82 34 L84 10 L66 24 Z" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M40 18 L41 28 L48 25 Z M80 18 L79 28 L72 25 Z" fill="#2A3147" />
          <circle cx="60" cy="44" r="24" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          <path d="M37 48 Q48 50 60 66 Q72 50 83 48 Q80 66 60 68 Q40 66 37 48 Z" fill="#FFFFFF" />
          {ogen}
          <ellipse cx="60" cy="57" rx="3.5" ry="2.5" fill="#1B2233" />
        </g>
      )
    case 'uil':
      return (
        <g>
          <path d="M40 30 L36 14 L50 24 Z M80 30 L84 14 L70 24 Z" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="60" cy="44" r="25" fill={h.kleur} stroke={h.rand} strokeWidth="2.5" />
          <circle cx="50" cy="44" r="9" fill="#F4E3C1" stroke={h.rand} strokeWidth="1.5" />
          <circle cx="70" cy="44" r="9" fill="#F4E3C1" stroke={h.rand} strokeWidth="1.5" />
          <circle cx="50" cy="44" r="4.5" fill="#1B2233" />
          <circle cx="70" cy="44" r="4.5" fill="#1B2233" />
          <circle cx="51.4" cy="42.6" r="1.4" fill="#fff" />
          <circle cx="71.4" cy="42.6" r="1.4" fill="#fff" />
          <path d="M56 52 L64 52 L60 60 Z" fill="#F59E0B" stroke="#B4720A" strokeWidth="1.2" strokeLinejoin="round" />
        </g>
      )
  }
}

/** Spullen voor op het hoofd. */
function HoofdSpul({ id, soort }: { id: string; soort: PoppetjeSoort }) {
  const top = soort === 'robot' ? 20 : soort === 'astronaut' ? 19 : 21
  switch (id) {
    case 'hoofd-pet':
    case 'hoofd-pet-rood': {
      const [k, r] = id === 'hoofd-pet' ? ['#2F5BEA', '#1C3A9E'] : ['#E5484D', '#A8282D']
      return (
        <g>
          <path d={`M38 ${top + 10} Q60 ${top - 12} 82 ${top + 10} Z`} fill={k} stroke={r} strokeWidth="2" />
          <path d={`M76 ${top + 9} L96 ${top + 13} Q90 ${top + 6} 80 ${top + 5} Z`} fill={k} stroke={r} strokeWidth="2" strokeLinejoin="round" />
        </g>
      )
    }
    case 'hoofd-koptelefoon':
    case 'hoofd-koptelefoon-groen': {
      const k = id === 'hoofd-koptelefoon' ? '#E5484D' : '#3DB26B'
      return (
        <g>
          <path d="M33 46 Q33 14 60 14 Q87 14 87 46" fill="none" stroke="#2A3147" strokeWidth="4" />
          <rect x="27" y="38" width="11" height="18" rx="5" fill={k} stroke="#2A3147" strokeWidth="2" />
          <rect x="82" y="38" width="11" height="18" rx="5" fill={k} stroke="#2A3147" strokeWidth="2" />
        </g>
      )
    }
    case 'hoofd-vlammenpet':
    case 'hoofd-vlammenpet-blauw': {
      const [k, r] = id === 'hoofd-vlammenpet' ? ['#E5484D', '#F4C430'] : ['#2F5BEA', '#9EE6FF']
      return (
        <g>
          <path d={`M38 ${top + 10} Q60 ${top - 12} 82 ${top + 10} Z`} fill={k} stroke={r} strokeWidth="2" />
          <path d={`M76 ${top + 9} L96 ${top + 13} Q90 ${top + 6} 80 ${top + 5} Z`} fill={k} stroke={r} strokeWidth="2" strokeLinejoin="round" />
          <Vlam x={60} y={top + 7} h={13} id={id} />
        </g>
      )
    }
    case 'hoofd-piratenhoed':
      return (
        <g>
          <path d={`M28 ${top + 10} L36 ${top - 14} Q60 ${top - 4} 84 ${top - 14} L92 ${top + 10} Q60 ${top + 2} 28 ${top + 10} Z`} fill="#3A2A20" stroke="#C9A25E" strokeWidth="2" strokeLinejoin="round" />
          <path d={`M34 ${top + 5} Q60 ${top - 3} 86 ${top + 5}`} fill="none" stroke="#F4C430" strokeWidth="2.5" />
          <circle cx="60" cy={top - 5} r="4" fill="#F4C430" stroke="#B38B12" strokeWidth="1" />
        </g>
      )
    case 'hoofd-tovenaarshoed':
      return (
        <g>
          <path d={`M40 ${top + 8} L62 ${top - 34} L80 ${top + 8} Z`} fill="#3B3FB8" stroke="#22257A" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="60" cy={top + 8} rx="28" ry="5" fill="#3B3FB8" stroke="#22257A" strokeWidth="2" />
          <Ster x={60} y={top - 10} r={4.5} kleur="#FFE45C" />
          <Ster x={68} y={top - 2} r={3} kleur="#FFE45C" />
        </g>
      )
    case 'hoofd-cowboyhoed':
      return (
        <g>
          <path d={`M46 ${top + 6} Q46 ${top - 16} 60 ${top - 12} Q74 ${top - 16} 74 ${top + 6} Z`} fill="#B07A44" stroke="#6E4521" strokeWidth="2" />
          <path d={`M28 ${top + 4} Q60 ${top + 16} 92 ${top + 4} Q60 ${top + 10} 28 ${top + 4} Z`} fill="#B07A44" stroke="#6E4521" strokeWidth="2" strokeLinejoin="round" />
          <rect x="46" y={top + 1} width="28" height="4" fill="#6E4521" />
        </g>
      )
    case 'hoofd-vikinghelm':
      return (
        <g>
          <path d={`M36 ${top + 8} Q36 ${top - 14} 60 ${top - 14} Q84 ${top - 14} 84 ${top + 8} Z`} fill="#AEB7C4" stroke="#6E7D96" strokeWidth="2" />
          <path d={`M37 ${top + 2} Q24 ${top - 4} 26 ${top - 20} Q32 ${top - 8} 40 ${top - 6} Z`} fill="#F4E3C1" stroke="#B89B6E" strokeWidth="1.8" strokeLinejoin="round" />
          <path d={`M83 ${top + 2} Q96 ${top - 4} 94 ${top - 20} Q88 ${top - 8} 80 ${top - 6} Z`} fill="#F4E3C1" stroke="#B89B6E" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="58" y={top - 14} width="4" height="22" fill="#6E7D96" />
        </g>
      )
    case 'hoofd-antennes':
      return (
        <g>
          <path d={`M36 ${top + 10} Q60 ${top - 8} 84 ${top + 10}`} fill="none" stroke="#8B5CF6" strokeWidth="4" strokeLinecap="round" />
          <path d={`M48 ${top + 2} Q42 ${top - 10} 46 ${top - 18} M72 ${top + 2} Q78 ${top - 10} 74 ${top - 18}`} fill="none" stroke="#2A3147" strokeWidth="2.2" />
          <circle cx="46" cy={top - 20} r="4.5" fill="#3DB26B" stroke="#23804A" strokeWidth="1.5" />
          <circle cx="74" cy={top - 20} r="4.5" fill="#F472B6" stroke="#B83E80" strokeWidth="1.5" />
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
    case 'hoofd-muts-rood': {
      const [k, r] = id === 'hoofd-muts' ? ['#3DB26B', '#23804A'] : ['#E5484D', '#A8282D']
      return (
        <g>
          <path d={`M37 ${top + 12} Q38 ${top - 14} 60 ${top - 14} Q82 ${top - 14} 83 ${top + 12} Z`} fill={k} stroke={r} strokeWidth="2" />
          <rect x="35" y={top + 6} width="50" height="9" rx="4.5" fill="#F4F7FC" stroke={r} strokeWidth="2" />
          <circle cx="60" cy={top - 16} r="6" fill="#F4F7FC" stroke={r} strokeWidth="2" />
        </g>
      )
    }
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
    case 'rug-rugzak-blauw': {
      const [k, r] = id === 'rug-rugzak' ? ['#F59E0B', '#B4720A'] : ['#2F7BEA', '#1C4FA0']
      return <rect x="34" y="72" width="52" height="38" rx="10" fill={k} stroke={r} strokeWidth="2" />
    }
    case 'rug-cape':
    case 'rug-cape-blauw':
    case 'rug-cape-goud':
    case 'rug-regenboog': {
      const [k, r] = {
        'rug-cape': ['#E5484D', '#A8282D'],
        'rug-cape-blauw': ['#2F7BEA', '#1C4FA0'],
        'rug-cape-goud': ['#F4C430', '#B38B12'],
        'rug-regenboog': ['url(#regenboog)', '#7A4FD0'],
      }[id]!
      return <path d="M40 70 L80 70 L94 130 Q60 138 26 130 Z" fill={k} stroke={r} strokeWidth="2" strokeLinejoin="round" />
    }
    case 'rug-jetpack':
    case 'rug-jetpack-goud': {
      const [k, r] = id === 'rug-jetpack' ? ['#B8C4D6', '#6E7D96'] : ['#F4C430', '#B38B12']
      return (
        <g>
          <rect x="28" y="70" width="16" height="36" rx="6" fill={k} stroke={r} strokeWidth="2" />
          <rect x="76" y="70" width="16" height="36" rx="6" fill={k} stroke={r} strokeWidth="2" />
          <path d="M31 106 Q36 122 41 106 Z M79 106 Q84 122 89 106 Z" fill="#F59E0B" />
        </g>
      )
    }
    case 'rug-vleugels':
    case 'rug-vleugels-goud': {
      const [k, r] = id === 'rug-vleugels' ? ['#FFFFFF', '#8A99B3'] : ['#F4C430', '#B38B12']
      return (
        <g fill={k} stroke={r} strokeWidth="2" strokeLinejoin="round">
          <path d="M42 80 Q14 58 6 78 Q16 84 10 96 Q26 96 42 92 Z" />
          <path d="M78 80 Q106 58 114 78 Q104 84 110 96 Q94 96 78 92 Z" />
        </g>
      )
    }
    case 'rug-octoarmen':
      return (
        <g fill="none" stroke="#8B5CF6" strokeWidth="6" strokeLinecap="round">
          <path d="M40 76 Q20 62 10 70 Q4 76 12 80" />
          <path d="M40 86 Q16 84 8 96 Q6 104 14 102" />
          <path d="M40 96 Q24 106 20 120 Q20 128 28 124" />
          <path d="M44 104 Q36 120 38 132" />
          <path d="M80 76 Q100 62 110 70 Q116 76 108 80" />
          <path d="M80 86 Q104 84 112 96 Q114 104 106 102" />
          <path d="M80 96 Q96 106 100 120 Q100 128 92 124" />
          <path d="M76 104 Q84 120 82 132" />
          <g stroke="#E9D5FF" strokeWidth="1.6" strokeDasharray="0.1 5">
            <path d="M38 77 Q20 64 11 71" />
            <path d="M82 77 Q100 64 109 71" />
            <path d="M38 87 Q17 86 10 96" />
            <path d="M82 87 Q103 86 110 96" />
          </g>
        </g>
      )
    case 'rug-vlammencape':
    case 'rug-vlammencape-blauw': {
      const k = vlamkleur(id)
      return (
        <g>
          <path d="M40 70 L80 70 L94 122 L86 134 L78 124 L70 136 L60 126 L50 136 L42 124 L34 134 L26 122 Z" fill={k.buiten} stroke={k.rand} strokeWidth="2" strokeLinejoin="round" />
          <path d="M44 74 L76 74 L86 118 L34 118 Z" fill={id.endsWith('-blauw') ? '#2F5BEA' : '#E5484D'} />
        </g>
      )
    }
    case 'rug-drakenvleugels':
      return (
        <g fill="#3DB26B" stroke="#23804A" strokeWidth="2" strokeLinejoin="round">
          <path d="M42 78 L8 60 L14 74 L4 82 L16 86 L10 98 L42 92 Z" />
          <path d="M78 78 L112 60 L106 74 L116 82 L104 86 L110 98 L78 92 Z" />
        </g>
      )
    case 'rug-zonnepanelen':
      return (
        <g stroke="#6E7D96" strokeWidth="2">
          <line x1="40" y1="84" x2="20" y2="84" />
          <line x1="80" y1="84" x2="100" y2="84" />
          <rect x="2" y="72" width="20" height="26" rx="2" fill="#2F5BEA" />
          <rect x="98" y="72" width="20" height="26" rx="2" fill="#2F5BEA" />
          <path d="M2 85 H22 M12 72 V98 M98 85 H118 M108 72 V98" stroke="#9EC1FF" strokeWidth="1" />
        </g>
      )
    case 'rug-skateboard':
      return (
        <g transform="rotate(-12 18 92)">
          <rect x="10" y="52" width="14" height="78" rx="7" fill="#8B5CF6" stroke="#5B36B8" strokeWidth="2" />
          <path d="M14 62 L20 70 M14 108 L20 116" stroke="#F4C430" strokeWidth="2" />
          <circle cx="7" cy="62" r="4" fill="#F4C430" stroke="#B38B12" strokeWidth="1.5" />
          <circle cx="7" cy="120" r="4" fill="#F4C430" stroke="#B38B12" strokeWidth="1.5" />
        </g>
      )
    case 'rug-gitaar':
      return (
        <g>
          <path d="M24 98 L46 54" stroke="#6E4521" strokeWidth="6" strokeLinecap="round" />
          <rect x="41" y="44" width="12" height="9" rx="2" fill="#2A3147" transform="rotate(27 47 48)" />
          <path d="M22 86 Q8 84 8 98 Q4 110 14 118 Q22 124 30 118 Q38 110 32 100 Q34 88 22 86 Z" fill="#E5484D" stroke="#A8282D" strokeWidth="2" />
          <circle cx="20" cy="104" r="3.5" fill="#2A3147" />
        </g>
      )
    case 'rug-ballonnen':
      return (
        <g>
          <path d="M36 80 L22 34 M84 80 L98 30 M60 70 L62 18" stroke="#8A99B3" strokeWidth="1.2" />
          <ellipse cx="22" cy="26" rx="9" ry="11" fill="#E5484D" />
          <ellipse cx="98" cy="22" rx="9" ry="11" fill="#2F7BEA" />
          <ellipse cx="62" cy="10" rx="8" ry="10" fill="#F4C430" />
        </g>
      )
    case 'rug-komeetstaart':
      return <path d="M40 72 Q10 100 2 138 Q30 120 50 104 Q60 124 70 138 Q72 108 80 72 Z" fill="url(#melkweg)" stroke="#6E48D8" strokeWidth="2" strokeLinejoin="round" />
    default:
      return null
  }
}

function Badge({ id }: { id: string }) {
  const x = 69
  const y = 88
  switch (id) {
    case 'badge-ster':
    case 'badge-ster-zilver':
      return <Ster x={x} y={y} r={6.5} kleur={id === 'badge-ster' ? '#F4C430' : '#DDE3EC'} />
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
    case 'badge-hart-paars':
      return <path d={`M${x} ${y + 6} C${x - 9} ${y} ${x - 6} ${y - 7} ${x} ${y - 3} C${x + 6} ${y - 7} ${x + 9} ${y} ${x} ${y + 6} Z`} fill={id === 'badge-hart' ? '#E5484D' : '#8B5CF6'} />
    case 'badge-keerkampioen':
    case 'badge-deelkampioen':
      return (
        <g>
          <path d={`M${x - 5} ${y - 10} L${x - 1} ${y - 2} M${x + 5} ${y - 10} L${x + 1} ${y - 2}`} stroke={id === 'badge-keerkampioen' ? '#E5484D' : '#2F7BEA'} strokeWidth="3" />
          <circle cx={x} cy={y + 3} r="7" fill="#F4C430" stroke="#B38B12" strokeWidth="1.4" />
          {id === 'badge-keerkampioen' ? (
            <path d={`M${x - 3} ${y} L${x + 3} ${y + 6} M${x + 3} ${y} L${x - 3} ${y + 6}`} stroke="#7A5A06" strokeWidth="1.6" strokeLinecap="round" />
          ) : (
            <g fill="#7A5A06">
              <rect x={x - 3.5} y={y + 2.3} width="7" height="1.4" rx="0.7" />
              <circle cx={x} cy={y - 0.2} r="1.1" />
              <circle cx={x} cy={y + 6.2} r="1.1" />
            </g>
          )}
        </g>
      )
    case 'badge-vlam':
    case 'badge-vlam-blauw':
      return <Vlam x={x} y={y + 7} h={15} id={id} />
    case 'badge-raket':
      return (
        <g>
          <path d={`M${x} ${y - 8} Q${x + 5} ${y - 3} ${x + 4} ${y + 4} L${x - 4} ${y + 4} Q${x - 5} ${y - 3} ${x} ${y - 8} Z`} fill="#F4F7FC" stroke="#8A99B3" strokeWidth="1" />
          <circle cx={x} cy={y - 2} r="1.6" fill="#2FD3FF" />
          <path d={`M${x - 2} ${y + 4} L${x} ${y + 9} L${x + 2} ${y + 4} Z`} fill="#F59E0B" />
        </g>
      )
    case 'badge-maan':
      return <path d={`M${x + 2} ${y - 7} A7 7 0 1 0 ${x + 2} ${y + 7} A5.5 5.5 0 1 1 ${x + 2} ${y - 7} Z`} fill="#FFE9A0" stroke="#C9A93A" strokeWidth="1" />
    case 'badge-zon':
      return (
        <g>
          <circle cx={x} cy={y} r="8" fill="none" stroke="#F59E0B" strokeWidth="2" strokeDasharray="2 2.2" />
          <circle cx={x} cy={y} r="4.5" fill="#F4C430" />
        </g>
      )
    case 'badge-medaille':
      return (
        <g>
          <path d={`M${x - 4} ${y - 9} L${x} ${y - 2} L${x + 4} ${y - 9}`} fill="none" stroke="#2F7BEA" strokeWidth="2.5" />
          <circle cx={x} cy={y + 2} r="5" fill="#F4C430" stroke="#B38B12" strokeWidth="1.2" />
        </g>
      )
    case 'badge-boek':
      return (
        <g>
          <path d={`M${x - 7} ${y - 4} Q${x - 3} ${y - 6} ${x} ${y - 3} Q${x + 3} ${y - 6} ${x + 7} ${y - 4} L${x + 7} ${y + 5} Q${x + 3} ${y + 3} ${x} ${y + 6} Q${x - 3} ${y + 3} ${x - 7} ${y + 5} Z`} fill="#FFFFFF" stroke="#2F5BEA" strokeWidth="1.3" strokeLinejoin="round" />
          <line x1={x} y1={y - 3} x2={x} y2={y + 6} stroke="#2F5BEA" strokeWidth="1" />
        </g>
      )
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
    case 'maatje-ufo-goud':
      return (
        <g transform="translate(100 118)">
          <ellipse cx="0" cy="-4" rx="6" ry="6" fill="#7FE7FF" stroke="#2A8FB0" strokeWidth="1.5" />
          <ellipse cx="0" cy="2" rx="14" ry="5" fill={id === 'maatje-ufo' ? '#B8C4D6' : '#F4C430'} stroke={id === 'maatje-ufo' ? '#6E7D96' : '#B38B12'} strokeWidth="1.5" />
          <circle cx="-7" cy="2" r="1.5" fill="#F4C430" />
          <circle cx="0" cy="3" r="1.5" fill="#F4C430" />
          <circle cx="7" cy="2" r="1.5" fill="#F4C430" />
        </g>
      )
    case 'maatje-robothond':
    case 'maatje-robothond-goud': {
      const [k, r] = id === 'maatje-robothond' ? ['#B8C4D6', '#6E7D96'] : ['#F4C430', '#B38B12']
      return (
        <g transform="translate(100 124)" stroke={r} strokeWidth="1.5">
          <rect x="-10" y="-6" width="18" height="10" rx="4" fill={k} />
          <rect x="4" y="-14" width="10" height="9" rx="3" fill={k} />
          <circle cx="11" cy="-10" r="1.3" fill="#2FD3FF" stroke="none" />
          <path d="M-8 4 L-8 10 M5 4 L5 10" />
          <path d="M-10 -4 L-15 -10" />
        </g>
      )
    }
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
    case 'maatje-zevenster': {
      const punten = Array.from({ length: 14 }, (_, i) => {
        const hoek = (Math.PI / 7) * i - Math.PI / 2
        const straal = i % 2 === 0 ? 13 : 6
        return `${(straal * Math.cos(hoek)).toFixed(1)},${(straal * Math.sin(hoek)).toFixed(1)}`
      }).join(' ')
      return (
        <g transform="translate(103 120)">
          <circle r="15" fill="#C9B6FF" opacity="0.35" />
          <polygon points={punten} fill="#FFE45C" stroke="#8B5CF6" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="-2.5" cy="-1" r="1.1" fill="#1B2233" />
          <circle cx="2.5" cy="-1" r="1.1" fill="#1B2233" />
          <path d="M-2.5 2.5 Q0 4.5 2.5 2.5" fill="none" stroke="#1B2233" strokeWidth="1" />
          <text x="0" y="-15" textAnchor="middle" fontSize="7" fontWeight="700" fill="#FFE45C">7</text>
        </g>
      )
    }
    case 'maatje-vuurvogel':
    case 'maatje-vuurvogel-blauw': {
      const k = vlamkleur(id)
      return (
        <g transform="translate(100 116) scale(1.45)">
          <path d="M-4 4 Q-10 14 -16 16 Q-8 16 -2 8 Z M0 5 Q-2 16 -8 20 Q2 16 3 7 Z" fill={k.buiten} stroke={k.rand} strokeWidth="1" />
          <path d="M-2 -2 Q-14 -14 -18 -6 Q-10 -4 -4 2 Z M2 -2 Q14 -14 18 -6 Q10 -4 4 2 Z" fill={k.buiten} stroke={k.rand} strokeWidth="1" strokeLinejoin="round" />
          <ellipse cx="0" cy="0" rx="5" ry="7" fill={k.binnen} stroke={k.rand} strokeWidth="1.2" />
          <circle cx="0" cy="-8" r="4" fill={k.buiten} stroke={k.rand} strokeWidth="1.2" />
          <path d="M3 -8 L7 -7 L3 -6 Z" fill="#F4C430" />
          <circle cx="1" cy="-9" r="0.9" fill="#1B2233" />
        </g>
      )
    }
    case 'maatje-satelliet':
      return (
        <g transform="translate(102 120) rotate(-20)">
          <rect x="-4" y="-5" width="8" height="10" rx="2" fill="#F4C430" stroke="#B38B12" strokeWidth="1.2" />
          <rect x="-17" y="-3" width="12" height="6" fill="#2F5BEA" stroke="#1C3A9E" strokeWidth="1" />
          <rect x="5" y="-3" width="12" height="6" fill="#2F5BEA" stroke="#1C3A9E" strokeWidth="1" />
          <line x1="0" y1="-5" x2="0" y2="-11" stroke="#6E7D96" strokeWidth="1.2" />
          <circle cx="0" cy="-12" r="1.6" fill="#E5484D" />
        </g>
      )
    case 'maatje-planeet':
      return (
        <g transform="translate(102 122)">
          <circle r="8" fill="#F59E0B" stroke="#B4720A" strokeWidth="1.2" />
          <ellipse rx="15" ry="4" fill="none" stroke="#8B5CF6" strokeWidth="2" transform="rotate(-15)" />
        </g>
      )
    case 'maatje-drone':
      return (
        <g transform="translate(100 120)" stroke="#2A3147" strokeWidth="1.2">
          <rect x="-6" y="-3" width="12" height="7" rx="2" fill="#E5484D" />
          <path d="M-6 -1 L-13 -5 M6 -1 L13 -5" />
          <ellipse cx="-13" cy="-6" rx="6" ry="1.5" fill="#B8C4D6" />
          <ellipse cx="13" cy="-6" rx="6" ry="1.5" fill="#B8C4D6" />
          <circle cx="0" cy="1" r="1.5" fill="#2FD3FF" stroke="none" />
        </g>
      )
    case 'maatje-vis':
      return (
        <g transform="translate(102 120)">
          <circle r="12" fill="#BFE8FF" opacity="0.6" stroke="#5AA7D0" strokeWidth="1.5" />
          <ellipse cx="-1" cy="1" rx="5" ry="3.5" fill="#F59E0B" />
          <path d="M3 1 L8 -3 L8 5 Z" fill="#F59E0B" />
          <circle cx="-3" cy="0" r="0.9" fill="#1B2233" />
        </g>
      )
    case 'maatje-sterretje':
      return (
        <g>
          <Ster x={104} y={122} r={10} kleur="#FFE45C" />
          <circle cx="101" cy="122" r="1" fill="#1B2233" />
          <circle cx="107" cy="122" r="1" fill="#1B2233" />
        </g>
      )
    case 'maatje-zon':
      return (
        <g transform="translate(102 120)">
          <circle r="13" fill="#F4C430" opacity="0.35" />
          <circle r="8" fill="#F59E0B" stroke="#B4720A" strokeWidth="1.2" />
          <path d="M-3 1 Q0 4 3 1" fill="none" stroke="#1B2233" strokeWidth="1.2" />
          <circle cx="-3" cy="-2" r="1" fill="#1B2233" />
          <circle cx="3" cy="-2" r="1" fill="#1B2233" />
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
  const sterrenstof = aan.pak === 'pak-sterrenstof' || aan.pak === 'pak-melkweg'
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
        <linearGradient id="lava" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFB020" />
          <stop offset="0.5" stopColor="#F0531C" />
          <stop offset="1" stopColor="#8A1F0A" />
        </linearGradient>
        <linearGradient id="melkweg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2A1660" />
          <stop offset="0.5" stopColor="#6E48D8" />
          <stop offset="1" stopColor="#1E2A6B" />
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
      {(aan.pak === 'pak-vuur' || aan.pak === 'pak-vuur-blauw') && (
        <g>
          <Vlam x={46} y={110} h={14} id={aan.pak} />
          <Vlam x={60} y={110} h={18} id={aan.pak} />
          <Vlam x={74} y={110} h={14} id={aan.pak} />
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
