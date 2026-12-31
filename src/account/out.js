// Has the visitor stepped out into the street? Kept in this browser until they go back inside.
const KEY = 'ajar:street:v1';
export const isOut = () => { try { return localStorage.getItem(KEY) === 'out'; } catch { return false; } };
export function setOut(yes) { if (isOut() === yes) return; try { localStorage.setItem(KEY, yes ? 'out' : 'in'); } catch { /* private mode */ } dispatchEvent(new Event('ajar-out')); }
