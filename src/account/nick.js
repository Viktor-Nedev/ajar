// What strangers see instead of a name: two ready words and a number, so nobody can write anything to anybody.
export const FIRST = ['Blue', 'Quiet', 'Early', 'Brave', 'Sunny', 'Windy', 'Copper', 'Brass', 'Golden', 'Velvet', 'Silver', 'Rainy', 'Cosy', 'Clever', 'Gentle', 'Lucky', 'Merry', 'Misty', 'Nimble', 'Polite', 'Rosy', 'Swift', 'Tidy', 'Warm'];
export const SECOND = ['Pigeon', 'Cat', 'Window', 'Kettle', 'Lantern', 'Sparrow', 'Tulip', 'Tram', 'Chimney', 'Balcony', 'Teapot', 'Swallow', 'Umbrella', 'Ladder', 'Violin', 'Bicycle', 'Acorn', 'Hedgehog', 'Robin', 'Candle', 'Shutter', 'Cloud', 'Fox', 'Otter'];

const inside = (n, size) => (Number.isInteger(n) && n >= 0 && n < size ? n : 0);
export const cleanNick = (nick) => [inside(nick?.[0], FIRST.length), inside(nick?.[1], SECOND.length), inside(nick?.[2], 100)];
export const freshNick = (random = Math.random) => [Math.floor(random() * FIRST.length), Math.floor(random() * SECOND.length), 1 + Math.floor(random() * 99)];
export const nickName = (nick) => { const [a, b, n] = cleanNick(nick); return `${FIRST[a]} ${SECOND[b]} ${n}`; };
