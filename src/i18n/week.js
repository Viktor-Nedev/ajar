// The page for the first week at home in five languages. English leads: `cot`, `cord` and the others are the checks of data/roomcheck.js.
import { CHECKS } from '../data/roomcheck.js';

export const WEEK_WORDS = {
  en: { hi: 'Welcome home', baby: 'Our baby', air: 'Air the room', small: 'The hours change with the weather. Scan for the hours of today.', daily: 'Every day', wait: 'Working out the hours…',
    sos: 'Blue lips, pauses in breathing, or a baby that cannot be woken: call 112, 911 or your local emergency number.',
    act: { closed: 'Shut the window', ajar: 'Leave it ajar', open: 'Open it wide', burst: 'Air for 10 minutes' }, same: 'Keep the window as it is today.',
    list: Object.fromEntries(CHECKS.map((c) => [c.id, c.card])) },
  es: { hi: 'Bienvenidos a casa', baby: 'Nuestro bebé', air: 'Ventilar la habitación', small: 'Las horas cambian con el tiempo. Escanea para ver las de hoy.', daily: 'Cada día', wait: 'Calculando las horas…',
    sos: 'Labios azules, pausas al respirar o un bebé que no se despierta: llama al 112, al 911 o al número de emergencias de tu país.',
    act: { closed: 'Cerrar la ventana', ajar: 'Dejarla entornada', open: 'Abrirla del todo', burst: 'Ventilar 10 minutos' }, same: 'Hoy, deja la ventana como está.',
    list: { window: 'Tope en la ventana, que se abra menos de 6,5 cm', cord: 'Cordones de persianas atados y fuera de su alcance', cot: 'Cuna lejos del radiador y del sol', pillow: 'Boca arriba, sin almohada ni nada suelto', warm: 'De 16 a 20 °C en el termómetro', co: 'Detector de monóxido de carbono junto a la cocina', scent: 'Sin humo, sin velas, sin ambientador', damp: 'Sin moho en las esquinas', paint: 'Pintura seca y sin olor' } },
  fr: { hi: 'Bienvenue à la maison', baby: 'Notre bébé', air: 'Aérer la chambre', small: 'Les heures changent avec le temps. Scannez pour voir celles d’aujourd’hui.', daily: 'Chaque jour', wait: 'Calcul des heures…',
    sos: 'Lèvres bleues, pauses dans la respiration ou bébé qu’on ne peut pas réveiller : appelez le 112, le 911 ou votre numéro d’urgence.',
    act: { closed: 'Fermer la fenêtre', ajar: 'La laisser entrouverte', open: 'Ouvrir en grand', burst: 'Aérer 10 minutes' }, same: 'Aujourd’hui, laissez la fenêtre comme elle est.',
    list: { window: 'Un bloqueur à la fenêtre, ouverture de moins de 6,5 cm', cord: 'Cordons de stores attachés hors de portée', cot: 'Lit loin du radiateur et du soleil', pillow: 'Sur le dos, sans oreiller ni rien qui traîne', warm: 'De 16 à 20 °C au thermomètre', co: 'Détecteur de monoxyde de carbone près de la cuisinière', scent: 'Ni fumée, ni bougies, ni désodorisant', damp: 'Pas de moisissure dans les coins', paint: 'Peinture sèche et sans odeur' } },
  de: { hi: 'Willkommen zu Hause', baby: 'Unser Baby', air: 'Zimmer lüften', small: 'Die Zeiten ändern sich mit dem Wetter. Scannen Sie für die Zeiten von heute.', daily: 'Jeden Tag', wait: 'Zeiten werden berechnet…',
    sos: 'Blaue Lippen, Atempausen oder ein Baby, das sich nicht wecken lässt: 112, 911 oder Ihre Notrufnummer anrufen.',
    act: { closed: 'Fenster schließen', ajar: 'Fenster gekippt lassen', open: 'Weit öffnen', burst: '10 Minuten lüften' }, same: 'Das Fenster heute so lassen, wie es ist.',
    list: { window: 'Fenstersperre, weniger als 6,5 cm offen', cord: 'Rollo-Schnüre hochgebunden, außer Reichweite', cot: 'Bettchen weg von Heizung und Sonne', pillow: 'Auf dem Rücken, ohne Kissen, nichts Loses', warm: '16 bis 20 °C auf dem Thermometer', co: 'Kohlenmonoxid-Melder beim Herd', scent: 'Kein Rauch, keine Kerzen, kein Raumspray', damp: 'Kein Schimmel in den Ecken', paint: 'Farbe trocken und ohne Geruch' } },
  bg: { hi: 'Добре дошли вкъщи', baby: 'Нашето бебе', air: 'Проветряване', small: 'Часовете се менят с времето. Сканирай кода за днешните.', daily: 'Всеки ден', wait: 'Смятам часовете…',
    sos: 'Посинели устни, паузи в дишането или бебе, което не може да се събуди: звънни на 112, 911 или местния спешен номер.',
    act: { closed: 'Затвори прозореца', ajar: 'Остави го открехнат', open: 'Отвори широко', burst: 'Проветри 10 минути' }, same: 'Днес остави прозореца, както е.',
    list: { window: 'Ограничител на прозореца, отворен под 6,5 см', cord: 'Шнурове на щори, вързани високо', cot: 'Кошарата далеч от радиатор и слънце', pillow: 'По гръб, без възглавница и нищо свободно', warm: 'От 16 до 20 °C на термометъра', co: 'Датчик за въглероден оксид до печката', scent: 'Без дим, свещи и ароматизатори', damp: 'Без мухъл по ъглите', paint: 'Суха боя, без миризма' } },
};
/** The language in which a date is written. English dates stay as they are everywhere else. */
export const DATES = { en: 'en-GB', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', bg: 'bg-BG' };
