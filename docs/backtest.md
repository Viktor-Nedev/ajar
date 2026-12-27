# Backtest: would the plan have helped?

We replayed real past days from Open-Meteo (CAMS air quality, ERA5 weather) in 12 cities, every third day of
December 2025 to February 2026 and June to August 2026, for two homes:

- a child with asthma, two people in the room, nobody home from 8 to 16;
- an older person alone on the top floor, home all day.

That gives **1488 room-days**. Every number below is the output of our model, not a measurement in a real room.
Run it yourself with `npm run backtest`.

## Dusty days (421 room-days)

Days on which an always-ajar room would average above 25 µg/m³ of PM2.5.

| | PM2.5 indoors, µg/m³ | Hours in stale air | Hottest at night, °C | Burden |
|---|---:|---:|---:|---:|
| Ajar plan | 29.3 | 13.3 | 22.3 | 115.3 |
| Ajar plan, wrong forecast | 30.4 | 12.8 | 22.3 | 117.1 |
| Morning and evening airing | 31.9 | 12.1 | 22.3 | 124.6 |
| Always ajar | 57.0 | 0.0 | 22.0 | 169.3 |
| Always shut | 25.9 | 16.4 | 22.5 | 119.2 |

The plan cuts the dust people breathe at home by **49%** against a window left ajar, and by **8%** against
airing the room every morning and evening. On 10% of these days it lets in at least 5% *more* dust than the
morning-and-evening habit, because it trades some dust for less heat or less stale air.

## Hot days (394 room-days)

Days on which a shut room would stay above 27 °C at night.

| | PM2.5 indoors, µg/m³ | Hours in stale air | Hottest at night, °C | Burden |
|---|---:|---:|---:|---:|
| Ajar plan | 15.9 | 3.6 | 29.2 | 152.3 |
| Ajar plan, wrong forecast | 16.3 | 3.7 | 29.2 | 155.4 |
| Morning and evening airing | 11.2 | 11.0 | 30.6 | 186.2 |
| Always ajar | 18.4 | 0.0 | 30.5 | 187.1 |
| Always shut | 8.8 | 16.5 | 31.1 | 199.3 |

A plan is not air conditioning: on 98% of these days the room still passes the 24 °C that WHO advises for the night.
That is why the site says so and sends people to a cooler place.

## All days

| | PM2.5 indoors, µg/m³ | Hours in stale air | Hottest at night, °C | Burden |
|---|---:|---:|---:|---:|
| Ajar plan | 14.1 | 7.4 | 23.4 | 72.2 |
| Ajar plan, wrong forecast | 14.5 | 7.2 | 23.4 | 73.7 |
| Morning and evening airing | 13.5 | 11.7 | 23.8 | 85.0 |
| Always ajar | 23.9 | 0.0 | 23.5 | 99.6 |
| Always shut | 10.9 | 16.5 | 24.1 | 88.0 |

"Burden" is the score the planner minimises (see [model.md](model.md)). It is a priority score, not a medical risk.
The plan asks for 2.5 moves a day on average.

## When it does not help

- On 269 clean and mild room-days there is little at stake. The plan scores 18.9 and a window simply left ajar 28.7, while dusty days start at 115.3. Nobody needs an app on such days.
- With a wrong forecast (dust off by a typical factor of 1.5 for hours on end, shifted by an hour or so, temperature off by 1.5 °C)
  the plan does worse than the best of the three habits on 24% of days. Of course, nobody knows in the morning which habit that will be.
- Always shut gives the least dust of all, 25.9 µg/m³ on dusty days, but leaves people in stale air for 16.4 hours a day.

## By city

| City | Dusty room-days | Less dust than always ajar | Hot room-days | Cooler nights than always shut |
|---|---:|---:|---:|---:|
| Sofia | 17 | 53% | 27 | 1.7 °C |
| Pernik | 12 | 54% | 9 | 2.1 °C |
| Skopje | 33 | 53% | 50 | 2.5 °C |
| Sarajevo | 50 | 54% | 13 | 2.4 °C |
| Kraków | 47 | 55% | 14 | 2.6 °C |
| Milan | 54 | 55% | 53 | 1.8 °C |
| Athens | 2 | too few days | 61 | 2.3 °C |
| Madrid | 1 | too few days | 57 | 1.1 °C |
| Toronto | 6 | 49% | 10 | 1.2 °C |
| Los Angeles | 19 | 52% | 29 | 2.8 °C |
| Santiago | 59 | 53% | 8 | 2.8 °C |
| Delhi | 121 | 41% | 63 | 1.3 °C |

Spread between days is large. On dusty days the saving against always ajar has a standard deviation of 15 percentage points.
