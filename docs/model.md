# How the model works

One room, one window, 24 hours, steps of five minutes. The code is in [`src/engine`](../src/engine) and has no
dependencies, so it runs the same in the browser, in the tests and in the backtest.

## 1. Air through the window

For one window on one side of a room, De Gids and Phaff measured how fast air moves in the opening:

```
Um = √(0.001 · U₁₀² + 0.0035 · h · |Tin − Tout| + 0.01)      m/s
Q  = ½ · A · Um                                              m³/s
```

`U₁₀` is the wind, `h` the height of the window, `A` the free opening. Wide open is the whole sash. Ajar is a sash
tilted by 10 cm: a slot on top and a triangle on each side. The formula was measured on windows that stand wide open. For ajar we count
half of it, because that is closer to what sensors saw in [real bedrooms](validation.md). A closed window still leaks, see `LEAKAGE` in
[`constants.js`](../src/engine/constants.js). Two readings of a CO₂ meter replace that guess with the leak of your own room
([`calibrate.js`](../src/engine/calibrate.js)).

## 2. Dust, fumes, ozone and CO₂

```
dC/dt = (a_cracks · p + a_window) · Cout − (a + k + cleaner / V) · C
```

`a` is air changes an hour, `p` the share that survives the trip through cracks, `k` the loss to surfaces. Each
five-minute step is solved exactly, so the result does not drift. CO₂ has no loss and people as a source.

## 3. Heat

Two temperatures: the air with the furniture, and the heavy walls. Heat goes through walls, glass, roof and the
window. Sun comes through the glass by direction and hour. Curtains are drawn when it is hot and the sun is on the
window. In the heating season a heater holds 20 °C.

## 4. Water, pollen, and what people do

Water comes from the dew point outside, from people (about 40 g an hour asleep), and from laundry, cooking and showers. Walls and fabrics soak it up and give it
back. The coldest corner of the outer wall sits at `Tout + 0.7 · (Tin − Tout)`. Above 80% humidity there, mould can
grow. The code is in [`damp.js`](../src/engine/damp.js).

Pollen is the sum over species of grains outside divided by the daily mean that MeteoSwiss calls high. It comes through the open window
and settles fast. There is a pollen forecast for Europe only.

Frying, candles, incense, laundry, showers and guests add dust, water or people for the hours they last. The amounts and
where they come from are in [`events.js`](../src/engine/events.js). Frying differs by a factor of hundreds between homes, so read it
as "a lot", not as a number.

The "what if" buttons on the second floor add one of these to today and search for a new plan. The site compares the two plans in numbers. It never puts
the trial into a shared link, so nobody gets a card for a dinner that was not cooked.

## 5. How bad is an hour

Each hazard becomes a number that is about 1 at its guideline line:

- dust, NO₂ and ozone count from zero, because no safe level of PM2.5 has been found;
- heat counts above 24 °C at night and 27 °C by day, and grows faster than linearly;
- cold counts below 18 °C;
- stale air counts above 750 ppm of CO₂;
- damp counts when the cold corner passes 80%;
- pollen counts only for people who react to it.

The person in the room changes the weights. They set priorities. They are not medical risk.

## 6. The plan

Four choices every hour: shut, a 10-minute airing, ajar, wide open. A beam search keeps the best candidates for each
window position, number of moves and "aired or not", and looks 30 hours ahead so that the end of the day stays honest. Every move has
a small price.

Rules that always hold:

- nobody gets up at night, and nobody touches the window while the home is empty;
- never wide open in an empty home, on a ground floor at night, in a storm or in heavy rain;
- at most six moves a day;
- at least one airing a day, because germs and smells are not in the model but they are in the room. Only when
  PM2.5 outside never drops below 75 µg/m³ may the window stay shut all day.

Three habits are played through the same day: always ajar, always shut, and airing morning and evening. If a habit
that the household could really follow airs the room and scores better, the habit becomes the plan.

Several days are planned one after the other: each starts with the air, the walls and the window that the day before left. A
classroom gets its own planner in steps of five minutes ([`school.js`](../src/engine/school.js)), because thirty people use up the air of a lesson in twenty
minutes.

## 7. Why this hour

The reasons on the site are not written by hand. For each step we replay the day with only that step changed and quote
the hazard that would have grown most, at the hour where the difference is largest.

## 8. The same engine in other places

- **Two flats, one sky** ([`compare.js`](../src/engine/compare.js)): two people, the same weather. The reasons come from the answers that differ and count most.
- **The machine in the cellar** ([`machine.js`](../src/engine/machine.js)): the steady state of the formulas above, for one wind, one temperature and one opening.
- **The filter on the bench**: the room keeps its window plan and gets the clean air of the box, so the numbers show the box alone. "Try it in my room" then
  plans the day again.
- **The calendar in the hall** ([`almanac.js`](../src/data/almanac.js)): the days of the [backtest](backtest.md) one by one. Clicking a day loads its real weather
  and plans it again for your room.
- **The game** ([`game.js`](../src/engine/game.js)): your window and the plan through the same day, scored by the same burden.
- **Street sensors** ([`sensors.js`](../src/data/sensors.js)): the forecast is bent towards the middle of the sensors within 6 km, fully now and half after six hours.

## 9. Checks

- [`tests/room.test.js`](../tests/room.test.js): the steady state matches the exact solution, and the share of outdoor
  dust indoors lies in the range measured in the MESA Air homes.
- [`tests/planner.test.js`](../tests/planner.test.js): the plan is never worse than a habit by its own score, and the rules hold.
- [`tests/data.test.js`](../tests/data.test.js): gaps in the forecast, and days with 23 and 25 hours.
- [`tests/more.test.js`](../tests/more.test.js): damp, cooking, pollen, four days, the classroom, street sensors.
- [`tests/machine.test.js`](../tests/machine.test.js), [`tests/compare.test.js`](../tests/compare.test.js), [`tests/game.test.js`](../tests/game.test.js),
  [`tests/almanac.test.js`](../tests/almanac.test.js): the cellar, the two flats, the game and the past days.
- [`tests/offline.test.js`](../tests/offline.test.js): an old forecast is only used when no new one comes, and it says its age.
- [`docs/validation.md`](validation.md): the model next to sensors in two real homes.
- [`docs/backtest.md`](backtest.md): 1,488 room-days of real weather in 12 cities, also with a forecast that is wrong.

## 10. What it leaves out

Neighbouring rooms, doors, smoking, noise, and the street in front of your house. Street sensors nearby help with the last one where there are any.
