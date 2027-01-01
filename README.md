<p align="center"><a href="https://viktor-nedev.github.io/ajar/"><img src="docs/screens/night.jpg" alt="A town house at night. It has 24 windows, one for each hour, and some of them stand open." width="100%"></a></p>

# Ajar

**The right hour to open a window.** Live at **[viktor-nedev.github.io/ajar](https://viktor-nedev.github.io/ajar/)**, no account, nothing to buy, any city.

On 18 July 2026 smoke from forest fires lay over Toronto: 101 µg/m³ of fine dust at eight in the morning, 9 at four in the
afternoon. Same street, same window, ten times the dust. Air quality apps show the street. People sleep in rooms.

Ajar works out what happens **inside one room** over the next 24 hours: dust, traffic fumes, ozone, pollen, heat, cold,
damp and stale air. Then it says when to open the window, when to leave it ajar, when to air for ten minutes and when to
shut it, and why. The plan fits on a card for the fridge, in twelve languages, for people who do not use apps.

HackTheCure 2026. Built between 27 December and 2 January.

## Three tracks, three houses

| [![The game with the window in the morning smoke](docs/screens/window.jpg)](https://viktor-nedev.github.io/ajar/) | [![A nursery with nine numbered things to check](docs/screens/nursery.jpg)](https://viktor-nedev.github.io/ajar/nursery/) | [![A family chat with a claim about the pram, and the answer beside it: not true, and who says so](docs/screens/claim.jpg)](https://viktor-nedev.github.io/ajar/school/#claim) |
|---|---|---|
| **Environmental Development**<br>[The building](https://viktor-nedev.github.io/ajar/) | **Maternal, Child & Reproductive Health**<br>[The nursery](https://viktor-nedev.github.io/ajar/nursery/) | **Health Education & Misinformation**<br>[The school](https://viktor-nedev.github.io/ajar/school/) |
| Smoke, dust and heat are forecast for the street. People meet them in the bedroom, and nobody tells them when to open the window. | Heat and dirty air weigh most before birth and in the first weeks. Official advice gives a temperature. It cannot know this room, or today's weather. | "Plants clean the air." "You catch a cold from cold air." Much of what people believe about air is wrong, and the right answer is hard to find. |
| **Ajar** turns a public forecast into an hourly plan for one room and the person in it. It is [checked](#does-it-work) on 1,488 real room-days in 12 cities, and the days on which it fails are shown too. | **Ajar** makes a plan for pregnancy, for a newborn and for a child with asthma. It finds nine dangers in the room, with official advice for each, the best hour for the pram, and prints one page for the first week at home, in five languages. | Type what somebody sent you, and **Ajar** finds the nearest of twenty claims it has checked: true or not, why, and who says so. The answer goes back into the family chat as a picture, in five languages. For a class there is a lesson of 45 minutes with four experiments, and a timetable for the windows of a class. |

## Start here

Three minutes, five clicks:

1. **[Hold the window yourself](https://viktor-nedev.github.io/ajar/#window)** through one real evening of smog, and try to beat the plan.
2. **[Ask what happens if you fry dinner](https://viktor-nedev.github.io/ajar/#flat)** in a room like yours.
3. **[Check the nursery](https://viktor-nedev.github.io/ajar/nursery/)** for nine things that are not right.
4. **[Type what somebody sent you](https://viktor-nedev.github.io/ajar/school/#claim)** about air, and send the answer back.
5. **[Print a card](https://viktor-nedev.github.io/ajar/pharmacy/)** for somebody who has no smartphone.

Or let Mr Petrov from the ground floor show you around. He asks once, at the bottom right of the first page.

## Who is better off, and by how much

People whose bodies cope badly with dust and heat, and who spend most of the day at home. On about half of the replayed days there was
dust or heat to do something about. All numbers are results of our model on real past weather, not measurements in homes.

| | On dusty days, dust indoors with the window always ajar | With the plan | On hot nights, compared with a shut window |
|---|---:|---:|---:|
| A child with asthma | 54.5 µg/m³ | **30.5** | **1.9 °C cooler** |
| An older person under the roof | 51.8 µg/m³ | **31.4** | **1.9 °C cooler** |
| Somebody expecting a baby | 52.1 µg/m³ | **34.2** | **2.6 °C cooler** |
| A newborn | 52.1 µg/m³ | **39.4** | **3.4 °C cooler** |

A newborn shares the room with two parents, all day. There the plan trades some dust for fresh and cooler air: on dusty days, airing
only in the morning and in the evening let in less dust (32.6) but left the family in stale air for almost eight hours longer. Every row, with every
habit next to it: [docs/backtest.md](docs/backtest.md#person-by-person).

## How it reaches people

Those who need the plan most are the least likely to install anything. So it is made to travel through people they
already trust, and to end on paper.

| Who hands it over | What the person gets | Why it is easy |
|---|---|---|
| **A pharmacist**, with the medicine | The window card in big letters, in their language | [The pharmacy](https://viktor-nedev.github.io/ajar/pharmacy/) prints a sheet for the whole street in one go. A poster for the door carries a code that opens the plan for one's own room |
| **A midwife**, before going home | The page for the first week, for the door of the baby's room | One sheet in five languages, with the hours to air and nine things to check. The midwife prints ten or thirty at once: they leave a line for the name and carry a code for the hours of the day |
| **A teacher** | A timetable for the windows, a quiz and a lesson | Ready to print, and no meter is needed |
| **A town hall or a clinic** | A small window for its own website, and a calendar that renews itself | One line to copy, and no tracking |
| **Whoever gets a rumour in the family chat** | [An answer with its source](https://viktor-nedev.github.io/ajar/school/#claim), as a picture | It goes back the same way the rumour came, in the language of the family |
| **A daughter in another city** | A shared door: who has aired today, and a bell to ring at grandmother's | One code, no email |

| The page for the first week, here in Spanish | The window card for the fridge, in twelve languages |
|---|---|
| ![A page with the hours to air, nine checks for the room and the emergency numbers](docs/screens/week.jpg) | ![A fridge with the window card and magnets for twelve languages](docs/screens/card.jpg) |

## What is different

| | Looks at | Tells you |
|---|---|---|
| An air quality index, such as [AirNow](https://www.airnow.gov/) | The air outside, area by area | How clean it is |
| A window app, such as [Open Your Windows](https://openyourwindows.app/) | Weather, air and pollen outside | Open, maybe or keep closed, right now |
| A CO₂ meter | The room, this minute | That the air has gone stale |
| **Ajar** | What comes into one room, stays there and builds up over 24 hours | Which hours to open, how far and why, for the person who sleeps there. On a screen or on paper |

We did not find another tool that plans the air inside a room for a whole day and prints it for somebody without a phone. Others think about
windows too and we learned from them, also from Breeze In and Coolhouse.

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

**Against real sensors.** We also held the model against 1,741 night hours measured in two London homes by other
researchers. Measured inside: 4.0 µg/m³. Our model: 4.8. It follows single hours only weakly, and it showed that our window left ajar moved
too much air. We halved it, and our own headline number fell from 48% to 42%: [docs/validation.md](docs/validation.md).

## Can it keep going?

- **Cost.** The site is plain files, and everything is worked out in the browser. Forecasts are free and open. The part with accounts fits into a
  free plan and can be left out. One scheduled job refreshes 66 cities four times a day without anybody touching it.
- **Upkeep.** 146 tests and a search for layout faults on every page guard each change. The code is open, under the MIT licence.
- **Next.** Cheap sensors in thirty bedrooms for one winter, to measure how far off the model is. Nobody has yet tested timed window opening alone in a
  trial, so Ajar promises no fewer asthma attacks.

| What stands in the way | What we do about it |
|---|---|
| Forecasts are wrong, and too coarse for a street | The plan was also tested with a spoiled forecast. Sensors on nearby balconies can correct it, and the site says how sure it is |
| Every room is different | Two readings of a CO₂ meter tell the plan how leaky this one is |
| A translation with a mistake does harm | We ask that a native speaker reads a language once before anybody hands out cards in it |
| Somebody trusts the window too much | Every card names the point where a window is not enough, and when to call a doctor |

## The building

Every floor is one part of the answer.

| | |
|---|---|
| ![The game with the window in the evening smog](docs/screens/window.jpg) | **4. Beat Ajar.** Every day one real city and one real day from the archive, the same for everybody, and one try. Next to it five days to practise: smoke in Toronto, a heatwave in Athens, frost in Kraków, smog in Delhi and Sofia. You move the window, the room fills with dust, and at the end you get points and one lesson. |
| ![Six doors with six neighbours, one of them open](docs/screens/neighbours.jpg) | **3. The neighbours.** One day is not one risk. A child with asthma, a grandmother under the roof, a newborn, a man with a weak heart, a pregnant woman and a student with hay fever get six plans. Put any two side by side and read why they differ. |
| ![A bedroom with seven portraits on the wall, four gauges over the bed and a chest of drawers with the questions about the room](docs/screens/room.jpg) | **2. Your room.** Floor, window, sun, sleeping hours. Then "what if": fry dinner, light candles, dry laundry, invite guests, buy an air cleaner. The whole day is planned again. |
| ![A fridge with the window card and magnets for twelve languages](docs/screens/card.jpg) | **1. The fridge.** The plan as a card: twelve languages, three paper sizes, a code that opens the plan on a phone. Print it, save it as a picture or add it to a calendar. |
| ![A calendar of replayed days](docs/screens/calendar.jpg) | **G. The proof.** Every replayed day is a square, coloured by how much the plan helped. The days on which a habit did better are there too. Click one and the building plays it again. |
| ![A machine with three valves and a workbench with a home-made filter](docs/screens/cellar.jpg) | **B. The cellar.** Turn the valves for wind, cold and the window, and watch the gauges. Next to it, build a filter out of a fan and see what it does in your room. |

The intercom at the street door answers twenty questions, with a search.

## The town

Every place has its own page. The way there is a flight over the painted map of the town, and a door at the end of it.

| | |
|---|---|
| ![A painted map of the town seen from above, with six houses that can be opened](docs/screens/town.jpg) | **The map.** The folded map in the lift opens it on every page. Drag it, zoom it, or step out and walk through the streets as the face you have drawn, with eight things about the air to find on the way. It works with the keyboard, any key or click skips the flight, and with reduced motion the pages change at once. |
| ![A house cut open, with four rooms and a plan for each](docs/screens/home.jpg) | **[My home](https://viktor-nedev.github.io/ajar/home/).** Up to five rooms and four days ahead. A second address, for a grandmother in another city. A sleep and cough diary to print for the doctor. Two readings of a CO₂ meter tell the plan how leaky your room is. |
| ![A nursery with nine numbered things to check](docs/screens/nursery.jpg) | **[The nursery](https://viktor-nedev.github.io/ajar/nursery/).** Plans for pregnancy, a newborn and a child with asthma. A room check with nine dangers. The best hour for the pram. A page for the first week at home, in five languages. |
| ![A classroom with a chart of stale air on the blackboard](docs/screens/school.jpg) | **[The school](https://viktor-nedev.github.io/ajar/school/).** When to open the windows in every lesson and break, with the pupils on duty. "Somebody sent me this": type a claim, get the answer and its source in five languages. A game with the same twenty claims. A lesson of 45 minutes with four experiments. A logbook in which the class notes every airing and the reading of its CO₂ meter. |
| ![A pharmacy with a drawer for every language](docs/screens/pharmacy.jpg) | **[The pharmacy](https://viktor-nedev.github.io/ajar/pharmacy/).** Many cards on one sheet, a poster for the door, a list of who to call on a hot or smoggy day, a calendar that renews itself, and a small window for any website. |
| ![A station board with cities and their best hour](docs/screens/square.jpg) | **[The square](https://viktor-nedev.github.io/ajar/square/).** A station board and a map of 66 cities with the best hour in each. Dust sensors on nearby balconies correct the forecast for your streets. |

## My door

![A hall with a teal front door, a doormat, and a golden mirror in which somebody with curly hair wears a green scarf](docs/screens/door.jpg)

A plan is only worth something when somebody opens the window. So Ajar remembers, and gives a reason to come back.

- **I did it.** A button next to the plan of your room, on the board at home and in the hall behind your door. Each airing opens a small window in the calendar on the wall.
- **A face of your own.** A wardrobe with people of every age, hair, headscarves, hearing aids and glasses. It is put together in the browser out of painted parts, 537,600 ways before the colours, and kept as twelve small numbers, never as a photo. It stands on the map, flies with the pigeon and waits at the tram stop.
- **Pins** for the first airing, a week in a row, a safe nursery and more.
- **One real day a day.** The game has a new city every midnight UTC, and a result to share without spoiling it.

All of this lives in the browser and needs no server.

**One click on "Move in"** makes the door a real one, kept in a database (Supabase). Then it opens from every device, and people can do it
together: a family sees at once who has aired which room and can ring the bell at grandmother's, a class shares its logbook, a phone rings at
the right hour even with Ajar closed, the game has a list of the day, and the faces of visitors stand in front of the houses. `node tools/check-base.mjs` sends a guest and two strangers to break into that database, and every
try has to fail. How to set up your own, with the bell on the phone and a stand-in to try it all without the internet:
[docs/supabase.md](docs/supabase.md). Without a database these parts are hidden and nothing else is missing.

It all works on a phone, with a keyboard and with a screen reader. It can be added to the home screen, and without a connection it
opens the places you have seen with the last forecast, and says how old that is.

## Mr Petrov shows you around

![An old man with a flat cap stands on a card and explains the house with 24 windows, which is lit up while the rest of the page is dark. A pigeon sits on the frame](docs/screens/guide.jpg)

Nobody has to work this town out alone. On the first visit Mr Petrov asks once whether he may show it. He walks through the page one thing at a time and says what it is and what it is for, the pigeon lands on it, and everything can be tried while he talks. At the end he asks what brings you here and comes along to the right house.

He knows all seven pages. Later he waits in the lift, and at the bottom of a phone. He can read aloud, and he works with the keyboard and a screen reader.

## How it works

1. **Outside.** Hourly forecast from [Open-Meteo](https://open-meteo.com/) and the Copernicus air model (CAMS).
2. **What gets in.** Wind and warmth push air through the opening. The formula by De Gids and Phaff was fitted to 33
   measurements on real buildings.
3. **What stays.** A mass balance for dust, gases, CO₂ and water, and a small heat model, in steps of five minutes.
4. **What to do.** A search over four window positions for every hour. Nobody has to get up at night, and every plan airs
   the room at least once a day unless there is thick smoke outside.

More in [docs/model.md](docs/model.md). Every number and where we read it: [docs/evidence.md](docs/evidence.md).

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev       # the site
npm test          # 146 tests: physics, planner, data, languages, page, offline, diary, bell, streets, guide
node tools/check-base.mjs   # tries to break into the real database, and cleans up after itself
npm run try       # the site with accounts, against a stand-in for the database in memory
npm run build     # static files in dist/
npm run backtest  # repeat the study (downloads past weather once)
node tools/backtest.mjs family   # the same days for a newborn and a pregnancy
```

```
src/engine/   physics, planner, damp, classroom, game. No dependencies, no page
src/data/     forecast, sensors, cities, myths and answers with sources, results of the backtest
src/i18n/     the card in twelve languages
src/ui/       the building, floor by floor
src/places/   home, nursery, school, pharmacy, square, door
src/account/  diary of airings, pins, families and classes, the bell, the live town
src/avatar/   the wardrobe, the rules of what lies over what, and the faces
supabase/     tables, access rules, and the function that rings the bell
src/shell/    the lift, the guide, the map of the town, the flights between the pages, the city field
tools/        backtest, comparison with real homes, plans for 66 cities, the day of the game, screenshots,
              a search for layout faults on every page and screen size
tests/        node --test
```

The site is plain JavaScript with Vite, GSAP and Lenis. The painted parts are in `src/art/`; the windows, the sky, the smog and
the charts are moved by code. Four times a day a GitHub Action works out the plans for 66 cities and publishes them as
calendars, together with the day of the game. The database is optional and fits into a free plan. It costs nothing to run.

## Privacy

No tracking, no advertising, no cookies. The browser asks Open-Meteo for the weather at the chosen city, and
Sensor.Community for nearby sensors only when somebody presses the button. Rooms, health answers, the diary and the call list stay in the
browser. In a shared link the answers travel after the `#`, which browsers do not send to servers.

The list of the day and the faces on the map come from the database at Supabase, also for guests. It keeps nothing about a guest.
Only for people who move in:

- **It stores** a first name, a painted face (twelve numbers), the airings and the points of the day. An email only if somebody wants to open the door from another device.
- **Health answers never leave the browser** unless somebody presses "Carry my home to my other devices".
- **Strangers** see a face, a nickname made of two ready words and a number, and where that face walks on the map, but only after you step out into the street. There is no free text between strangers, only six ready greetings.
- **The bell** sends the hour and the room to the database, never the reason, and the message is encrypted for that one device.
- **"Delete everything"** on the doormat removes all of it at once. Every row is protected by [rules in the database](supabase/schema.sql).

## Safety

Ajar gives an estimate from a model. It is not a medical device and not medical advice. With a stove, gas heater or
fireplace never seal a room, and fit a carbon monoxide alarm. With small children fit a window guard first.

Before a clinic or a pharmacy hands out cards in a language, a native speaker should read that language once.

## Thanks

- Weather, air and pollen: [Open-Meteo.com](https://open-meteo.com/), CC BY 4.0. Air quality: CAMS ENSEMBLE data provider, Copernicus.
- Street sensors: the volunteers of [Sensor.Community](https://sensor.community/). Coastlines and borders: Natural Earth, public domain.
- Measured homes: Van Rooyen et al., [doi:10.17632/47gjkbm29h.2](https://doi.org/10.17632/47gjkbm29h.2), CC BY 4.0.
- Fonts: Sofia Sans and Caveat, SIL Open Font License.

Code: [MIT](LICENSE).
