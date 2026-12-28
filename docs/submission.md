# Devpost text

**Project name:** Ajar

**Tagline (under 200 characters):**
The right hour to open a window. Ajar models the air inside your room for the next 24 hours and prints a simple plan for the fridge, in twelve languages.

**Track:** Environmental Development

**Links:** https://viktor-nedev.github.io/ajar/ and https://github.com/Viktor-Nedev/ajar

**Pictures for the gallery:** `docs/screens/`, in this order: `night`, `window`, `room`, `nursery`, `school`, `card`, `calendar`, `square`.

**Video:** see [video-script.md](video-script.md).

**Built with:** javascript, vite, gsap, lenis, svg, canvas, webp, open-meteo, copernicus-cams, sensor.community, node.js, playwright, github-actions

---

## Inspiration

On 30 January 2026 the air over Sofia held 10 µg/m³ of fine dust at two in the afternoon and 107 at ten in the evening.
Whoever opened the bedroom window before going to sleep let in ten times more dust than whoever did it after lunch.

A window is the most common piece of health equipment there is. It costs nothing, everybody has one, and nobody tells
you when to use it. Air quality apps show a number for the street. But Americans spend about 90% of their time indoors, and what
counts there is what came in, what stayed, how hot it got and how stale the air became.

The European Environment Agency puts 222,000 early deaths in the EU in 2024 down to fine dust above the WHO guideline.
In the summer of 2024 heat killed about 62,775 people in Europe, and Bulgaria had the second-highest rate.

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
- **The nursery** checks a room for eight dangers and plans for pregnancy, a newborn and a child with asthma.
- **The school** gives every lesson its airing, and answers sixteen myths about air.
- **The pharmacy** prints cards for a whole street and says who to call on a hot day.
- **The square** shows the best hour in 66 cities, and lets the dust sensors on nearby balconies correct the forecast.

It works for any city in the world, without an account and without buying anything.

## How we built it

The engine is small, tested JavaScript with no dependencies. Air flow through the window uses the formula by De Gids and
Phaff, fitted to 33 measurements on real buildings. A mass balance and a two-part heat model run in five-minute steps. A
beam search tries thousands of day plans and keeps the one that is easiest on the people in the room, with rules real
people need: nobody gets up at night, no open window on an empty ground floor, at least one airing a day.

The forecast comes from Open-Meteo and the Copernicus air model. The building is put together
from painted pieces, and code opens its windows, moves the sky and fills the air with dust. Everything runs in the browser. Four times a day a
scheduled job works out the plans for 66 cities and publishes them as calendars. The hosting is free.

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
window opening alone, so we do not promise fewer asthma attacks. After that, one pharmacy and one school that hand out the cards
for a season, with a native speaker for every language.

---

## One paragraph for each track

Use the first one. The other two are for the case that the organisers confirm in writing that a project may enter more than one track.

**Environmental Development.** Fine dust and heat cost hundreds of thousands of lives in Europe in 2024, and most people
meet both indoors. Ajar turns public forecasts into the one decision everybody can make at home for free: when to open the
window. It models dust, NO₂, ozone, pollen, heat, cold, damp and stale air in a room, plans the day, and shows on 1,488 replayed
room-days what that changes and when it does not help.

**Maternal, Child and Reproductive Health.** Studies link fine dust, ozone and heat in pregnancy with early birth and low
birth weight, and a newborn is home all day and cannot say that it is too hot. The nursery plans the air for pregnancy, the first weeks and a
child with asthma, checks the room for eight dangers with NHS and CPSC advice, finds the best hour for the pram and prints a card for the first week at home.
The school does the same for a class. It shares official advice, always names the doctor or midwife, and promises no outcomes.

**Health Education and Misinformation.** "House plants clean the air." "Cold air gives you a cold." "If it smells of nothing, it is clean."
Ajar answers sixteen such claims with a source each, gives teachers a lesson of 45 minutes with three experiments, and lets anybody try a claim in a
model instead of believing it. The answers leave the screen: a window card in twelve languages, a poster for the pharmacy door and a timetable for the
classroom. We show our own failures in the same place as our successes.

---

## How this answers the judging criteria

| Criterion | Where to look |
|---|---|
| Health impact | Named people at risk, alerts for heat, smog and carbon monoxide, [the nursery](https://viktor-nedev.github.io/ajar/nursery/), cards for those without a phone |
| Evidence and feasibility | [evidence.md](evidence.md), [backtest.md](backtest.md), [validation.md](validation.md). Free to run, works today in any city |
| Originality | The room instead of the street, a full-day plan instead of a yes or no, a game and a fridge instead of a dashboard |
| Execution | Live site with six places, 96 tests, plans for 66 cities refreshed four times a day, phone, keyboard and screen reader, installs as an app and opens without a connection |
| Communication | One picture: 24 windows are 24 hours |
