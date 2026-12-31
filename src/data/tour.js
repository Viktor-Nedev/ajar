// What Mr Petrov says when he shows somebody around. One stop is one thing on the page: `at` is where it is (several
// selectors make one frame around all of them), `say` is what it is for, `todo` is something to do there.
// `top` marks what is only seen with the page at its very beginning, `off` is what his card must not cover,
// and with `right` he stands on the other side.
const WAY = {
  wide: 'Down the side is the lift. The folded map opens the whole town, the little door is your own, and my face is there too. Press it whenever you are lost.',
  phone: 'The bar at the bottom is always there: your home, the map of the town and your own door. I am in it as well. Press Guide whenever you are lost.',
};
const way = (what) => ({ at: ['.lift, .tabs5'], name: 'How to get around', say: `${what} ${WAY.wide}`, phone: WAY.phone, fixed: true });

export const TOUR = {
  building: {
    name: 'the building', hello: 'Good day! First time here?', shall: 'I am Mr Petrov. I can show you what everything here is for.',
    off: ['.now', '.house', '.bell', '.hero__days', '.hero__sub', '.hero__tagline', '.hero__title'],
    stops: [
      { at: ['.bell'], top: true, off: ['.hero__days'], name: 'Your city', say: 'Start here. Type your city, and Ajar fetches its weather and its air for the next 24 hours. No account, nothing to install.', todo: 'No idea? Take one of the real days from the archive.' },
      { at: ['.house'], top: true, off: ['.now'], name: 'A window for every hour', say: 'This house is one day, and every window is one hour of it. Where a window stands open in the picture, open yours too. Where it is shut, keep yours shut.', todo: 'Press any window.' },
      { at: ['.now'], top: true, name: 'The ticket', say: 'It belongs to the hour you picked. It says what to do and why: the dust outside, the dust in your room and how warm it is.', todo: 'The sun above the name moves the hour, too.' },
      { at: ['.toy'], off: ['.toy__controls', '.day9'], name: 'A game with real days', say: 'You hold the window for one real day, and Ajar holds it as well. At the end you see who had the better air. It is the quickest way to feel why the hour matters.' },
      { at: ['.doors'], name: 'Six neighbours', say: 'Same street, same weather, six different plans. A child with asthma, a grandmother under a hot roof, and me with my weak heart.', todo: 'Ring a bell and see who opens.' },
      { at: ['.chest__body'], name: 'Your own room', say: 'Now it is about you. Say when you sleep, on which floor and how big the window is. Who sleeps here you pick from the pictures on the wall above. The answers stay in your browser.' },
      { at: ['.result__plan', '.result__chart'], name: 'Your plan', say: 'What to do today, at what hour, and the reason beside it. The curves compare the air in your room with the plan and with a window that is always ajar.' },
      { at: ['.fridge'], name: 'The plan on paper', say: 'For somebody who does not use apps. The magnets change the language, there are twelve, and the buttons beside it print the card in big letters.' },
      { at: ['.alma'], name: 'Does it really work?', say: 'Every square is one real day in one of twelve cities. They were all played again to see if the plan beats plain habits. The board below also says when it does not help.', todo: 'Press a square.' },
      { at: ['.rig'], name: 'How it is worked out', say: 'For the curious. Change the wind, the cold and the window, and see how fast the air in a room is new again. It is published science, nothing secret.' },
      { at: ['.intercom'], name: 'Questions', say: 'Press a question and you get a short, honest answer. How sure is Ajar? What does it know about you? What helps against mould?' },
      way('Every round button is a floor of this house.'),
    ],
  },
  home: {
    name: 'your home', hello: 'Welcome home!', shall: 'All your rooms, four days ahead. Shall I show you around?',
    off: ['.next', '.ifs', '.tag5', '.clock5', '.scene h1', '.where'],
    stops: [
      { at: ['.house5'], top: true, name: 'Your whole house', say: 'Every room has its own plan, because a kitchen is not a nursery. The labels say how each window should stand, and how much dust is in the room.', todo: 'Press the label of a room.' },
      { at: ['.next'], top: true, name: 'The next window', say: 'The first thing to do at home: at what time, in which room and for how long. Below it stands what comes after that.' },
      { at: ['.ifs'], top: true, name: 'When life gets in the way', say: 'Frying, candles, wet laundry, guests: all of it changes the air. Tap what you are up to, and the plan is made again around it.' },
      { at: ['.clock5'], top: true, name: 'The hours ahead', say: 'Pull the knob through the coming days. The sky, the rooms and the windows of the house follow you.' },
      { at: ['.pads', '.plan5'], name: 'Four days, room by room', say: 'Pick a day, then a room. In each strip a tall bar means wide open and a thin line means shut. The sheet beside it gives the reasons.' },
      { at: ['.second__grid'], name: 'Somebody far away', say: 'Your mother lives in another town? Give Ajar her city, and it tells you what to say to her on the phone today, and why.' },
      { at: ['.meter'], name: 'A better guess', say: 'Ajar has to guess how fast your room loses its air. Whoever has a CO₂ meter reads it twice after a night, and the guess becomes a measurement.' },
      { at: ['.diary'], name: 'Sleep and cough', say: 'Two taps every morning. After two weeks you can print the diary for your doctor, with the dust of every day in it.' },
      way('Every round button is a house in this town.'),
    ],
  },
  nursery: {
    name: 'the nursery', hello: 'Is a baby on the way?', shall: 'Here you get the room ready. Shall I show you how?',
    off: ['.check5', '.spot', '.scene h1'],
    stops: [
      { at: ['.kid__box'], top: true, off: ['.check5', '.spot', '.scene h1'], name: 'Nine things to put right', say: 'This room is not ready for a baby yet. Every number is something to change, from the catch on the window to the paint on the floor.', todo: 'Press a number, read why, then press “Fix it”.' },
      { at: ['.trio__tabs', '.trio__panel'], name: 'Who is this air for?', say: 'Before the birth, after it, or with a child who has asthma: the same weather gives three different days. The ring shows all 24 hours of the window.' },
      { at: ['.walk__stage'], name: 'The best hour for the pram', say: 'It looks for the hour with the cleanest air that is not too hot and not too cold. And it says honestly when you had better stay in.', todo: 'Push the pram to another hour.' },
      { at: ['.weekcard'], name: 'A page for the door', say: 'The first week at home on one sheet: when to air, and what to check every day. Put a name on it, print it and hang it up.' },
      way('Every round button is a house in this town.'),
    ],
  },
  school: {
    name: 'the school', hello: 'Do you teach?', shall: 'Here you see when a class needs fresh air. Shall I show you?',
    off: ['.board5', '.class__teacher', '.meter5', '.class__clock'],
    stops: [
      { at: ['.board5'], top: true, name: 'One day in class', say: 'The orange line is the air when the windows stay shut all day. The blue one is the same class with short breaks for fresh air. Above the dashed line the air is too stale.', todo: 'Pull the slider through the day.' },
      { at: ['.rota__form'], name: 'Your class', say: 'How many pupils, how many windows, when the bell rings. Ajar turns that and the forecast into a timetable for the windows.' },
      { at: ['.sheet5'], name: 'The poster', say: 'Hang it up in the classroom. It says in which break to open, for how many minutes and who is on window duty.' },
      { at: ['.log9__grid', '.log9 .post9'], name: 'The class logbook', say: 'The pupils write down what the meter shows and when they aired. With a code the whole class shares one book, and a pupil is only ever a nickname.' },
      { at: ['.myths__play'], name: 'Myth or fact?', say: 'Sixteen things that people say about air. Let the class vote, then stamp it and read the answer.' },
      { at: ['.lab__time', '.lab__grid'], name: 'A lesson, ready to teach', say: 'Forty-five minutes, four experiments with things from the kitchen drawer, and a worksheet to print.' },
      way('Every round button is a house in this town.'),
    ],
  },
  pharmacy: {
    name: 'the pharmacy', hello: 'Good day! Come in.', shall: 'This is for people who look after others. Shall I show you?',
    off: ['.shop__card', '.shop__till', '.shop__rosa', '.shop__sign', '.drawer'],
    stops: [
      { at: ['.shop__card'], top: true, name: 'A card without an app', say: 'The plan for one day on paper, in big letters, for somebody who has no phone. Every drawer below holds another language, twelve in all.', todo: 'Open a drawer.' },
      { at: ['.shop__till'], top: true, name: 'Who is it for?', say: 'Pick who gets the card and under which roof they live. The hours on it change. Then print it.' },
      { at: ['.batch'], name: 'Cards for the whole street', say: 'For a pharmacy, a clinic or a town hall: say how many cards you need in each language and print them all in one go.' },
      { at: ['.entry'], name: 'A poster for the door', say: 'Whoever walks past sees in one look what kind of day it is and when to air, in two languages. The square code leads to a plan for their own room.' },
      { at: ['.calls'], name: 'Who to call today', say: 'Write down the people you worry about. On a bad day the weather puts them in order and tells you what to ask. The list never leaves this browser.' },
      { at: ['.feed'], name: 'The hours in your calendar', say: 'Subscribe once, and the hours for the window appear in the calendar of your phone. There is also a small window for your own website.' },
      way('Every round button is a house in this town.'),
    ],
  },
  square: {
    name: 'the square', hello: 'Look at that board!', shall: 'The air of cities all over the world. Shall I show you?',
    off: ['.station__case', '.station__clock', '.pillar'],
    stops: [
      { at: ['.station__case'], top: true, right: true, name: 'The big board', say: 'Like at a railway station: every city with its time, the best hour to air today and what kind of day it is.', todo: 'Press a part of the world at the bottom.' },
      { at: ['.atlas'], name: 'Two days on a map', say: 'The same cities on a map. Pull the hour and watch the dust, the warmth or the open windows change from place to place.' },
      { at: ['.near'], name: 'What your own street says', say: 'The forecast only sees a square of eleven kilometres. People nearby have small sensors on their balconies. Ajar can ask them and correct your plan.' },
      { at: ['.wall5'], name: 'Why one rule is not enough', say: 'Every row is a city, every box is an hour, and dark means dusty. The small window marks the best hour of the day. Look how it moves.' },
      way('Every round button is a house in this town.'),
    ],
  },
  door: {
    name: 'your own door', hello: 'So you are moving in?', shall: 'Behind this door everything is yours. Shall I show you?',
    off: ['.mirror7', '.right7', '.plate7'],
    stops: [
      { at: ['.mirror7__glass', '.plate7', '.ward7'], top: true, name: 'Your face', say: 'Put yourself together: face, hair, clothes, even the colour of the door. That is how you walk through the town and sit in your own window.' },
      { at: ['.plate7'], top: true, name: 'Your name', say: 'One press and you have moved in. No email and no password. Your family sees this name, strangers only see a made-up one.' },
      { at: ['.cal8__grid'], name: 'Your windows', say: 'Say when you have opened a window, and that day lights up in the house. The pins beside it are small prizes on the way.' },
      { at: ['.bell9__grid'], name: 'The bell', say: 'It rings when it is time for the window, even when Ajar is closed. It knows the hour and the room, and never the reason.' },
      { at: ['#family .post9'], name: 'Your family', say: 'Share one door with the people you love. Everybody sees who opened a window and when, and can ring at the others.' },
      { at: ['.keys7__grid'], name: 'Your key, and the way out', say: 'With an email and a password you can come in from another device. And you can take everything along as a file, or delete it for good.' },
      way('Every round button is a house in this town.'),
    ],
  },
};

/** The last thing he asks: which house is the right one for this visitor. */
export const NEEDS = [
  ['building', 'My bedroom, today'], ['home', 'All my rooms, four days'], ['nursery', 'A baby is on the way'], ['school', 'I teach a class'],
  ['pharmacy', 'I look after other people'], ['square', 'I want to see other cities'], ['door', 'I want a bell that rings'],
];
