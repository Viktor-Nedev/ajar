// What the phone says. The database only knows the hour, the room and the word for the window.
const THE = { bedroom: 'the bedroom', child: "the child's room", kitchen: 'the kitchen', living: 'the living room', study: 'the room under the roof', class: 'the classroom' };
const SAY = {
  burst: (room) => [`Air ${room} now`, 'Window wide open for ten minutes, then shut it again.'],
  ajar: (room) => [`Leave the window ajar in ${room}`, 'It can stay like this until the next ring.'],
  open: (room) => [`Open ${room} wide`, 'It can stay open until the next ring.'],
  shut: (room) => [`Shut the window in ${room}`, 'For a while the air is better inside.'],
  last: () => ['The bell has run out of plan', 'Open Ajar once, and it knows the next four days.'],
  test: () => ['This is the bell', 'It rings like this when a window is due.'],
  ring: (room, who) => [`${who || 'Somebody of your family'} is ringing`, 'Time to open a window?'],
};
export function messageFor({ what, room, by_name: who, id }) {
  const [title, body] = SAY[what](THE[room] ?? 'the room', who);
  return { title, body, room, what, tag: what === 'ring' ? `ring-${id}` : `bell-${room}`, did: ['burst', 'ajar', 'open'].includes(what) };
}
