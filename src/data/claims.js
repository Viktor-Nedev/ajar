// "Somebody sent me this": finds the checked claim that comes closest to what somebody typed, in any of five languages.
// It never says that the typed sentence is right or wrong. It shows the claim we did check, or says that there is none.
import { AROUND, ELSEWHERE, TONGUES } from '../i18n/myths.js';
import { MYTHS } from './myths.js';

/** Beginnings of words: those before the bar are what a claim is about, those after it only help to decide. */
const ABOUT = {
  plants: 'plant houseplant pflanz zimmerpflanz grunpflanz ficus fern растен цветя саксия | flower fleur blume luft air въздух oxygen',
  tilt: 'tilt gekippt kipp entornad entrouvert открехнат heating heizung heizkost calefaccion chauffag отоплен парно luften luftet luftung aerer ventilar проветряв проветри airing | heat warme calor chaleur топлин lufte ventil aerer проветр minut',
  pupils: 'pupil student classroom schuler klassenzimmer schule eleve ecole alumn escuela colegio учени училищ школ | class klasse classe clase клас school aula faster',
  cold: 'cold colds flu erkalt grippe resfri rhume catarr gripe настин настив простуд грип draught draft течение | virus wind corriente courant kalt frio froid студ',
  smell: 'smell smells odour odor odourless riech geruch huele olor odeur мирис мириш миризм monoxide kohlenmonoxid monoxido monoxyde въглероден propre | clean sauber limpio чист nothing',
  hair: 'hair haar cheveu cabello pelo косъм feinstaub particl particul partikel прашинк | dust staub polvo poussier прах pm2 fine thick',
  incense: 'incense candle raucherstab raucherwerk kerze encens bougie incienso vela velas тамян свещ пръчиц | dust rauch smoke',
  box: 'purifier purific luftreinig cleaner hepa corsi filter filtre filtro филтър филтри пречиствател ventilator ventilateur ventilador вентилатор | fan box air',
  freshener: 'freshen lufterfrisch raumspray raumduft desodoris ambientador ароматизатор освежител spray perfume parfum febreze | smell duft',
  gas: 'gasherd cooker stove hob cocina cuisiniere котлон печка | gas газ kitchen kuche cuisine кухня',
  heatwave: 'heatwave hitze ola canicule жега жеги горещин summer sommer verano лято | hot heat calor chaleur горещ window fenster ventana fenetre',
  mould: 'mould mold moldy mouldy schimmel moisi moisissure moho мухъл плесен damp feucht humed humid влага влажн | wall wand pared mur стена',
  radon: 'radon радон ground boden suelo sol земята | soil lung lunge cancer krebs cancer poumon pulmon рак gas газ cellar keller',
  screen: 'screen insect mosquit fliegengitter moustiquaire комар мрежа | fall fallen caer tomber падне падат child kind nino enfant дете window',
  mask: 'mask papiermask maske masque mascarilla маска маски n95 ffp2 p100 respirator | smoke rauch humo fumee дим wildfire waldbrand',
  ozone: 'ozone ozon ozono озон | generator machine gerat aparato appareil уред',
  warm: 'baby babies newborn bebe neugebor nourrisson recien бебе бебета новороден | warm heiss caliente chaud топла топло room zimmer temperature',
  blanket: 'pram stroller buggy pushchair kinderwagen poussette cochecito carrito количка количката | blanket decke manta couverture одеяло sun sonne sol soleil слънце baby bebe бебе',
  smoking: 'smoking smoker cigar tobac zigar rauchen raucher fumer fumar fume cigarr пуша пуши цигар тютюн vape vaping | smoke rauch window fenster kind child balcony',
  indoors: 'indoor indoors inside drinnen innenraum interieur interior dentro вътре вкъщи sucio dirtier schmutziger мръсен | home outside draussen dehors fuera навън dirt pollut schmutz',
};
/** Small letters without accents. Cyrillic stays what it is. */
const plain = (text) => text.toLowerCase().replace(/ß/g, 'ss').replace(/й/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'й');
const INDEX = Object.entries(ABOUT).map(([id, text]) => { const [main, help] = text.split('|').map((part) => part.trim().split(/\s+/)); return { id, main, help }; });

/** The claims nearest to what was typed, best first. Nothing if none of them is about it. */
export function findClaims(typed, most = 3) {
  const words = [...new Set(plain(typed).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2))];
  const starts = (stems) => words.filter((w) => stems.some((stem) => (stem.length < 4 ? w === stem : w.startsWith(stem)))).length;
  return INDEX.map(({ id, main, help }) => ({ id, main: starts(main), score: starts(main) * 3 + starts(help) })).filter((x) => x.main).sort((a, b) => b.score - a.score).slice(0, most).map((x) => x.id);
}

/** One checked claim in one language. */
export function claimIn(id, tongue = 'en') {
  const myth = MYTHS.find((m) => m.id === id); const [say, why] = ELSEWHERE[tongue]?.[id] ?? [myth.say, myth.why]; const words = AROUND[tongue];
  return { id, tongue, say, why, true: myth.true, verdict: myth.true ? words.yes : words.no, source: myth.source, words };
}
/** The same as plain words, for a message. */
export const asText = (c) => `“${c.say}”\n${c.verdict}. ${c.why}\n${c.words.who}: ${c.source[0]}, ${c.source[1]}`;

/** The language of the visitor, if it is one of the five. */
export const ownTongue = (list = []) => list.map((l) => l.slice(0, 2).toLowerCase()).find((l) => TONGUES.includes(l)) ?? 'en';
