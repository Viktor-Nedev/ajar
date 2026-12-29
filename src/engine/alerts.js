import { deg } from '../data/units.js';
import { LIMITS } from './constants.js';

/**
 * Things a window cannot solve, or that matter more than any plan.
 * Returned in order of urgency; `level` is 'danger' or 'care'.
 */
export function makeAlerts(plan, { fire = false } = {}) {
  const { summary, positions, day } = plan;
  const list = [];
  const opens = positions.some((p) => p !== 'closed');
  if (summary.tempMax > LIMITS.heatDanger) {
    list.push({ id: 'heat', level: 'danger', title: 'This room gets dangerously hot',
      text: `Even with the best plan it reaches ${deg(summary.tempMax)}. Spend the hottest hours somewhere cooler, drink water, and check on people who live alone. Confusion, fainting or hot dry skin is an emergency.` });
  }
  if (fire) {
    list.push({ id: 'fire', level: 'danger', title: 'You burn something indoors',
      text: 'Never block vents or seal the room while a stove, boiler or fireplace is lit. Carbon monoxide has no smell. Fit an alarm, and if it sounds, or people get headaches together, open everything and go outside.' });
  }
  if (summary.pm25 > 35) {
    list.push({ id: 'smog', level: 'care', title: 'Shutting the window is not enough today',
      text: `The room would still average ${Math.round(summary.pm25)} µg/m³ of fine dust. An air cleaner sized for the room, even a home-made box with filters and a fan, does more than any window.` });
  }
  if (opens && (day.household.profile === 'baby' || day.household.profile === 'asthma')) {
    list.push({ id: 'child', level: 'care', title: 'A child lives here',
      text: 'Fit a window restrictor or guard before you follow a plan that opens windows. An insect screen does not hold a child.' });
  }
  if (summary.tempMin < LIMITS.cold - 0.5) {
    list.push({ id: 'cold', level: 'care', title: 'The room gets cold',
      text: day.household.profile === 'baby' ? `It dips to ${deg(summary.tempMin)}. The NHS advises ${deg(16)} to ${deg(20)} where a baby sleeps, checked with a thermometer.` : `It dips to ${deg(summary.tempMin)}. WHO suggests at least ${deg(LIMITS.cold)}, and more for older people.` });
  }
  if (summary.dampHours >= 6) {
    list.push({ id: 'damp', level: 'care', title: 'A cold corner is getting damp',
      text: `For about ${summary.dampHours} hours the coldest corner of the wall stays above 80% humidity, and mould can grow there. Dry laundry in another room, put lids on pots, and pull furniture away from outer walls.` });
  }
  if (summary.pollen > 0 && day.household.profile === 'hayfever' && day.hours.slice(0, 24).some((h) => h.pollen > 1)) {
    list.push({ id: 'pollen', level: 'care', title: 'A lot of pollen today',
      text: 'Pollen comes in on hair and clothes as well. Shower and change when you come home, and dry laundry indoors, in a room you can air.' });
  }
  return list;
}
