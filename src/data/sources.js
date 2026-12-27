// Every number on the page, and where it was read. More detail in docs/evidence.md.
export const SOURCES = [
  { fact: 'Hourly air quality: CAMS European forecast (11 km) and CAMS global forecast (45 km). ', source: 'Open-Meteo Air Quality API, CAMS ENSEMBLE', url: 'https://open-meteo.com/en/docs/air-quality-api' },
  { fact: 'Hourly temperature, wind, rain and sun. ', source: 'Open-Meteo Forecast API', url: 'https://open-meteo.com/en/docs' },
  { fact: 'Air speed through an open window, fitted to 33 measurements. ', source: 'De Gids and Phaff, in Larsen et al. 2018, Aalborg University', url: 'https://vbn.aau.dk/ws/files/284948171/Calculation_methods_for_single_sided_natural_ventilation_now_and_ahead.pdf' },
  { fact: 'Air that leaks through a closed home: 0.18 and 0.45 changes an hour. ', source: 'US EPA, Exposure Factors Handbook, chapter 19', url: 'https://www.epa.gov/expobox/exposure-factors-handbook-chapter-19' },
  { fact: 'Share of outdoor fine dust found indoors: 0.62 ± 0.21. ', source: 'MESA Air study, 2012', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3385439/' },
  { fact: 'How fast ozone dies out on indoor surfaces: 2.8 ± 1.3 an hour in 43 homes. ', source: 'Weschler 2006', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1626413/' },
  { fact: 'How fast NO₂ dies out indoors. ', source: 'Logue et al. 2014', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3888569/' },
  { fact: 'Daily guideline levels: PM2.5 15, NO₂ 25, ozone 100 µg/m³. ', source: 'WHO global air quality guidelines, 2021', url: 'https://www.who.int/publications/i/item/9789240034228' },
  { fact: 'Keep rooms below 32° by day and 24° by night in a heatwave. ', source: 'WHO, heatwave advice', url: 'https://www.who.int/news-room/questions-and-answers/item/heatwaves-how-to-stay-cool' },
  { fact: 'At least 18° indoors in winter. ', source: 'WHO housing and health guidelines, 2018', url: 'https://www.ncbi.nlm.nih.gov/books/NBK535281/' },
  { fact: 'Sleep suffers when CO₂ in the bedroom passes 1,150 ppm. ', source: 'Fan et al. 2023, Technical University of Denmark', url: 'https://doi.org/10.1016/j.scitotenv.2023.163805' },
  { fact: '222,000 early deaths in the EU in 2024 from fine dust above the WHO guideline. ', source: 'European Environment Agency, November 2026', url: 'https://www.eea.europa.eu/en/newsroom/news/updated-data-shows-over-220-000-premature-deaths-attributable-to-fine-particle-air-pollution' },
  { fact: '62,775 heat deaths in Europe in the summer of 2024. ', source: 'Janoš et al., Nature Medicine 2025', url: 'https://doi.org/10.1038/s41591-025-03954-7' },
  { fact: 'Americans spend about 90% of their time indoors. ', source: 'US EPA, indoor air quality', url: 'https://www.epa.gov/report-environment/indoor-air-quality' },
];
