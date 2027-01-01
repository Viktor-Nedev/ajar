# Backtest: would the plan have helped?

We replayed real past days from Open-Meteo (CAMS air quality, ERA5 weather) in 12 cities, every third day of
December 2025 to February 2026 and June to August 2026, for two homes:

- a child with asthma, two people in the room, nobody home from 8 to 16;
- an older person alone on the top floor, home all day.

That gives **1488 room-days**. Every number below is the output of our model, not a measurement in a real room.
Run it yourself with `npm run backtest`.

## Dusty days (381 room-days)

Days on which an always-ajar room would average above 25 µg/m³ of PM2.5.

| | PM2.5 indoors, µg/m³ | Hours in stale air | Hottest at night, °C | Burden |
|---|---:|---:|---:|---:|
| Ajar plan | 30.9 | 13.4 | 22.4 | 122.5 |
| Ajar plan, wrong forecast | 32.1 | 12.9 | 22.4 | 124.5 |
| Morning and evening airing | 33.7 | 12.1 | 22.4 | 131.9 |
| Always ajar | 53.2 | 0.3 | 22.4 | 164.4 |
| Always shut | 27.4 | 16.4 | 22.6 | 126.6 |

The plan cuts the dust people breathe at home by **42%** against a window left ajar, and by **8%** against
airing the room every morning and evening. On 10% of these days it lets in at least 5% *more* dust than the
morning-and-evening habit, because it trades some dust for less heat or less stale air.

## Hot days (394 room-days)

Days on which a shut room would stay above 27 °C at night.

| | PM2.5 indoors, µg/m³ | Hours in stale air | Hottest at night, °C | Burden |
|---|---:|---:|---:|---:|
| Ajar plan | 15.8 | 3.5 | 29.2 | 153.7 |
| Ajar plan, wrong forecast | 16.1 | 3.6 | 29.3 | 156.8 |
| Morning and evening airing | 11.2 | 11.0 | 30.6 | 186.7 |
| Always ajar | 16.0 | 0.7 | 30.7 | 191.0 |
| Always shut | 8.8 | 16.5 | 31.1 | 199.8 |

A plan is not air conditioning: on 98% of these days the room still passes the 24 °C that WHO advises for the night.
That is why the site says so and sends people to a cooler place.

## All days

| | PM2.5 indoors, µg/m³ | Hours in stale air | Hottest at night, °C | Burden |
|---|---:|---:|---:|---:|
| Ajar plan | 14.2 | 6.6 | 23.4 | 72.7 |
| Ajar plan, wrong forecast | 14.6 | 6.6 | 23.4 | 74.2 |
| Morning and evening airing | 13.5 | 11.7 | 23.8 | 85.4 |
| Always ajar | 21.1 | 0.5 | 23.8 | 94.1 |
| Always shut | 10.9 | 16.5 | 24.1 | 89.0 |

"Burden" is the score the planner minimises (see [model.md](model.md)). It is a priority score, not a medical risk.
The plan asks for 2.3 moves a day on average.

## When it does not help

- On 308 clean and mild room-days there is little at stake. The plan scores 19.5 and a window simply left ajar 21.5, while dusty days start at 122.5. Nobody needs an app on such days.
- With a wrong forecast (dust off by a typical factor of 1.5 for hours on end, shifted by an hour or so, temperature off by 1.5 °C)
  the plan does worse than the best of the three habits on 24% of days. Of course, nobody knows in the morning which habit that will be.
- Always shut gives the least dust of all, 27.4 µg/m³ on dusty days, but leaves people in stale air for 16.4 hours a day.

## By city

| City | Dusty room-days | Less dust than always ajar | Hot room-days | Cooler nights than always shut |
|---|---:|---:|---:|---:|
| Skopje | 31 | 48% | 50 | 2.5 °C |
| Sofia | 14 | 49% | 27 | 1.7 °C |
| Pernik | 7 | 49% | 9 | 2.1 °C |
| Sarajevo | 43 | 49% | 13 | 2.4 °C |
| Kraków | 44 | 50% | 14 | 2.5 °C |
| Milan | 52 | 49% | 53 | 1.8 °C |
| Athens | 0 | too few days | 61 | 2.3 °C |
| Madrid | 0 | too few days | 57 | 1.1 °C |
| Toronto | 1 | too few days | 10 | 1.2 °C |
| Los Angeles | 12 | 44% | 29 | 2.8 °C |
| Delhi | 119 | 33% | 63 | 1.3 °C |
| Santiago | 58 | 47% | 8 | 2.8 °C |

## Person by person

The newborn and the pregnancy were added later, on the same days and cities, and are **not** part of the 1488 above. They are at home
all day, in an ordinary bedroom, the newborn together with both parents.

| | Days | With dust or heat | Dusty days: plan / morning and evening / always ajar / shut, µg/m³ | Hot nights: plan / always shut, °C |
|---|---:|---:|---:|---:|
| A child with asthma | 744 | 50% | 30.5 / 34.6 / 54.5 / 27.8 | 29.3 / 31.2 |
| An older person under the roof | 744 | 46% | 31.4 / 32.8 / 51.8 / 26.9 | 29.1 / 31 |
| A newborn | 744 | 57% | 39.4 / 32.6 / 52.1 / 26.7 | 28.3 / 31.7 |
| Somebody expecting a baby | 744 | 51% | 34.2 / 32.8 / 52.1 / 26.8 | 28.7 / 31.3 |

For a newborn the plan takes 24% of the dust away against a window left ajar, and makes the hottest hour of a hot night 3.4 °C cooler than a shut
window. Against airing in the morning and in the evening it is worse on dust (39.4 against 32.6 µg/m³), and better on stale air (13.7 against 21.3 hours on dusty days).

Spread between days is large. On dusty days the saving against always ajar has a standard deviation of 17 percentage points.
