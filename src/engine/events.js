// Things people do at home that change the air: frying, candles, laundry, guests.
// Dust in mg an hour, water in grams an hour, both while it lasts.

/**
 * frying: 89 mg/h is the mean of 160 tests in the LBNL compilation (Hu, Singer and Logue, 2012). Single tests
 *         differ by a factor of hundreds. The hood is not counted.
 * candles: 9 mg/h each, incense 200 mg/h (Ongwandee and Pipithakul, chamber tests), four candles or one stick.
 * laundry: 5 litres a load (Science Learning Hub, New Zealand), spread over 12 hours.
 * shower: 1.5 litres (same source), half of it in the bedroom next door is our guess.
 * guests: four more people for the evening.
 */
export const EVENTS = {
  frying: { name: 'Fry dinner', dust: 89, water: 600, hours: 1, clock: 19 },
  candles: { name: 'Light candles', dust: 36, water: 40, hours: 3, clock: 20 },
  incense: { name: 'Burn incense', dust: 200, water: 0, hours: 1, clock: 20 },
  laundry: { name: 'Dry laundry', dust: 0, water: 417, hours: 12, clock: 10 },
  shower: { name: 'Hot shower', dust: 0, water: 750, hours: 1, clock: 7 },
  guests: { name: 'Four guests', dust: 0, water: 0, hours: 4, clock: 18, people: 4 },
};

/** What is added to the air in a given clock hour. `list` holds names, or { id, clock } to move one. */
export function eventsAt(clock, list = []) {
  const sum = { dust: 0, water: 0, guests: 0 };
  for (const item of list) {
    const event = EVENTS[item.id ?? item];
    if (!event) continue;
    const since = (clock - (item.clock ?? event.clock) + 24) % 24;
    if (since >= event.hours) continue;
    sum.dust += event.dust; sum.water += event.water; sum.guests += event.people ?? 0;
  }
  return sum;
}
