# Devpost text

**Project name:** Ajar

**Tagline (under 200 characters):**
The right hour to open a window. Ajar models the air inside your room for the next 24 hours and prints a simple plan for the fridge.

**Track:** Environmental Development

**Links:** https://viktor-nedev.github.io/ajar/ and https://github.com/Viktor-Nedev/ajar

**Pictures for the gallery:** `docs/screens/`, start with `night.jpg`.

**Video:** see [video-script.md](video-script.md).

**Built with:** javascript, vite, gsap, lenis, svg, canvas, webp, open-meteo, copernicus-cams, node.js, playwright, github-actions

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

- It follows dust, NO₂, ozone, heat, cold and CO₂ **inside the room**, not outside.
- It asks who sleeps there. A child with asthma, an older person under the roof and a newborn get different plans for the same day.
- Every step says why, and what would happen if you did the opposite.
- The plan prints as a card in big letters, in English or Bulgarian, for people without a smartphone. It is also a picture, a link and calendar reminders.
- It says when a window is not enough: dangerous heat, heavy smog, anything that burns indoors.

It works for any city in the world, without an account, a sensor or a server.

## How we built it

The engine is small, tested JavaScript with no dependencies. Air flow through the window uses the formula by De Gids and
Phaff, fitted to 33 measurements on real buildings. A mass balance and a two-part heat model run in five-minute steps. A
beam search tries thousands of day plans and keeps the one that is easiest on the people in the room, with rules real
people need: nobody gets up at night, no open window on an empty ground floor, at least one airing a day.

The forecast comes from Open-Meteo and the Copernicus air model. The building is put together
from about 140 painted pieces, and code opens its windows, moves the sky and fills the air with dust. It runs entirely in the browser and is hosted for free on GitHub Pages.

## Challenges

- **Hazards pull in different directions.** In a smoggy heatwave the window should be shut for the dust and open for the
  heat. We put every hazard on one scale, with 1 at its guideline line, and let the person in the room set the priorities.
- **A plan must be livable.** The first plans were clever and useless: too many moves, at impossible hours. Now every move
  has a price and the night belongs to sleep.
- **"Keep it shut" is a tempting answer.** On dusty days a shut window wins on dust but leaves people in stale air. We added
  a hard rule that every plan airs the room, and ran the whole study again.
- **Honest numbers.** Every figure on the site was traced to its source. What we could not confirm was left out.

## Accomplishments

We tested the plan on 1,488 room-days of real weather in 12 cities, in our model:

- on dusty days people breathe **49% less fine dust** than with the window left ajar;
- on hot nights the room is **1.9 °C cooler** than with the window shut;
- it takes about 2.5 moves a day.

We also show where it fails. In a heatwave the room is still too hot. With a badly wrong forecast, one of three simple habits did
better on 24% of days.

## What we learned

The hour matters more than the city average. And a shut window is not a safe default: it trades dust for stale air and heat.

## What's next

Cheap sensors in thirty real bedrooms for one winter, to measure how far off the model is. No trial has yet tested timed
window opening alone, so we do not promise fewer asthma attacks. After that: more languages for the card, and a version that
a family doctor or a city can print for a whole district on a smog day.

---

## How this answers the judging criteria

| Criterion | Where to look |
|---|---|
| Health impact | Named people at risk, alerts for heat, smog and carbon monoxide, a card for those without a phone |
| Evidence and feasibility | [evidence.md](evidence.md), [backtest.md](backtest.md), free to run, works today in any city |
| Originality | The room instead of the street, a full-day plan instead of a yes or no, paper instead of an app |
| Execution | Live site, 39 tests, works offline with saved days, keyboard and screen reader |
| Communication | One picture: 24 windows are 24 hours |
