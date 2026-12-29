// Everything inside Ajar is worked out in Celsius. Only the words on the page change, for the few countries that read Fahrenheit.
const KEY = 'ajar:unit';
// The clock tells where somebody lives. The language does not: half the world reads English pages.
const FAHRENHEIT = /^(America\/(New_York|Detroit|Chicago|Denver|Phoenix|Boise|Los_Angeles|Anchorage|Juneau|Sitka|Nome|Adak|Yakutat|Metlakatla|Menominee|Puerto_Rico|Nassau|Cayman|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+|Louisville|Indianapolis)|US\/.+|Pacific\/(Honolulu|Guam|Palau|Saipan)|Africa\/Monrovia)$/;
export const readsFahrenheit = (zone) => FAHRENHEIT.test(zone);

let fahrenheit = false;
try { fahrenheit = (localStorage.getItem(KEY) ?? (readsFahrenheit(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '') ? 'f' : 'c')) === 'f'; } catch { /* no storage, or not a browser */ }

export const isFahrenheit = () => fahrenheit;
/** The page is drawn again from the start, so no number can be left behind in the other unit. */
export function setFahrenheit(on, { save = true } = {}) { fahrenheit = on; if (save) try { localStorage.setItem(KEY, on ? 'f' : 'c'); } catch { /* private mode */ } }

/** A temperature as a number in the unit of the reader. */
export const inUnit = (c) => (fahrenheit ? c * 1.8 + 32 : c);
/** A temperature with its sign: 21°. A real minus, and no "-0". */
export function deg(c, digits = 0) { const n = Number(inUnit(c).toFixed(digits)); return `${n < 0 ? '−' : ''}${Math.abs(n).toFixed(digits)}°`; }
/** A difference between two temperatures. */
export const gap = (c, digits = 1) => `${(fahrenheit ? c * 1.8 : c).toFixed(digits)}°`;
export const unitName = () => (fahrenheit ? '°F' : '°C');
