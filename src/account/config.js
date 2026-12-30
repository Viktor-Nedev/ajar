// The database behind the doors (supabase/schema.sql). Both values are public by design: what a browser may read or write
// is decided by the rules in the database, never by this key. The secret key must not appear here or anywhere in the code.
// Empty them and Ajar works without a server: everything stays in the browser.
export const BASE = import.meta.env?.VITE_BASE_URL ?? 'https://zfxarwrgklnohjxflijd.supabase.co';
export const PUBLIC_KEY = import.meta.env?.VITE_BASE_KEY ?? 'sb_publishable_k2tjIYkIT0TaB7c4u-9nZw_yhsj-VBt';
/** The public half of the key that signs the bell. Without it the bell stays off. See docs/supabase.md. */
export const PUSH_KEY = import.meta.env?.VITE_PUSH_KEY ?? 'BBnbJhHl583lw-K6e4iX_SKCPrXtb8tckmEUVf6ZaDCUDIjyrtIB3MyyUPFFKMOgITVdDSSb_VjaFKAtmhnEJc8';
export const connected = Boolean(BASE && PUBLIC_KEY);
