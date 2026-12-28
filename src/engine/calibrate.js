// Two readings of a cheap CO2 meter in an empty, shut room say how much air the room really leaks.
import { CO2_OUT } from './constants.js';

/**
 * CO2 in an empty room falls towards the level outside: C(t) = out + (C0 - out) e^(-a t).
 * Returns air changes per hour, or a reason why these readings cannot tell.
 */
export function airChangeFrom(first, second, minutes) {
  const [a, b, m] = [first, second, minutes].map(Number);
  if (![a, b, m].every(Number.isFinite)) return { error: 'Fill in all three numbers.' };
  if (m < 20) return { error: 'Leave at least 20 minutes between the two readings.' };
  if (a < 900) return { error: 'Start with stale air, above 900 ppm. In the morning, after a night with the window shut, is best.' };
  if (b >= a) return { error: 'The second reading has to be lower. Is the room empty, with the door shut?' };
  if (b < CO2_OUT + 60) return { error: 'The room has already emptied out. Take the second reading earlier.' };
  const ach = Math.log((a - CO2_OUT) / (b - CO2_OUT)) / (m / 60);
  if (ach > 4) return { error: 'That is too fast for a shut room. Was a window or a door open?' };
  return { ach: Math.max(0.03, Math.round(ach * 100) / 100) };
}

export const describeLeak = (ach) => (ach < 0.3 ? 'a tight room, it needs you to air it' : ach < 0.7 ? 'an average room' : 'a draughty room, it airs itself a little');
