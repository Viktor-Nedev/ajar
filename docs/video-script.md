# Demo video

Under three minutes, seven scenes, about 330 simple words. The film shows the words as it speaks them, so nobody is lost without sound.
The words live in [`tools/film-words.mjs`](../tools/film-words.mjs), the clicks in [`tools/record.mjs`](../tools/record.mjs).

| Scene | On screen | Say | What a judge learns |
|---|---|---|---|
| 1 `smoke` | The house on a smoky day in Toronto. The window of 08:00, then the window of 16:00, close enough to read the numbers: 101 and 9 µg/m³ | On the eighteenth of July, forest smoke lay over Toronto. At eight in the morning, the air was full of dust. At four in the afternoon, it was almost clean. Same window. Ten times less dust. So when should you open it? | The problem is real and has a date |
| 2 `room` | The game: a hand opens the window in the smoke and the room fills up, then Ajar holds it | Other apps describe the air outside. But we live inside. Ajar works out the air in your room, hour by hour. Here I hold the window. I open it in the smoke, and the dust comes in. Now Ajar holds it. It waits, and opens when the air is clean. | Environmental Development, and what is new |
| 3 `nursery` | The cord over the cot gets tied up, then the plans for mother and baby, the page for the first week | A newborn is home all day, and cannot say: I am too hot. The nursery shows nine dangers in the room, with official advice for each. It plans the air before the birth, and after it. And it prints one page for the first week at home, in five languages. | Maternal, Child & Reproductive Health |
| 4 `claim` | Somebody sent me this: a claim is typed, answered and sent back | Bad advice travels fast. Somebody writes: put a blanket over the pram. Is it true? I type it here. No. It can get far too hot. And you see who says so. The answer goes back to the family chat, in five languages. | Health Education & Misinformation |
| 5 `reach` | The pharmacy, its sheet of cards, the page for a ward, the timetable of a class | Many people who need this will never install an app. So the plan ends on paper. A pharmacist can print cards for a whole street, in twelve languages. A midwife can print a page for every family. A teacher gets a timetable for the windows. | How it reaches people |
| 6 `proof` | The calendar of replayed days, the board with what helps and what does not, and Mr Petrov on what has not been tested | Does it work? We replayed real weather from twelve cities. In our model, on dusty days, people breathe 42% less dust than with the window always ajar. We also show the days when a simple habit was better. And we compared the model with sensors in two real homes, and corrected it. | Evidence, and honest limits |
| 7 `finale` | The board of 66 cities, the doors of the neighbours, the house at night | Ajar is free and open, and it works for any city. It does not only describe the air. It says what to do, in your room, for your family. You cannot change the street tonight. But you can open the right window, at the right hour. | What is different |

## The voice

One sound file for each scene, named after it: `video/voice/smoke.m4a`, `room.m4a` and so on. Read calmly, and breathe between the sentences: the
pictures change where the speaker takes a breath. Then `node tools/record.mjs` records each scene as long as its voice and puts both together.

## Before you upload

- YouTube, "Public" or "Unlisted" so that the judges can open it, shorter than three minutes.
- Title: "Ajar: the right hour to open a window (HackTheCure 2026)".
- Put the link of the site in the description, and add `video/ajar-demo.srt` as subtitles.
- Every result is a number from the replayed days, so it is always "in our model".
