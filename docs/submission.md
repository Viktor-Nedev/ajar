# Devpost text

**Project name:** Ajar

**Tagline (under 200 characters):**
The right hour to open a window. Ajar models the air inside your room for the next 24 hours and prints a simple plan for the fridge, in twelve languages.

**Tracks:** Environmental Development, Maternal, Child & Reproductive Health, Health Education & Misinformation

**Links:** https://viktor-nedev.github.io/ajar/ and https://github.com/Viktor-Nedev/ajar

**Pictures for the gallery:** `docs/screens/`, in this order: `night`, `window`, `nursery`, `school`, `card`, `calendar`, `guide`, `room`, `home`, `square`, `town`, `door`.

**Video:** see [video-script.md](video-script.md).

**Built with:** javascript, vite, gsap, lenis, svg, canvas, webp, open-meteo, copernicus-cams, sensor.community, node.js, playwright, github-actions, supabase, web-push

---

## Inspiration

On 18 July 2026 smoke from forest fires lay over Toronto. At eight in the morning the air held 101 µg/m³ of fine dust, at four in the
afternoon 9. Whoever aired the bedroom after breakfast let in ten times more dust than whoever waited until after school.

A window is the most common piece of health equipment there is. It costs nothing, everybody has one, and nobody tells
you when to use it. Air quality apps show a number for the street. But Americans spend about 90% of their time indoors, and what
counts there is what came in, what stayed, how hot it got and how stale the air became.

WHO puts 4.5 million early deaths in 2023 down to outdoor air pollution, and 99% of people live where its guidelines are not met.
In one summer, 2024, heat killed about 62,775 people in Europe alone.

## Three tracks

**Environmental Development.** Smoke, dust and heat are forecast for the street, but people meet them in the bedroom. Ajar turns public forecasts into the one
decision everybody can make at home for free: when to open the window. It models dust, NO₂, ozone, pollen, heat, cold, damp and stale air in a
room, plans the day, and shows on 1,488 replayed room-days what that changes and when it does not help.

**Maternal, Child & Reproductive Health.** Studies link fine dust, ozone and heat in pregnancy with early birth and low birth weight, and a newborn is home all
day and cannot say that it is too hot. [The nursery](https://viktor-nedev.github.io/ajar/nursery/) plans the air for pregnancy, the first weeks and a child with asthma, checks the room
for nine dangers with NHS and CPSC advice, finds the best hour for the pram and prints a page for the first week at home in five languages, one at a time or thirty for a ward. It always names the doctor or
midwife, and promises no outcomes.

**Health Education & Misinformation.** "House plants clean the air." "Cold air gives you a cold." "If it smells of nothing, it is clean." [The school](https://viktor-nedev.github.io/ajar/school/)
answers twenty such claims with a source each. Type what somebody sent you, get the nearest claim we have checked in plain words and five languages, and send the
answer back into the family chat as a picture. What we have not checked, we say so, and give three questions to check it yourself. The school also gives teachers a lesson of 45 minutes with four experiments, and lets anybody try a claim in a model
instead of believing it. The answers leave the screen: a card in twelve languages, a poster for the pharmacy door, a timetable for the classroom.
We show our own failures in the same place as our successes.

## What it does

Ajar is a building with 24 windows, one for every hour of the next day. Type a city and each window shows what to do with
yours: shut, ajar, ten minutes wide open, or open.

- It follows dust, NO₂, ozone, pollen, heat, cold, damp and CO₂ **inside the room**, not outside.
- It asks who sleeps there. A child with asthma, an older person under the roof and a newborn get different plans for the same day.
- Every step says why, and what would happen if you did the opposite.
- "What if we fry dinner?" One tap and the whole day is planned again.
- The plan prints as a card in big letters, in twelve languages, for people without a smartphone.
- It says when a window is not enough: dangerous heat, heavy smog, anything that burns indoors.

Around the building stands a small town:

- **My home** plans every room for four days, and keeps a sleep and cough diary for the doctor.
- **The nursery** checks a room for nine dangers and plans for pregnancy, a newborn and a child with asthma.
- **The school** gives every lesson its airing, and answers what people send each other about air: twenty claims, five languages, a source for each.
- **The pharmacy** prints cards for a whole street and says who to call on a hot day.
- **The square** shows the best hour in 66 cities, and lets the dust sensors on nearby balconies correct the forecast.
- **My door** remembers. Press "I did it" after airing and a small window opens in your calendar. Make a face from the wardrobe, and
  play the same real day as everybody else, a new one every midnight.

Families share a door with a code: everybody sees at once who has aired which room, and can ring the bell at grandmother's. A class keeps one
logbook. The bell rings at the right hour, even with Ajar closed. And whoever steps out walks through the painted streets of the town with their own face, and meets the others who are out.

Nobody has to find all this alone. Mr Petrov from the ground floor shows every page to a new visitor, one thing at a time, says what it is for, and
knows which house fits a pregnant woman, a teacher or a pharmacist.

It works for any city in the world. An account is never needed, and there is nothing to buy.

## Who is better off, and by how much

In our model, on real past weather in 12 cities:

- **A child with asthma** breathes 30.5 µg/m³ of fine dust at home on a dusty day instead of 54.5 with the window always ajar.
- **An older person under the roof** sleeps in a room that is 1.9 °C cooler on hot nights than with the window shut.
- **A newborn** sleeps 3.4 °C cooler on hot nights. On dusty days the plan gives the family fresh air for almost eight more hours than airing in the
  morning and in the evening, and lets in somewhat more dust for it. We say both.

On about half of the replayed days there was dust or heat to do something about.

## How it reaches people

Those who need the plan most are the least likely to install anything. So it is made to travel through people they already trust, and to end on paper:
a card from the pharmacist, in big letters and twelve languages; a page for the first week from the midwife; an answer with its source, back into the chat where the rumour came from; a timetable and a quiz from the teacher; a
small window on the website of a town hall; a shared door for a family, with a bell to ring at grandmother's.

## What is different

An air quality index looks at the street. A window app says open or closed, right now. A CO₂ meter tells you that the air has already gone stale. Ajar
follows what comes into one room, stays there and builds up over a whole day, and plans the window for the person who sleeps there.

## How we built it

The engine is small, tested JavaScript with no dependencies. Air flow through the window uses the formula by De Gids and
Phaff, fitted to 33 measurements on real buildings. A mass balance and a two-part heat model run in five-minute steps. A
beam search tries thousands of day plans and keeps the one that is easiest on the people in the room, with rules real
people need: nobody gets up at night, no open window on an empty ground floor, at least one airing a day.

The forecast comes from Open-Meteo and the Copernicus air model. The building is put together
from painted pieces, and code opens its windows, moves the sky and fills the air with dust. Everything runs in the browser. Four times a day a
scheduled job works out the plans for 66 cities and publishes them as calendars, and picks the real day for the game. The hosting is free.

The part with other people runs on Supabase. Every table has access rules, codes for a family are guarded against guessing, strangers only see
nicknames made of ready words, and health answers stay in the browser. The notifications are encrypted by our own small implementation of the
web push standard, checked against the worked example in RFC 8291.

## Challenges

- **Hazards pull in different directions.** In a smoggy heatwave the window should be shut for the dust and open for the
  heat. We put every hazard on one scale, with 1 at its guideline line, and let the person in the room set the priorities.
- **A plan must be livable.** The first plans were clever and useless: too many moves, at impossible hours. Now every move
  has a price and the night belongs to sleep.
- **"Keep it shut" is a tempting answer.** On dusty days a shut window wins on dust but leaves people in stale air. We added
  a hard rule that every plan airs the room, and ran the whole study again.
- **Real homes disagreed with us.** We compared the model with sensors from two London homes. Our window left ajar moved too much air. We halved
  it, and our headline number fell from 48% to 42%. That is the number we use.

## Accomplishments

We tested the plan on 1,488 room-days of real weather in 12 cities, in our model:

- on dusty days people breathe **42% less fine dust** than with the window left ajar;
- on hot nights the room is **1.9 °C cooler** than with the window shut;
- it takes about 2.3 moves a day.

We also show where it fails. In a heatwave the room is still too hot. With a badly wrong forecast, one of three simple habits did
better on 24% of days. Every replayed day is on the site as a square in a calendar, and anyone can play it again.

## What we learned

The hour matters more than the city average. A shut window is not a safe default: it trades dust for stale air and heat. And a
model has to be held against a real room before anybody believes it, its authors first.

## What's next

Cheap sensors in thirty real bedrooms for one winter, to measure how far off the model is. No trial has yet tested timed
window opening alone, so we do not promise fewer asthma attacks. And a native speaker for every language of the card.

---

## How this answers the judging criteria

| Criterion | Where to look |
|---|---|
| Health impact | [Who is better off, and by how much](../README.md#who-is-better-off-and-by-how-much), [how it reaches people](../README.md#how-it-reaches-people), alerts for heat, smog and carbon monoxide |
| Evidence and feasibility | [evidence.md](evidence.md), [backtest.md](backtest.md), [validation.md](validation.md), [can it keep going?](../README.md#can-it-keep-going) |
| Originality | [What is different](../README.md#what-is-different): the room instead of the street, a whole day instead of a yes or no, and a house you can play with instead of a dashboard |
| Execution | Live site with seven pages, 146 tests, every page checked for layout faults at eight screen sizes, plans for 66 cities refreshed four times a day, phone, keyboard and screen reader, installs as an app and opens without a connection |
| Communication | One picture: 24 windows are 24 hours. Mr Petrov shows every page to a new visitor |
| Track fit | [Three tracks, three houses](../README.md#three-tracks-three-houses) |
