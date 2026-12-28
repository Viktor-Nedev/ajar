// The cities on the board at the square. Each of them also gets a calendar that renews itself.
// id, name, latitude, longitude, language of its calendar
const ROWS = [
  ['sofia', 'Sofia', 42.70, 23.32, 'bg'], ['plovdiv', 'Plovdiv', 42.15, 24.75, 'bg'], ['varna', 'Varna', 43.21, 27.92, 'bg'], ['burgas', 'Burgas', 42.50, 27.47, 'bg'], ['ruse', 'Ruse', 43.85, 25.95, 'bg'],
  ['athens', 'Athens', 37.98, 23.73, 'el'], ['thessaloniki', 'Thessaloniki', 40.64, 22.94, 'el'], ['istanbul', 'Istanbul', 41.01, 28.98, 'tr'], ['ankara', 'Ankara', 39.93, 32.86, 'tr'],
  ['bucharest', 'Bucharest', 44.43, 26.10, 'ro'], ['cluj', 'Cluj-Napoca', 46.77, 23.59, 'ro'], ['belgrade', 'Belgrade', 44.80, 20.47, 'en'], ['skopje', 'Skopje', 42.00, 21.43, 'en'], ['sarajevo', 'Sarajevo', 43.85, 18.38, 'en'],
  ['zagreb', 'Zagreb', 45.81, 15.98, 'en'], ['budapest', 'Budapest', 47.50, 19.04, 'en'], ['vienna', 'Vienna', 48.21, 16.37, 'de'], ['prague', 'Prague', 50.09, 14.42, 'en'], ['krakow', 'Kraków', 50.06, 19.94, 'pl'], ['warsaw', 'Warsaw', 52.23, 21.01, 'pl'],
  ['kyiv', 'Kyiv', 50.45, 30.52, 'uk'], ['lviv', 'Lviv', 49.84, 24.03, 'uk'], ['vilnius', 'Vilnius', 54.69, 25.28, 'en'], ['helsinki', 'Helsinki', 60.17, 24.94, 'en'], ['stockholm', 'Stockholm', 59.33, 18.07, 'en'], ['oslo', 'Oslo', 59.91, 10.75, 'en'], ['copenhagen', 'Copenhagen', 55.68, 12.57, 'en'],
  ['berlin', 'Berlin', 52.52, 13.41, 'de'], ['munich', 'Munich', 48.14, 11.58, 'de'], ['zurich', 'Zurich', 47.38, 8.54, 'de'], ['amsterdam', 'Amsterdam', 52.37, 4.90, 'en'], ['brussels', 'Brussels', 50.85, 4.35, 'fr'], ['paris', 'Paris', 48.85, 2.35, 'fr'], ['lyon', 'Lyon', 45.76, 4.84, 'fr'],
  ['milan', 'Milan', 45.46, 9.19, 'it'], ['rome', 'Rome', 41.89, 12.51, 'it'], ['naples', 'Naples', 40.85, 14.27, 'it'], ['barcelona', 'Barcelona', 41.39, 2.16, 'es'], ['madrid', 'Madrid', 40.42, -3.70, 'es'], ['lisbon', 'Lisbon', 38.72, -9.13, 'pt'],
  ['london', 'London', 51.51, -0.13, 'en'], ['manchester', 'Manchester', 53.48, -2.24, 'en'], ['dublin', 'Dublin', 53.33, -6.25, 'en'],
  ['toronto', 'Toronto', 43.70, -79.42, 'en'], ['montreal', 'Montreal', 45.51, -73.59, 'fr'], ['vancouver', 'Vancouver', 49.25, -123.12, 'en'], ['new-york', 'New York', 40.71, -74.01, 'en'], ['chicago', 'Chicago', 41.85, -87.65, 'en'], ['los-angeles', 'Los Angeles', 34.05, -118.24, 'en'], ['houston', 'Houston', 29.76, -95.36, 'en'],
  ['mexico-city', 'Mexico City', 19.43, -99.13, 'es'], ['bogota', 'Bogotá', 4.61, -74.08, 'es'], ['sao-paulo', 'São Paulo', -23.55, -46.64, 'pt'], ['santiago', 'Santiago', -33.46, -70.65, 'es'],
  ['cairo', 'Cairo', 30.06, 31.25, 'en'], ['lagos', 'Lagos', 6.45, 3.39, 'en'], ['nairobi', 'Nairobi', -1.28, 36.82, 'en'], ['johannesburg', 'Johannesburg', -26.20, 28.04, 'en'],
  ['delhi', 'Delhi', 28.65, 77.23, 'en'], ['dhaka', 'Dhaka', 23.71, 90.41, 'en'], ['bangkok', 'Bangkok', 13.75, 100.50, 'en'], ['jakarta', 'Jakarta', -6.21, 106.85, 'en'], ['beijing', 'Beijing', 39.91, 116.40, 'en'], ['seoul', 'Seoul', 37.57, 126.98, 'en'], ['tokyo', 'Tokyo', 35.69, 139.69, 'en'], ['sydney', 'Sydney', -33.87, 151.21, 'en'],
];
export const CITIES = ROWS.map(([id, name, lat, lon, lang]) => ({ id, name, lat, lon, lang }));
