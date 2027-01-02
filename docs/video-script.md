# The film

2:55, with a voice, captions, music and sounds. The street, the house, the people and the rooms are the drawings of the site itself, and everything that
looks like Ajar is Ajar: the game, the plans, the cards, the board and the town are recorded or photographed from the running site.

| Time | On screen | Say | What a judge learns |
|---|---|---|---|
| 0:00 | The shutters open on a smoky Toronto. The clock runs from 08:00 to 16:00 and the number falls from 101 to 9 µg/m³. The same window, cut in two | On the eighteenth of July, forest smoke lay over Toronto. At eight in the morning, the air was full of dust. At four in the afternoon, it was almost clean. Same window. Ten times less dust. So when should we open it? | The problem is real and has a date |
| 0:23 | Three apps with one number for a whole town, then through the window into a bedroom. The 24 hours outside and inside. The game: you hold the window, then Ajar does | Other apps describe the air outside. But we live inside. Ajar works out the air in your room, hour by hour. Here I hold the window. I open it in the smoke, and the dust comes in. Now Ajar holds it. It waits, and opens when the air is clean. | Environmental Development, and what is new |
| 0:45 | The nursery gets too hot, nine dangers light up and are put right, the plans before and after the birth, the page comes out of a printer | A newborn is home all day. It cannot say: I am too hot. And the nursery shows nine dangers in the room, with official advice for each. It plans the air before the birth, and after it. And it prints one page for the first week at home, in five languages. | Maternal, Child & Reproductive Health |
| 1:07 | Pigeons carry bad advice over the roofs. A message in the family chat is typed into the site, stamped and sent back | Bad advice travels fast. Somebody writes: put a blanket over the pram. Is it true? I type it here. No. It can get far too hot. And you see who says so. The answer goes back to the family chat, in five different languages. | Health Education & Misinformation |
| 1:24 | A phone turns into a card on a cork board. The drawers of the pharmacy, a midwife in a ward, a class | Many people who need this will never install an app. So the plan ends on paper. A pharmacist can print cards for a whole street, in twelve languages. A midwife can print a page for a whole family. A teacher gets a timetable for the windows. | How it reaches people |
| 1:41 | No words, only music: the seven floors, the town, the faces, the doors of the neighbours, the board of 66 cities | | How much there is to open |
| 2:02 | 1,488 replayed days, two jars of dust, the note on when it does not help, the model against the sensors | Does it work? We replayed real weather from twelve cities. In our model, on dusty days, people breathe 42% less dust than with the window always ajar. We also show the days when a simple habit was better. And we compared the model with sensors in two real homes, and corrected it. | Evidence, and honest limits |
| 2:25 | The neighbours in front of their house. Night, one window opens, then all of them | Ajar is free and open, and it works for any city. It does not only describe the air. It says what to do, in your room, for your family. You cannot change the street tonight. But you can open the right window, at the right hour. | What is different |

Every result in the film is a number from the replayed days, so it is always "in our model". They are the numbers of `src/data/backtest.json`.

## A plain recording

`node tools/record.mjs` records the same story straight from the site, with real clicks and the words of [`tools/film-words.mjs`](../tools/film-words.mjs)
under the picture. One sound file for each scene in `video/voice/` (`smoke.m4a`, `room.m4a` and so on) gives it a voice.

## Credits

Music: "Tomorrow" by Scott Buckley, released under CC-BY 4.0, [scottbuckley.com.au](https://www.scottbuckley.com.au). Sounds: [freesound.org](https://freesound.org), all CC0.
