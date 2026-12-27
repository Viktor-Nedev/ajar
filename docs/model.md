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
tilted by 10 cm: a slot on top and a triangle on each side. A closed window still leaks, see `LEAKAGE` in
[`constants.js`](../src/engine/constants.js).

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

## 4. How bad is an hour

Each hazard becomes a number that is about 1 at its guideline line:

- dust, NO₂ and ozone count from zero, because no safe level of PM2.5 has been found;
- heat counts above 24 °C at night and 27 °C by day, and grows faster than linearly;
- cold counts below 18 °C;
- stale air counts above 750 ppm of CO₂.

The person in the room changes the weights. They set priorities. They are not medical risk.

## 5. The plan

Four choices every hour: shut, a 10-minute airing, ajar, wide open. A beam search keeps the best candidates for each
window position, number of moves and "aired or not", and looks 30 hours ahead so that the end of the day stays honest. Every move has
a small price.

Rules that always hold:

- nobody gets up at night, and nobody touches the window while the home is empty;
- never wide open in an empty home, on a ground floor at night, in a storm or in heavy rain;
- at most six moves a day;
- at least one airing a day, because damp, germs and smells are not in the model but they are in the room. Only when
  PM2.5 outside never drops below 75 µg/m³ may the window stay shut all day.

Three habits are played through the same day: always ajar, always shut, and airing morning and evening. If a habit
that the household could really follow airs the room and scores better, the habit becomes the plan.

## 6. Why this hour

The reasons on the site are not written by hand. For each step we replay the day with only that step changed and quote
the hazard that would have grown most, at the hour where the difference is largest.

## 7. Checks

- [`tests/room.test.js`](../tests/room.test.js): the steady state matches the exact solution, and the share of outdoor
  dust indoors lies in the range measured in the MESA Air homes.
- [`tests/planner.test.js`](../tests/planner.test.js): the plan is never worse than a habit by its own score, and the rules hold.
- [`tests/data.test.js`](../tests/data.test.js): gaps in the forecast, and days with 23 and 25 hours.
- [`docs/backtest.md`](backtest.md): 1,488 room-days of real weather in 12 cities, also with a forecast that is wrong.

## 8. What it leaves out

Neighbouring rooms, doors, cooking, smoking, damp, pollen, noise, and the street in front of your house.
