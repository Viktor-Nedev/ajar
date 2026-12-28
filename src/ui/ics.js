// Calendar reminders for the moments when somebody has to touch the window (RFC 5545).
const stamp = (unix) => new Date(unix * 1000).toISOString().replace(/[-:]|\.\d+/g, '');
const escape = (text) => text.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');

/** Lines may not be longer than 75 bytes, and a letter must not be cut in half. */
export function fold(line) {
  const size = (text) => new TextEncoder().encode(text).length;
  const out = []; let current = '';
  for (const char of line) {
    if (size(current + char) > (out.length ? 74 : 75)) { out.push(current); current = ''; }
    current += char;
  }
  out.push(current);
  return out.join('\r\n ');
}

/** events: [{ start, minutes, title, text }] with start in unix seconds. `every`: hours after which a subscribed calendar should ask again. */
export function makeCalendar(events, { now = Date.now() / 1000, name = 'Ajar', tag = 'ajar', every = 0 } = {}) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ajar//Window plan//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escape(name)}`];
  if (every) lines.push(`REFRESH-INTERVAL;VALUE=DURATION:PT${every}H`, `X-PUBLISHED-TTL:PT${every}H`);
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${stamp(e.start)}-${e.minutes}@${tag}`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(e.start)}`, `DTEND:${stamp(e.start + e.minutes * 60)}`,
      `SUMMARY:${escape(e.title)}`, `DESCRIPTION:${escape(e.text)}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(e.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
