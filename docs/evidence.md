# Evidence

Every number on the site and in the model, where we read it, and what we could not confirm.
Read in December 2026.

## Why it matters

| Claim | Source | Notes |
|---|---|---|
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

## The physics

| Part of the model | Value | Source |
|---|---|---|
| Air speed in an open window | `Um = √(0.001 U₁₀² + 0.0035 h ΔT + 0.01)`, flow `½ A Um` | De Gids and Phaff, as given in [Larsen et al. 2018](https://vbn.aau.dk/ws/files/284948171/Calculation_methods_for_single_sided_natural_ventilation_now_and_ahead.pdf), eq. 6 and 7. Fitted to 33 measurements on real buildings. |
| Leakage of a closed home | 0.18 and 0.45 air changes an hour | [EPA Exposure Factors Handbook, chapter 19](https://www.epa.gov/expobox/exposure-factors-handbook-chapter-19). "Draughty" (1.0) is our own assumption. |
| Loss of ozone indoors | 2.8 ± 1.3 per hour, 43 homes | [Weschler 2006](https://pmc.ncbi.nlm.nih.gov/articles/PMC1626413/) |
| Loss of NO₂ indoors | 0.11 to 1.4 per hour, we use 0.75 | [Logue et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC3888569/) |
| PM2.5 through cracks, and settling | p 0.3 to 1, k 0.1 to 5 per hour, we use 0.8 and 0.5 | Thatcher et al. 2003. Our pair is chosen so that the share indoors lands inside the MESA Air range. A test checks this. |

## Weather and air

[Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Air quality comes from the CAMS ENSEMBLE forecast of the Copernicus
programme: squares of about 11 km in Europe and 45 km elsewhere. It describes a town, not a street.

## What is our own assumption

- People breathe out 12 litres of CO₂ an hour asleep and 18 awake.
- The heat model stands for an older brick building with double glazing. Walls, roof and glass are typical values, not yours.
- The weights for each person (for example 1.6 for dust with a child with asthma) are priorities, not medical risk.
- Hazards are added up. Real bodies are not that simple.

## What nobody knows yet

We found no trial that tested timed window opening alone and measured health. So the site never promises fewer
attacks or fewer deaths. It says what the model says about the air in a room, and that this has not been measured
in real homes yet.
