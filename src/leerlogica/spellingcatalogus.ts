// Spelling (spec .scratch/spelling): de vaardigheden en hun woordenbank. Elke vaardigheid heeft een korte uitleg,
// een denkstap om voor te doen, voorkennis, een inhoudsgebied uit de SLO-leerstoflijn en een band. De woordenbank
// heeft per vaardigheid oefenwoorden, nieuwe woorden (alleen voor transfer, nooit in de oefening) en
// contrastwoorden (een woord dat anders werkt, om te leren kiezen).
//
// De woorden zijn door de app-maker opgesteld en moeten door een volwassene worden nagelopen (zie
// .scratch/spelling/woordenbank.md).

export type Inhoudsgebied = 'klank en teken' | 'orthografische patronen' | 'woordbouw' | 'vaste woordspelling' | 'werkwoordspelling'

/** Globale band, als standaardaanbod; geen harde grens (spec spelling). */
export type Band = 'groep 4-5' | 'groep 5-6' | 'groep 6-8'

export type Itemsoort = 'oefen' | 'nieuw' | 'contrast'

export interface Woorditem {
  /** Wat de leerling schrijft. Bij werkwoordspelling één woord uit de zin. */
  woord: string
  /** Een korte zin met het woord, om voor te lezen en voor transfer naar zinnen. */
  zin: string
  /** De aanwijzing bij dit woord, in de taal van de denkstap (bijv. "honden"). */
  hulp: string
  soort: Itemsoort
}

export interface Vaardigheid {
  id: string
  naam: string
  /** Kindvriendelijk leerdoel: "Ik leer …". */
  doel: string
  /** Eén korte uitleg. */
  uitleg: string
  /** Hardop voordoen met het eerste oefenwoord. */
  voordoen: string
  /** De vraag bij de aanwijzing, zodat het kind de denkstap zelf zet. */
  hulpvraag: string
  /** De denkstap in een paar woorden, voor de reflectievraag ("Welke aanwijzing hielp?"). */
  denkstap: string
  gebied: Inhoudsgebied
  band: Band
  /** Vaardigheden die eerst moeten lukken. */
  voorkennis: string[]
  /** Een volgorde binnen de route: lager eerst, als er meer in beeld zijn. */
  volgorde: number
  woorden: Woorditem[]
}

const o = (woord: string, hulp: string, zin: string): Woorditem => ({ woord, hulp, zin, soort: 'oefen' })
const n = (woord: string, hulp: string, zin: string): Woorditem => ({ woord, hulp, zin, soort: 'nieuw' })
const c = (woord: string, hulp: string, zin: string): Woorditem => ({ woord, hulp, zin, soort: 'contrast' })

export const VAARDIGHEDEN: Vaardigheid[] = [
  {
    id: 'klank-teken',
    naam: 'Elke klank horen',
    doel: 'Ik leer elke klank horen en in de goede volgorde opschrijven.',
    uitleg:
      'Zeg het woord langzaam en schrijf elke klank die je hoort, van voor naar achter. Let op: een klank is niet altijd één letter (ng, ui), en soms klinkt een letter anders, zoals de d aan het eind van hond. Daar leer je later een regel voor.',
    voordoen: 'Ik zeg plant heel langzaam: p-l-a-n-t. Vijf klanken, dus vijf letters.',
    hulpvraag: 'Zeg het woord heel langzaam. Welke klanken hoor je?',
    denkstap: 'Het woord heel langzaam zeggen',
    gebied: 'klank en teken',
    band: 'groep 4-5',
    voorkennis: [],
    volgorde: 1,
    woorden: [
      o('plant', 'p-l-a-n-t', 'De plant staat in de zon.'),
      o('sprong', 's-p-r-o-ng: ng is één klank', 'Hij maakte een hoge sprong.'),
      o('kist', 'k-i-s-t', 'De schat zit in een kist.'),
      o('storm', 's-t-o-r-m', 'Er komt een storm aan.'),
      o('herfst', 'h-e-r-f-s-t', 'In de herfst vallen de blaadjes.'),
      o('spons', 's-p-o-n-s', 'Maak de tafel schoon met een spons.'),
      o('kwast', 'k-w-a-s-t', 'Ik verf met een kwast.'),
      n('kramp', 'k-r-a-m-p', 'Ik heb kramp in mijn been.'),
      n('sprint', 's-p-r-i-n-t', 'Hij wint de sprint.'),
      n('struik', 's-t-r-ui-k: ui is één klank', 'De bal ligt in de struik.'),
    ],
  },
  {
    id: 'lang-enkel',
    naam: 'Lange klank aan het eind van een klankgroep',
    doel: 'Ik leer wanneer ik één letter schrijf voor een lange klank.',
    uitleg: 'Hak het woord in klankgroepen. Hoor je aan het eind van een klankgroep een lange aa, ee, oo of uu? Dan schrijf je één letter.',
    voordoen: 'Ik hak bomen in stukjes: bo-men. Na bo hoor ik een lange oo aan het eind. Dus één o: bomen.',
    hulpvraag: 'Hak het woord in klankgroepen. Hoe klinkt het eind van de eerste klankgroep?',
    denkstap: 'In klankgroepen hakken',
    gebied: 'orthografische patronen',
    band: 'groep 4-5',
    voorkennis: [],
    volgorde: 2,
    woorden: [
      o('bomen', 'bo-men', 'In het bos staan hoge bomen.'),
      o('lopen', 'lo-pen', 'We gaan naar school lopen.'),
      o('maken', 'ma-ken', 'Ik wil een tekening maken.'),
      o('rozen', 'ro-zen', 'Oma krijgt rode rozen.'),
      o('buren', 'bu-ren', 'Onze buren hebben een hond.'),
      o('kopen', 'ko-pen', 'Mama gaat brood kopen.'),
      o('tafel', 'ta-fel', 'Het bord staat op tafel.'),
      n('regen', 're-gen', 'Na de regen is alles nat.'),
      n('slapen', 'sla-pen', 'De baby gaat slapen.'),
      n('boten', 'bo-ten', 'In de haven liggen boten.'),
      n('muren', 'mu-ren', 'De muren zijn wit.'),
      c('bommen', 'bom-men: korte o, dus mm', 'In de film vallen bommen.'),
      c('botten', 'bot-ten: korte o, dus tt', 'De hond knaagt op botten.'),
    ],
  },
  {
    id: 'kort-dubbel',
    naam: 'Korte klank: medeklinker verdubbelen',
    doel: 'Ik leer wanneer ik een medeklinker dubbel schrijf.',
    uitleg: 'Hak het woord in klankgroepen. Hoor je een korte a, e, i, o of u en hoor je daarna maar één medeklinker? Dan schrijf je die medeklinker dubbel.',
    voordoen: 'Ik hak katten in stukjes: kat-ten. Ik hoor een korte a en daarna één t. Dus dubbel: katten.',
    hulpvraag: 'Hak het woord in klankgroepen. Is de klank in de eerste klankgroep kort of lang?',
    denkstap: 'In klankgroepen hakken',
    gebied: 'orthografische patronen',
    band: 'groep 4-5',
    voorkennis: [],
    volgorde: 3,
    woorden: [
      o('katten', 'kat-ten', 'De katten slapen op de bank.'),
      o('bommen', 'bom-men', 'In de film vallen bommen.'),
      o('zakken', 'zak-ken', 'Hij draagt twee zakken.'),
      o('pennen', 'pen-nen', 'In mijn etui zitten pennen.'),
      o('ballen', 'bal-len', 'We hebben drie ballen.'),
      o('kippen', 'kip-pen', 'De kippen leggen eieren.'),
      o('bussen', 'bus-sen', 'Er rijden twee bussen.'),
      n('petten', 'pet-ten', 'De jongens dragen petten.'),
      n('mussen', 'mus-sen', 'In de tuin zitten mussen.'),
      n('bakken', 'bak-ken', 'Wij gaan koekjes bakken.'),
      n('ridders', 'rid-ders', 'De ridders wonen in een kasteel.'),
      c('bomen', 'bo-men: lange oo, dus één o en één m', 'In het bos staan hoge bomen.'),
      c('boten', 'bo-ten: lange oo, dus één o en één t', 'In de haven liggen boten.'),
    ],
  },
  {
    id: 'verlengen',
    naam: 'Verlengen: d of t, b of p',
    doel: 'Ik leer kiezen of ik aan het eind een d of t, of een b of p schrijf.',
    uitleg: 'Hoor je aan het eind een t of p? Maak het woord langer. Hoor je dan een d of b, dan schrijf je d of b.',
    voordoen: 'Ik twijfel bij hond. Ik maak er honden van. Nu hoor ik een d. Dus: hond.',
    hulpvraag: 'Maak het woord langer. Wat hoor je dan?',
    denkstap: 'Het woord langer maken',
    gebied: 'woordbouw',
    band: 'groep 4-5',
    voorkennis: [],
    volgorde: 4,
    woorden: [
      o('hond', 'honden', 'De hond blaft hard.'),
      o('hand', 'handen', 'Ik steek mijn hand op.'),
      o('bord', 'borden', 'Mijn bord is leeg.'),
      o('paard', 'paarden', 'Het paard rent in de wei.'),
      o('woord', 'woorden', 'Dat woord ken ik niet.'),
      o('brood', 'broden', 'Ik eet brood bij het ontbijt.'),
      o('krab', 'krabben', 'Op het strand loopt een krab.'),
      o('rib', 'ribben', 'Ik voel mijn rib als ik lach.'),
      n('vriend', 'vrienden', 'Mijn vriend komt spelen.'),
      n('wind', 'winden', 'De wind waait hard.'),
      n('bed', 'bedden', 'Ik lig lekker in bed.'),
      n('web', 'webben', 'De spin maakt een web.'),
      c('tent', 'tenten: je hoort een t', 'We slapen in een tent.'),
      c('kast', 'kasten: je hoort een t', 'Mijn kleren liggen in de kast.'),
      c('lamp', 'lampen: je hoort een p', 'De lamp brandt.'),
      c('kip', 'kippen: je hoort een p', 'De kip legt een ei.'),
    ],
  },
  {
    id: 'aai-ooi-oei',
    naam: 'aai, ooi en oei',
    doel: 'Ik leer de i schrijven na aa, oo en oe.',
    uitleg: 'Hoor je na aa, oo of oe nog een i? Dan schrijf je aai, ooi of oei.',
    voordoen: 'Ik zeg haai langzaam: h-aai. Na de aa hoor ik nog een i. Dus: haai.',
    hulpvraag: 'Zeg het woord langzaam. Hoor je na de klinker nog een i?',
    denkstap: 'Luisteren of er nog een i komt',
    gebied: 'orthografische patronen',
    band: 'groep 4-5',
    voorkennis: [],
    volgorde: 5,
    woorden: [
      o('haai', 'h-aai', 'In de zee zwemt een haai.'),
      o('kraai', 'kr-aai', 'Op het dak zit een kraai.'),
      o('mooi', 'm-ooi', 'Wat een mooi schilderij.'),
      o('kooi', 'k-ooi', 'De vogel zit in een kooi.'),
      o('hooi', 'h-ooi', 'Het paard eet hooi.'),
      o('boei', 'b-oei', 'In het water drijft een boei.'),
      n('saai', 's-aai', 'Die film vond ik saai.'),
      n('nooit', 'n-ooi-t', 'Ik ben nooit te laat.'),
      n('groei', 'gr-oei', 'De plant is in de groei.'),
      c('haar', 'h-aa-r: geen i', 'Zij heeft lang haar.'),
    ],
  },
  {
    id: 'ei-ij',
    naam: 'ei of ij',
    doel: 'Ik leer onthouden of een woord met ei of ij is.',
    uitleg: 'Ei en ij klinken hetzelfde. Dat moet je onthouden. Een woord uit dezelfde familie helpt: klein, kleiner, kleinste.',
    voordoen: 'Bij trein twijfel ik. Ik ken het woord treinen en treinstation: altijd ei. Dus: trein.',
    hulpvraag: 'Welk woord uit dezelfde familie ken je al? Hoe schrijf je dat?',
    denkstap: 'Denken aan een woord uit dezelfde familie',
    gebied: 'vaste woordspelling',
    band: 'groep 5-6',
    voorkennis: [],
    volgorde: 6,
    woorden: [
      o('klein', 'kleiner, kleinste: ei', 'Mijn broertje is nog klein.'),
      o('trein', 'treinstation: ei', 'De trein is te laat.'),
      o('geit', 'geitje: ei', 'De geit eet gras.'),
      o('reis', 'reizen: ei', 'We maken een lange reis.'),
      o('ijs', 'ijsje: ij', 'Ik eet ijs met aardbei.'),
      o('tijd', 'tijden: ij', 'Het is tijd om te gaan.'),
      o('prijs', 'prijzen: ij', 'Ik win de eerste prijs.'),
      o('rijst', 'rijstpap: ij', 'We eten rijst met kip.'),
      n('meisje', 'meisjes: ei', 'Het meisje fietst naar school.'),
      n('veilig', 'veiligheid: ei', 'Steek veilig over.'),
      n('pijn', 'pijnlijk: ij', 'Ik heb pijn in mijn buik.'),
      n('blij', 'blijdschap: ij', 'Ik ben blij met mijn cadeau.'),
    ],
  },
  {
    id: 'au-ou',
    naam: 'au of ou',
    doel: 'Ik leer onthouden of een woord met au of ou is.',
    uitleg: 'Au en ou klinken hetzelfde. Dat moet je onthouden. Een woord uit dezelfde familie helpt: koud, kouder.',
    voordoen: 'Bij goud twijfel ik. Ik ken gouden en goudvis: altijd ou. Dus: goud.',
    hulpvraag: 'Welk woord uit dezelfde familie ken je al? Hoe schrijf je dat?',
    denkstap: 'Denken aan een woord uit dezelfde familie',
    gebied: 'vaste woordspelling',
    band: 'groep 5-6',
    voorkennis: [],
    volgorde: 7,
    woorden: [
      o('auto', 'autoweg: au', 'Papa wast de auto.'),
      o('saus', 'sausje: au', 'Wil je saus op je friet?'),
      o('blauw', 'blauwe: au', 'De lucht is blauw.'),
      o('oud', 'ouder: ou', 'Opa is al oud.'),
      o('goud', 'gouden: ou', 'De schat is van goud.'),
      o('hout', 'houten: ou', 'De tafel is van hout.'),
      o('zout', 'zoute: ou', 'Doe wat zout in de soep.'),
      o('vrouw', 'vrouwen: ou', 'De vrouw leest een boek.'),
      n('koud', 'kouder: ou', 'Het water is koud.'),
      n('fout', 'fouten: ou', 'Ik maak geen fout.'),
      n('pauze', 'pauzes: au', 'In de pauze spelen we buiten.'),
    ],
  },
  {
    id: 'eeuw-ieuw',
    naam: 'eeuw, ieuw en uw',
    doel: 'Ik leer de w schrijven na ee, ie en u.',
    uitleg: 'Hoor je aan het eind eeuw, ieuw of uw? Dan schrijf je er een w achter: leeuw, nieuw, ruw.',
    voordoen: 'Bij leeuw hoor ik aan het eind eeuw. Daar hoort een w achter: l-eeuw.',
    hulpvraag: 'Hoe klinkt het eind van het woord? Welke letters horen daarbij?',
    denkstap: 'Luisteren naar het eind van het woord',
    gebied: 'orthografische patronen',
    band: 'groep 5-6',
    voorkennis: [],
    volgorde: 8,
    woorden: [
      o('leeuw', 'l-eeuw', 'De leeuw brult hard.'),
      o('sneeuw', 'sn-eeuw', 'In de winter valt er sneeuw.'),
      o('meeuw', 'm-eeuw', 'De meeuw pakt mijn patat.'),
      o('nieuw', 'n-ieuw', 'Ik heb een nieuw boek.'),
      o('eeuw', 'eeuw', 'Een eeuw duurt honderd jaar.'),
      n('schreeuw', 'schr-eeuw', 'Ik hoor een schreeuw.'),
      n('kieuw', 'k-ieuw', 'Een vis ademt met een kieuw.'),
      n('ruw', 'r-uw', 'De muur voelt ruw.'),
    ],
  },
  {
    id: 'ig-lijk',
    naam: '-ig en -lijk',
    doel: 'Ik leer -ig en -lijk schrijven aan het eind van een woord.',
    uitleg: '-ig en -lijk zijn vaste stukjes aan het eind van een woord. Je hoort niet goed hoe je ze schrijft, dus je onthoudt ze: lastig, gezellig, vrolijk, eerlijk.',
    voordoen: 'Vrolijk eindigt op het vaste stukje -lijk, net als eerlijk en heerlijk. Dat stukje schrijf ik altijd zo: l-ij-k. Dus: vrolijk.',
    hulpvraag: 'Welk vast stukje zit aan het eind: -ig of -lijk? Welk woord met hetzelfde eind ken je al?',
    denkstap: 'Denken aan het vaste eind -ig of -lijk',
    gebied: 'vaste woordspelling',
    band: 'groep 5-6',
    voorkennis: [],
    volgorde: 9,
    woorden: [
      o('lastig', 'vast eind -ig, zoals lastig', 'Deze som is lastig.'),
      o('gezellig', 'vast eind -ig, zoals lastig', 'Het feest is gezellig.'),
      o('zonnig', 'vast eind -ig, zoals lastig', 'Morgen wordt het zonnig.'),
      o('handig', 'vast eind -ig, zoals lastig', 'Die schaar is handig.'),
      o('vrolijk', 'vast eind -lijk, zoals vrolijk', 'De clown is vrolijk.'),
      o('eerlijk', 'vast eind -lijk, zoals vrolijk', 'Ik speel eerlijk.'),
      o('moeilijk', 'vast eind -lijk, zoals vrolijk', 'Die vraag is moeilijk.'),
      o('heerlijk', 'vast eind -lijk, zoals vrolijk', 'De taart is heerlijk.'),
      n('jarig', 'vast eind -ig, zoals lastig', 'Vandaag ben ik jarig.'),
      n('nodig', 'vast eind -ig, zoals lastig', 'Ik heb een pen nodig.'),
      n('lelijk', 'vast eind -lijk, zoals vrolijk', 'Wat een lelijk monster.'),
      n('gevaarlijk', 'vast eind -lijk, zoals vrolijk', 'Die weg is gevaarlijk.'),
    ],
  },
  {
    id: 'verkleinwoord',
    naam: 'Verkleinwoorden: -je, -tje, -pje, -etje',
    doel: 'Ik leer of een verkleinwoord eindigt op -je, -tje, -pje of -etje.',
    uitleg:
      'Meestal komt er -je achter (boekje). Na een lange klinker of tweeklank met l, n of r: -tje (stoeltje, treintje). Na een lange klinker of tweeklank met m: vaak -pje (boompje, duimpje). Na een korte klank met l, m, n, r of ng: -etje (balletje).',
    voordoen: 'Ik maak bal klein. Bal heeft een korte a en eindigt op l. Dan wordt het -etje, met dubbele l: balletje.',
    hulpvraag: 'Hoe eindigt het grote woord, en is de klank kort of lang?',
    denkstap: 'Kijken hoe het grote woord eindigt',
    gebied: 'woordbouw',
    band: 'groep 5-6',
    voorkennis: ['kort-dubbel'],
    volgorde: 10,
    woorden: [
      o('boekje', 'boek → -je', 'Ik lees een boekje.'),
      o('hondje', 'hond → -je', 'Het hondje kwispelt.'),
      o('stoeltje', 'stoel: lange klinker oe + l → -tje', 'Ik zit op een stoeltje.'),
      o('deurtje', 'deur: lange klinker eu + r → -tje', 'Het kastje heeft een deurtje.'),
      o('boompje', 'boom: lange klinker oo + m → -pje', 'We planten een boompje.'),
      o('raampje', 'raam: lange klinker aa + m → -pje', 'Doe het raampje open.'),
      o('balletje', 'bal: korte klank + l → -etje', 'De hond speelt met een balletje.'),
      o('pennetje', 'pen: korte klank + n → -etje', 'Ik schrijf met een pennetje.'),
      n('treintje', 'trein: tweeklank ei + n → -tje', 'Mijn broertje speelt met een treintje.'),
      n('duimpje', 'duim: tweeklank ui + m → -pje', 'Hij steekt zijn duimpje op.'),
      n('bolletje', 'bol: korte klank + l → -etje', 'Ik eet een bolletje ijs.'),
      n('ringetje', 'ring: korte klank + ng → -etje', 'Zij draagt een ringetje.'),
    ],
  },
  {
    id: 'samenstelling',
    naam: 'Samenstellingen',
    doel: 'Ik leer woorden schrijven die uit twee woorden bestaan.',
    uitleg: 'Een samenstelling bestaat uit twee woorden. Schrijf elk woord helemaal, ook als er dan twee dezelfde letters naast elkaar staan.',
    voordoen: 'Handdoek is hand + doek. Hand schrijf ik met d (handen). Doek met een d. Dus twee d’s: handdoek.',
    hulpvraag: 'Uit welke twee woorden bestaat het? Schrijf ze allebei helemaal.',
    denkstap: 'Het woord in twee woorden splitsen',
    gebied: 'woordbouw',
    band: 'groep 5-6',
    voorkennis: ['verlengen'],
    volgorde: 11,
    woorden: [
      o('handdoek', 'hand + doek', 'Ik droog me af met een handdoek.'),
      o('tandarts', 'tand + arts', 'Morgen ga ik naar de tandarts.'),
      o('hoofddoek', 'hoofd + doek', 'Zij draagt een hoofddoek.'),
      o('zakdoek', 'zak + doek', 'Hij snuit zijn neus in een zakdoek.'),
      o('voetbal', 'voet + bal', 'We spelen voetbal op het plein.'),
      o('avondeten', 'avond + eten', 'Het avondeten is klaar.'),
      o('postzegel', 'post + zegel', 'Plak een postzegel op de brief.'),
      n('landkaart', 'land + kaart', 'Op de landkaart zoek ik Spanje.'),
      n('handtas', 'hand + tas', 'Oma zoekt haar handtas.'),
      n('badmuts', 'bad + muts', 'Bij het zwemmen draag ik een badmuts.'),
      n('strandbal', 'strand + bal', 'De strandbal is rood.'),
    ],
  },
  {
    id: 'ww-dt',
    naam: 'Werkwoorden: d, t of dt',
    doel: 'Ik leer de ik-vorm en de hij/zij/het-vorm schrijven, in de tegenwoordige tijd.',
    uitleg:
      'We oefenen de tegenwoordige tijd: wat nu gebeurt. Zoek eerst de stam: dat is de ik-vorm (ik vind). Bij hij, zij of het komt er een t achter de stam (hij vindt). Eindigt de stam al op een t, dan komt er geen t bij (hij zit). Jij en "word jij?" komen later.',
    voordoen: 'Hij vindt het leuk. De ik-vorm is ik vind. Bij hij komt er een t achter: vindt.',
    hulpvraag: 'Wat is de ik-vorm? Wie doet het: ik, of hij of zij?',
    denkstap: 'De ik-vorm zoeken en kijken wie het doet',
    gebied: 'werkwoordspelling',
    band: 'groep 6-8',
    voorkennis: ['verlengen'],
    volgorde: 12,
    woorden: [
      o('vindt', 'ik vind + t', 'Hij vindt het leuk.'),
      o('vind', 'ik vind', 'Ik vind het leuk.'),
      o('wordt', 'ik word + t', 'Zij wordt elf jaar.'),
      o('word', 'ik word', 'Ik word elf jaar.'),
      o('rijdt', 'ik rijd + t', 'Hij rijdt naar huis.'),
      o('rijd', 'ik rijd', 'Ik rijd naar huis.'),
      o('houdt', 'ik houd + t', 'Zij houdt van ijs.'),
      n('antwoordt', 'ik antwoord + t', 'Hij antwoordt snel.'),
      n('landt', 'ik land + t', 'Het vliegtuig landt op tijd.'),
      n('bindt', 'ik bind + t', 'Zij bindt haar veter vast.'),
      c('zit', 'ik zit: de stam eindigt al op een t', 'Hij zit op de bank.'),
      c('praat', 'ik praat: de stam eindigt al op een t', 'Zij praat met haar vriendin.'),
    ],
  },
]

export const vaardigheidMetId = (id: string): Vaardigheid | undefined => VAARDIGHEDEN.find((v) => v.id === id)
