# Does the model agree with real homes?

Partly. It gets the level right at night, it does not follow single hours well, and it made us change our own window.

We compared the model with sensors that stood in two London homes for months: a flat (February to June 2021) and a
terraced house (September 2021 to April 2022). Both logged fine dust outside and in the living room, CO₂ in the bedrooms, and a
magnet on every window said when it was open. We did not collect these data.

> Van Rooyen et al., *Longitudinal environmental and ventilation practice data from seven occupied homes in England*,
> Mendeley Data, V2, [doi:10.17632/47gjkbm29h.2](https://doi.org/10.17632/47gjkbm29h.2), CC BY 4.0.

Run it yourself: download the files and `node tools/validate.mjs <folder>`. The script says which files it needs.

## Fine dust at night

From 01:00 to 06:00 nobody fries or lights candles, so what is inside came in from outside. 1,741 hours.

| µg/m³ of PM2.5 | Outside | Measured inside | Our model | Typical miss | Typical miss if inside = outside |
|---|---:|---:|---:|---:|---:|
| Input: CAMS air data, as on the site | 11.1 | 4.0 | 4.8 | 1.7 | 5.1 |
| Input: the sensor outside each home | 15.3 | 4.0 | 6.1 | 2.0 | 6.9 |

"Typical miss" is the median of the hourly errors.

- The level is about right with the same air data that the site uses, a little too high.
- Hour by hour the model follows the room only weakly: the correlation is 0.28. Doors, neighbours and the
  sensors themselves, which are cheap optical ones, are not in the model.
- By day the comparison breaks down, because people cook and the sensor sees it. That is why the site lets you add cooking.

## How fast a room airs

When people leave a room, CO₂ falls. The slope says how many times an hour the air is replaced. We took every smooth fall of 25
minutes. Numbers are quartiles, air changes per hour.

| | Falls | Measured | Model |
|---|---:|---:|---:|
| Flat, bedroom, shut | 198 | 0.25 / 0.37 / 0.46 | 0.45 |
| House, bedroom 1, shut | 730 | 0.22 / 0.30 / 0.40 | 0.45 |
| House, bedroom 2, shut | 890 | 0.20 / 0.26 / 0.36 | 0.45 |
| Flat, bedroom, open | 64 | 1.1 / 2.1 / 2.7 | 1.8 / 2.0 / 2.1 |
| House, bedroom 1, open | 116 | 0.5 / 0.9 / 1.3 | 1.5 / 2.1 / 2.3 |
| House, bedroom 2, open | 94 | 0.5 / 0.7 / 1.2 | 2.0 / 2.7 / 3.1 |

**What we changed.** Before, our window left ajar moved twice the air shown in the model column, which was 1.7 to 7
times more than measured. We halved it. After that the saving in our own [backtest](backtest.md) fell from 48% to 42%
less dust against a window left ajar. That is the number on the site now.

**What we did not change.** Shut, these rooms are tighter than our "ordinary" setting. Two homes are too few to move it for everybody, so
the site has a tool instead: two readings of a CO₂ meter, and the plan uses the leak of *your* room.

## How to read this

- Two homes in one city, both with fairly new windows. Older houses leak more.
- The magnets say open or shut, not how wide. Fast airings empty the room before 25 minutes are over and drop out of the list, so
  the "open" rows lean towards small gaps.
- The logger notes do not explain the codes. We read 1 as shut, because in the house every window and the front door show 1 for 97 to 100% of November
  to March, and because the reed switch in the logger closes when the magnet is near.
- One more home in the data set has all the sensors, but the notes do not say which magnet sits on which window. We left it out.
