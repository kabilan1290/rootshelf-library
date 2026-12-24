/* The wire: every message a visitor or the server can send. Little endian, fixed lengths. Two carry text: a portfolio link, which links.mjs has to pass, and what the librarian says (desk.mjs).
   Used by the server, the page and the tests, so there is one description of it. */
export const VERSION = 4;
export const C = { HELLO: 1, MOVE: 2, SIT: 3, WAVE: 4, READ: 5, AWAY: 6, FIVE: 7, LINK: 8, REPORT: 9, MIC: 10 };            // visitor to server
export const POINTS = 3, STEP = 100;                                                    // a move carries one to three places, a tenth of a second apart: a third of the messages
export const CLEN = { 1: [23], 2: [9, 17, 25], 3: [5], 4: [2], 5: [5], 6: [2], 7: [2], 9: [2], 10: [2, 10] };        // the lengths each one may have. A link: up to LINKMAX letters. The microphone may bring a number that is this visitor's for today (together.js)
export const LINKMAX = 200;
export const S = { WELCOME: 101, SNAP: 102, JOIN: 103, LEAVE: 104, SEAT: 105, DENY: 106, WAVE: 107, READ: 108, FULL: 109, OFFER: 110, FIVE: 111, LINK: 112, LINKED: 113, DESK: 114, SAY: 115, NOMIC: 116, WALK: 117 }; // WALK: where the librarian goes (roam.mjs). DESK: who has the librarian's microphone. SAY: his own words, never a visitor's
export const F = { RUN: 1, AIR: 2, CARRY: 4 };                                         // flags of a move
export const PERSON = 22, MOVED = 9, PING = 'p', PONG = 'o';                           // ping and pong are one letter, answered without waking a room
export const CLOSE = { BAD: 4000, FLOOD: 4008, FULL: 4009, OLD: 4010, IDLE: 4011, AWAY: 4012, ORIGIN: 4003 };
/* how long one may do nothing in the room before the place goes to someone else. Reading is doing something: with a book open only a forgotten one ends, much later. The page asks "Still there?" ASK before the end */
export const IDLE = 5 * 60000, READING = 45 * 60000, ASK = 30000;
/* seats and books travel as a short number made from their id, so a page and a server of different age still understand each other */
export function key(id) { if (!id) return 0; let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return (h >>> 0) || 1; }
const cm = v => Math.max(-32767, Math.min(32767, Math.round(v * 100))), TURN = Math.PI * 2;
export const angle = r => Math.round((((r % TURN) + TURN) % TURN) / TURN * 256) & 255, radians = a => a / 256 * TURN;
export function putMove(d, o, p) { d.setInt16(o, cm(p.x), true); d.setInt16(o + 2, cm(p.y), true); d.setInt16(o + 4, cm(p.z), true); d.setUint8(o + 6, angle(p.ry)); d.setUint8(o + 7, p.flags | 0); }
export function getMove(d, o, p = {}) { p.x = d.getInt16(o, true) / 100; p.y = d.getInt16(o + 2, true) / 100; p.z = d.getInt16(o + 4, true) / 100; p.ry = radians(d.getUint8(o + 6)); p.flags = d.getUint8(o + 7); return p; }
export function putPerson(d, o, p) { d.setUint8(o, p.id); d.setUint8(o + 1, p.look); d.setUint8(o + 2, p.first); d.setUint8(o + 3, p.last); putMove(d, o + 4, p); d.setUint32(o + 12, p.seat >>> 0, true); d.setUint32(o + 16, p.book >>> 0, true); d.setUint8(o + 20, p.away ? 1 : 0); d.setUint8(o + 21, 0); }
export function getPerson(d, o) { const p = getMove(d, o + 4); p.id = d.getUint8(o); p.look = d.getUint8(o + 1); p.first = d.getUint8(o + 2); p.last = d.getUint8(o + 3); p.seat = d.getUint32(o + 12, true); p.book = d.getUint32(o + 16, true); p.away = !!d.getUint8(o + 20); return p; }
/* names are picked by the server from these two lists. Nobody can type one */
export const FIRST = ['Sleepy', 'Quiet', 'Curious', 'Happy', 'Brave', 'Gentle', 'Lucky', 'Sunny', 'Clever', 'Cosy', 'Swift', 'Kind', 'Dreamy', 'Merry', 'Calm', 'Bright', 'Shy', 'Jolly', 'Tiny', 'Bold', 'Warm', 'Silent', 'Golden', 'Patient'];
export const LAST = ['Fox', 'Owl', 'Panda', 'Tiger', 'Heron', 'Otter', 'Sparrow', 'Turtle', 'Mongoose', 'Peacock', 'Rabbit', 'Gecko', 'Dolphin', 'Koel', 'Hedgehog', 'Squirrel', 'Lynx', 'Myna', 'Elephant', 'Badger', 'Robin', 'Moth', 'Penguin', 'Deer'];
export const LOOKS = 12, ACTS = ['wave', 'cheer', 'laugh', 'love', 'sad'], HALF = 0.31; // hoodie colours; what one can do for all to see; how far from the middle each stands for a high five
