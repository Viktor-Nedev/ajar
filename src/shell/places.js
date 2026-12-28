// The town: every place, in the order in which they stand along the street.
const line = (d) => `<svg class="glyph-place" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const PLACES = [
  { id: 'school', path: 'school/', name: 'The school', what: 'Which break, and for how many minutes', icon: line('M3 10l9-5 9 5-9 5-9-5zM7 12.500V17c3 2.300 7 2.300 10 0v-4.500M21 10v6') },
  { id: 'nursery', path: 'nursery/', name: 'The nursery', what: 'Before a baby comes, and after', icon: line('M3 11h16a8 8 0 0 1-16 0zM11 11V4a8 8 0 0 1 8 7M19 11l2.500-3M7 20.500a1.300 1.300 0 1 0 0-.1M15 20.500a1.300 1.300 0 1 0 0-.1') },
  { id: 'building', path: '', name: 'The building', what: '24 windows, one for each hour', icon: line('M5 21V4h14v17M3 21h18M9 8h1.500M13.500 8H15M9 12h1.500M13.500 12H15M10 21v-4.500h4V21') },
  { id: 'home', path: 'home/', name: 'My home', what: 'All your rooms, four days ahead', icon: line('M3 11.500L12 4l9 7.500M5.500 10v10h13V10M12 20v-9M5.500 15h13') },
  { id: 'pharmacy', path: 'pharmacy/', name: 'The pharmacy', what: 'Cards for people without an app', icon: line('M9 3.500h6V9h5.500v6H15v5.500H9V15H3.500V9H9z') },
  { id: 'square', path: 'square/', name: 'The square', what: 'Sixty-six cities, hour by hour', icon: line('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.300l3.500 2') },
];

const root = document.documentElement.dataset.root ?? './';
export const here = document.documentElement.dataset.here ?? 'building';
export const linkTo = (id, hash = '') => `${root}${PLACES.find((p) => p.id === id).path}${hash}`;
export const MAP_ICON = line('M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500zM9 4v13.500M15 6.500V20');
