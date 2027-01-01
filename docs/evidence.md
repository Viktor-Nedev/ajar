# Evidence

Every number on the site and in the model, where we read it, and what we could not confirm.
Read in December 2026.

## Why it matters

| Claim | Source | Notes |
|---|---|---|
| 4.5 million premature deaths worldwide in 2023 are attributable to outdoor air pollution. 99% of people live where the WHO guideline levels are not met | [WHO fact sheet, 23 December 2026](https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health) | All outdoor pollution, not only fine dust, and not only what a window could change. |
| 222,000 premature deaths in the EU in 2024 are attributable to PM2.5 above the WHO guideline | [European Environment Agency, November 2026](https://www.eea.europa.eu/en/newsroom/news/updated-data-shows-over-220-000-premature-deaths-attributable-to-fine-particle-air-pollution) | The EEA changed its method in 2026, so this is not comparable with earlier reports, which gave just over 180,000 for 2023. |
| 62,775 heat-related deaths in Europe in the summer of 2024 (95% CI 36,765 to 84,379) | [Janoš et al., Nature Medicine 2025](https://doi.org/10.1038/s41591-025-03954-7) | Per million people, Greece had the highest rate (574) and Bulgaria the second (530). |
| On average 0.62 ± 0.21 of outdoor PM2.5 is found indoors | [MESA Air, 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3385439/) | A large sample of US homes. Older European flats may differ. |
| Americans spend about 90% of their time indoors | [US EPA](https://www.epa.gov/report-environment/indoor-air-quality) | A US figure. We say so on the site. |

## Lines we compare the room with

| Line | Value | Source |
|---|---|---|
| PM2.5, 24 hours | 15 µg/m³ | [WHO global air quality guidelines, 2021](https://www.who.int/publications/i/item/9789240034228) |
| NO₂, 24 hours | 25 µg/m³ | same |
| Ozone, 8 hours | 100 µg/m³ | same |
| Heat, daytime | below 32 °C | [WHO, heatwave advice](https://www.who.int/news-room/questions-and-answers/item/heatwaves-how-to-stay-cool) |
| Heat, night | below 24 °C | same |
| Cold | at least 18 °C | [WHO housing and health guidelines, 2018](https://www.ncbi.nlm.nih.gov/books/NBK535281/) |
| CO₂ while asleep | no effect below 750 ppm, sleep affected above 1,150 ppm | [Fan et al. 2023](https://doi.org/10.1016/j.scitotenv.2023.163805) |

The planner also starts to count daytime heat from 27 °C, the thermostat advice in the WHO heat fact sheet.

| CO₂ in a classroom | up to 1,000 ppm is fine, above 2,000 ppm is not acceptable | German Environment Agency (UBA), advice for schools |
| Where a baby sleeps | 16 to 20 °C | [NHS, safer sleep](https://www.nhs.uk/conditions/baby/caring-for-a-newborn/reduce-the-risk-of-sudden-infant-death-syndrome/) |
| Cold corner of the wall | 80% humidity, above it mould can grow | Common line in building physics. Why it matters: [WHO, dampness and mould, 2009](https://www.who.int/publications/i/item/9789289041683) |
| Pollen, daily mean | "high" from alder 100, birch 70, grass 50, mugwort 15, ragweed 11 grains per m³ | MeteoSwiss, pollen classes |

## The physics

| Part of the model | Value | Source |
|---|---|---|
| Air speed in an open window | `Um = √(0.001 U₁₀² + 0.0035 h ΔT + 0.01)`, flow `½ A Um` | De Gids and Phaff, as given in [Larsen et al. 2018](https://vbn.aau.dk/ws/files/284948171/Calculation_methods_for_single_sided_natural_ventilation_now_and_ahead.pdf), eq. 6 and 7. Fitted to 33 measurements on real buildings. |
| Leakage of a closed home | 0.18 and 0.45 air changes an hour | [EPA Exposure Factors Handbook, chapter 19](https://www.epa.gov/expobox/exposure-factors-handbook-chapter-19). "Draughty" (1.0) is our own assumption. |
| Loss of ozone indoors | 2.8 ± 1.3 per hour, 43 homes | [Weschler 2006](https://pmc.ncbi.nlm.nih.gov/articles/PMC1626413/) |
| Loss of NO₂ indoors | 0.11 to 1.4 per hour, we use 0.75 | [Logue et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC3888569/) |
| PM2.5 through cracks, and settling | p 0.3 to 1, k 0.1 to 5 per hour, we use 0.8 and 0.5 | Thatcher et al. 2003. Our pair is chosen so that the share indoors lands inside the MESA Air range. A test checks this. |

| Water in the air | four sleeping people 1.12 litres a night, a load of laundry 5 litres, a shower 1.5 litres | Science Learning Hub, New Zealand |
| Frying | 89 mg of PM2.5 an hour, the mean of the tests. Homes differ by a factor of up to 350 | Hu, Singer and Logue 2012, Lawrence Berkeley National Laboratory, report LBNL-5890E |
| Candles and incense | 9 mg an hour for a candle, 154 to 255 for incense | [Ongwandee and Pipithakul 2010](https://ph01.tci-thaijo.org/index.php/aer/article/view/9702), chamber tests |
| People in a classroom | CO₂ an hour for a pupil and a teacher | NIST Technical Note 2213, table 1 |
| Home-made filters | 189 m³ of clean air an hour with one filter, 681 with four and a ring | [US EPA](https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors), tested with wildfire smoke. The page gives 111 and 401 without a unit. We read them as cubic feet a minute, the usual unit there. |
| The same box elsewhere | 1,020 to 1,450 m³ an hour, about 58 dollars of parts | [Dal Porto et al. 2022](https://doi.org/10.1080/02786826.2022.2054674). We use the lower EPA numbers. |

## Pregnancy, babies and children

Official advice only. The site sends people to a midwife or a doctor, and does not promise fewer illnesses.

| Claim | Source | Notes |
|---|---|---|
| More early births where there was more fine dust or ozone in 19 of 24 studies, lower birth weight in 25 of 29 | [Bekkar et al., JAMA Network Open 2020](https://doi.org/10.1001/jamanetworkopen.2020.8243) | A review of US studies. They show a link, not a cause, and give no pooled size. |
| Pregnant women are at higher risk in the heat | [UK government, keep cool at home](https://www.gov.uk/government/publications/beat-the-heat-resources-for-hot-weather/beat-the-heat-keep-cool-at-home-checklist) | |
| 309,000 children under five died in 2021 from smoke of open fires and simple stoves | [WHO, household air pollution](https://www.who.int/news-room/fact-sheets/detail/household-air-pollution-and-health) | |
| Overheating and smoke raise the risk of sudden infant death | [NHS, safer sleep](https://www.nhs.uk/conditions/baby/caring-for-a-newborn/reduce-the-risk-of-sudden-infant-death-syndrome/) | |
| A baby sleeps on the back, on a firm flat mattress, with no pillow and no loose blanket | [NHS, safe sleep advice for babies](https://www.nhs.uk/best-start-in-life/baby/baby-basics/newborn-and-baby-sleeping-advice-for-parents/safe-sleep-advice-for-babies/) | |
| Windows of small children open less than 6.5 cm, blind cords tied up | [NHS, baby and toddler safety](https://www.nhs.uk/conditions/baby/first-aid-and-safety/safety/baby-and-toddler-safety/) | A screen does not hold a child: [US CPSC, 2026](https://www.cpsc.gov/Newsroom/News-Releases/2026/CPSC-Urges-Families-to-Protect-Children-During-National-Window-Safety-Week) |
| Babies in a pram breathe up to 44% more pollution than their parents, a cover cuts small particles by up to 39% | [Sharma and Kumar 2020](https://doi.org/10.1016/j.envint.2020.105671), University of Surrey | 89 trips in one English town. |
| Smoke stays in the air for hours, even with a window open, and spreads through the home | [NHS, passive smoking](https://www.nhs.uk/live-well/quit-smoking/passive-smoking-protect-your-family-and-friends/) | |
| Some pollutants are often two to five times higher indoors than outdoors | [US EPA, indoor air quality](https://www.epa.gov/report-environment/indoor-air-quality) | |
| No direct sun before six months, never a blanket over the pram | [NHS, safety in the sun](https://www.nhs.uk/conditions/baby/first-aid-and-safety/safety/safety-in-the-sun/) | |

## School

| Claim | Source | Notes |
|---|---|---|
| Air every 20 minutes for about five, with all windows wide open, and in every break | German Environment Agency (UBA) | Written during the COVID years, against germs. |
| Pupils worked 12% faster in fresher air | [Wargocki et al. 2020](https://doi.org/10.1016/j.buildenv.2020.106749) | For CO₂ falling from 2,100 to 900 ppm, pooled from several studies. |

The twenty claims of "Somebody sent me this" and "Myth or fact" carry their source next to each answer, in [`myths.js`](../src/data/myths.js). The other four
languages are in [`i18n/myths.js`](../src/i18n/myths.js): our own translations, not read by a native speaker of each, so the English text leads. The
three questions for a claim we have not checked follow [MedlinePlus, evaluating health information](https://medlineplus.gov/evaluatinghealthinformation.html).
The twenty answers of the intercom are in [`answers.js`](../src/data/answers.js).

## Weather and air

[Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Air quality comes from the CAMS ENSEMBLE forecast of the Copernicus
programme: squares of about 11 km in Europe and 45 km elsewhere. It describes a town, not a street. Pollen comes from the same place,
for Europe only.

[Sensor.Community](https://sensor.community/) adds the street: cheap sensors on balconies. We leave out indoor and broken ones, take the
middle of at least three, and never let them move the forecast by more than a factor of two, because they read too high in damp air.

## What is our own assumption

- People breathe out 12 litres of CO₂ an hour asleep and 18 awake.
- The heat model stands for an older brick building with double glazing. Walls, roof and glass are typical values, not yours.
- The weights for each person (for example 1.6 for dust with a child with asthma) are priorities, not medical risk.
- Hazards are added up. Real bodies are not that simple.
- An air cleaner in "what if" gives 200 m³ of clean air an hour, a common size for one room.
- The points of the game and the hours for the pram are our own sorting, not a medical score.

## What nobody knows yet

We found no trial that tested timed window opening alone and measured health. So the site never promises fewer
attacks or fewer deaths. It says what the model says about the air in a room, and that this has not been measured
in real homes yet.
