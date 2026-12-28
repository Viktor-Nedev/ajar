<p align="center"><a href="https://viktor-nedev.github.io/ajar/"><img src="docs/screens/night.jpg" alt="A town house at night. It has 24 windows, one for each hour, and some of them stand open." width="100%"></a></p>

# Ajar

**The right hour to open a window.** Live at **[viktor-nedev.github.io/ajar](https://viktor-nedev.github.io/ajar/)**

HackTheCure 2026, track: Environmental Development.

On 30 January 2026 the air over Sofia held 10 µg/m³ of fine dust in the afternoon and 107 in the evening. Same street,
same window, ten times the dust. Air quality apps show the street. People sleep in rooms.

Ajar works out what happens **inside one room** over the next 24 hours: dust, traffic fumes, ozone, heat, cold and stale
air. Then it says when to open the window, when to leave it ajar, when to air for ten minutes and when to shut it. The
plan fits on a card for the fridge, in English or Bulgarian, for people who do not use apps.

No account, no sensor, no server, any city.

## What it does

| | |
|---|---|
| ![The toy window in the evening smog](docs/screens/window.jpg) | **Hold the window yourself.** Pull it open through one real evening in Sofia and watch the room fill with dust. Then let Ajar hold it. |
| ![Four doors with four neighbours](docs/screens/neighbours.jpg) | **Four neighbours, four plans.** The same day is not the same risk for a child with asthma, a grandmother under the roof, a newborn and a man with a weak heart. |
| ![The room with its settings](docs/screens/room.jpg) | **Your room.** Floor, window, sun, sleeping hours, air cleaner. |
| ![The steps and the temperature chart](docs/screens/steps.jpg) | **Your plan.** Every step says why, and what would happen if you did the opposite. |
| ![The printed card](docs/screens/card.jpg) | **The card.** Print it, save it as a picture, add reminders to a calendar or send a link. |

## Does it work?

We replayed **1,488 room-days** of real weather in 12 cities and let the plan compete with ordinary habits.
These are results of our model, not measurements in real homes.

| | Dusty days: PM2.5 indoors | Hours in stale air | Hot days: hottest at night |
|---|---:|---:|---:|
| **Ajar plan** | **30.9 µg/m³** | 13.4 | **29.2 °C** |
| Airing morning and evening | 33.7 | 12.1 | 30.6 |
| Always ajar | 53.2 | 0.3 | 30.7 |
| Always shut | 27.4 | 16.4 | 31.1 |

And where it does not help:

- On clean, mild days there is little to gain. Open the window and enjoy it.
- In a heatwave no window is enough. On 98% of hot days the room still passed the 24 °C that WHO advises for the night.
- With a badly wrong forecast, one of the three habits did better on 24% of days.

The whole table, city by city: [docs/backtest.md](docs/backtest.md).

We also held the model against sensors in two real homes, and it made us weaken our own window:
[docs/validation.md](docs/validation.md).

## How it works

1. **Outside.** Hourly forecast from [Open-Meteo](https://open-meteo.com/) and the Copernicus air model (CAMS).
2. **What gets in.** Wind and warmth push air through the opening. The formula by De Gids and Phaff was fitted to 33
   measurements on real buildings.
3. **What stays.** A mass balance and a small heat model, in steps of five minutes.
4. **What to do.** A search over four window positions for every hour. Nobody has to get up at night, and every plan airs
   the room at least once a day unless there is thick smoke outside.

More in [docs/model.md](docs/model.md). Every number and where we read it: [docs/evidence.md](docs/evidence.md).

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev       # the site
npm test          # 39 tests: physics, planner, data, page
npm run build     # static files in dist/
npm run backtest  # repeat the study (downloads past weather once)
```

```
src/engine/   physics, planner and explanations. No dependencies, no page
src/data/     forecast, five saved days, sources, results of the backtest
src/ui/       the building: hero, toy, neighbours, room, charts, card
tools/        backtest, screenshots, demo recorder (needs ffmpeg)
tests/        node --test
```

The site is plain JavaScript with Vite, GSAP and Lenis. The painted parts of the building are in `src/art/`; the windows,
the sky, the smog and the charts are moved by code. It works with a keyboard, with a screen reader and with reduced
motion, and shows a saved day when there is no connection.

## Privacy

There is no server of ours and no tracking. The browser asks Open-Meteo for the weather at the chosen city. The answers
about the room stay in the browser. In a shared link they travel after the `#`, which browsers do not send to servers.

## Safety

Ajar gives an estimate from a model. It is not a medical device and not medical advice. With a stove, gas heater or
fireplace never seal a room, and fit a carbon monoxide alarm. With small children fit a window guard first.

## Thanks

- Weather and air quality: [Open-Meteo.com](https://open-meteo.com/), CC BY 4.0. Air quality: CAMS ENSEMBLE data provider, Copernicus.
- Others think about windows too, and we learned from them: Breeze In, Open Your Windows and Coolhouse. By their own
  descriptions they tell you when the air outside is good, or use sensors at home. Ajar follows the room for a whole day.
- Fonts: Sofia Sans and Caveat, SIL Open Font License.

Code: [MIT](LICENSE).
