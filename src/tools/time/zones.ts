/** Clock times around the world, from what the browser itself knows about time zones. */
const FORMS = new Map<string, Intl.DateTimeFormat>();
const wall = (zone: string) => { let f = FORMS.get(zone); if (!f) FORMS.set(zone, f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', era: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })); return f; };
export interface Clock { y: number; m: number; d: number; h: number; min: number }
export function clockIn(zone: string, at: number): Clock { const p = Object.fromEntries(wall(zone).formatToParts(at).map((x) => [x.type, x.value])); return { y: Number(p.year), m: Number(p.month), d: Number(p.day), h: Number(p.hour), min: Number(p.minute) }; }
const asUtc = (c: Clock) => Date.UTC(c.y, c.m - 1, c.d, c.h, c.min);
/** How many minutes a zone is ahead of UTC at a moment. */
export const aheadOf = (zone: string, at: number) => Math.round((asUtc(clockIn(zone, at)) - Math.floor(at / 60_000) * 60_000) / 60_000);
/** The moment a clock in a zone shows a time. A time that is skipped in spring becomes the one an hour on, and of a doubled one in autumn the first counts. */
export function momentOf(zone: string, c: Clock): number {
  const want = asUtc(c), tries = [aheadOf(zone, want - 86_400_000), aheadOf(zone, want + 86_400_000)].map((o) => want - o * 60_000);
  return tries.find((x) => asUtc(clockIn(zone, x)) === want) ?? tries[0];
}

export interface Place { id: string; zone: string; city: string; /** Other words it is found by. */ also: string }
/** Old names the browser still uses, and big cities that share a zone with another one. */
const NOW: Record<string, string> = { Calcutta: 'Kolkata', Saigon: 'Ho Chi Minh City', Katmandu: 'Kathmandu', Rangoon: 'Yangon', Kiev: 'Kyiv', Dacca: 'Dhaka', Godthab: 'Nuuk', Faeroe: 'Faroe', Ulan_Bator: 'Ulaanbaatar', Truk: 'Chuuk', Ponape: 'Pohnpei' };
const MORE: [zone: string, cities: string, also?: string][] = [
  ['Asia/Kolkata', 'Mumbai|Delhi|Bengaluru|Pune|Chennai|Hyderabad|Kochi|Ahmedabad', 'India IST'], ['America/New_York', 'Boston|Washington|Miami|Atlanta|Philadelphia', 'USA EST EDT Eastern'], ['America/Los_Angeles', 'San Francisco|Seattle|San Diego|Las Vegas', 'USA PST PDT Pacific California'], ['America/Chicago', 'Houston|Dallas|Austin', 'USA CST CDT Central Texas'], ['America/Denver', 'Salt Lake City', 'USA MST MDT Mountain'],
  ['Europe/London', 'Manchester|Edinburgh', 'UK England GMT BST'], ['Europe/Dublin', 'Limerick|Cork', 'Ireland GMT IST'], ['Europe/Berlin', 'Munich|Hamburg|Frankfurt|Cologne', 'Germany CET CEST'], ['Europe/Madrid', 'Barcelona|Valencia', 'Spain CET CEST'], ['Europe/Rome', 'Milan', 'Italy CET CEST'], ['Europe/Zurich', 'Geneva', 'Switzerland CET'], ['Europe/Istanbul', 'Ankara', 'Turkey'],
  ['Asia/Dubai', 'Abu Dhabi', 'UAE GST Gulf'], ['Asia/Riyadh', 'Jeddah|Mecca', 'Saudi Arabia AST'], ['Asia/Shanghai', 'Beijing|Shenzhen|Guangzhou', 'China CST'], ['Asia/Tokyo', 'Osaka|Kyoto', 'Japan JST'], ['Asia/Karachi', 'Lahore|Islamabad', 'Pakistan PKT'], ['Asia/Ho_Chi_Minh', 'Hanoi', 'Vietnam'],
  ['Australia/Sydney', 'Canberra', 'AEST AEDT'], ['Australia/Perth', '', 'AWST'], ['America/Toronto', 'Ottawa|Montreal', 'Canada EST'], ['America/Vancouver', '', 'Canada PST'], ['America/Sao_Paulo', 'Rio de Janeiro|Brasilia', 'Brazil BRT'], ['America/Mexico_City', '', 'Mexico CST'], ['Africa/Johannesburg', 'Cape Town|Durban', 'South Africa SAST'], ['Africa/Lagos', 'Abuja', 'Nigeria WAT'], ['Pacific/Auckland', 'Wellington', 'New Zealand NZST'], ['Asia/Singapore', '', 'SGT'], ['Asia/Kathmandu', '', 'Nepal NPT'], ['Asia/Dhaka', '', 'Bangladesh BST'], ['Asia/Colombo', '', 'Sri Lanka'],
];
const known = (zone: string) => { try { wall(zone); return true; } catch { return false; } };
/** The name a browser gives a zone may be the old one, such as Asia/Calcutta. */
const SAME = new Map<string, string>();
const same = (zone: string) => { let to = SAME.get(zone); if (!to) { try { to = new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone; } catch { to = zone; } SAME.set(zone, to); } return to; };
export const cityOf = (zone: string) => { const last = zone.split('/').at(-1)!; return NOW[last] ?? last.replace(/_/g, ' '); };
const place = (named: string, city: string, also = ''): Place => { const zone = same(named); return { id: `${zone}|${city}`, zone, city, also }; };
export const UTC = place('UTC', 'UTC', 'GMT Zulu');
let all: Place[] | undefined;
export function places(): Place[] {
  if (all) return all; const zones: string[] = (Intl as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? MORE.map(([z]) => z), words = new Map(MORE.map(([z, , also]) => [same(z), also ?? ''])), out: Place[] = [UTC];
  for (const z of zones) if (z.includes('/') && !z.startsWith('Etc/')) out.push(place(z, cityOf(z), [z.split('/')[0], words.get(same(z))].filter(Boolean).join(' ')));
  for (const [z, cities, also] of MORE) if (known(z)) for (const c of cities.split('|').filter(Boolean)) out.push(place(same(z), c, also));
  const had = new Set<string>(); return all = out.filter((p) => !had.has(p.city + p.zone) && had.add(p.city + p.zone)).sort((a, b) => (a === UTC ? -1 : b === UTC ? 1 : a.city.localeCompare(b.city)));
}
/** A place kept from before, or nothing if this browser does not know its zone. */
export function placeOf(id: string): Place | null { const [zone, city] = id.split('|'); if (!zone || !known(zone)) return null; const p = place(zone, city || cityOf(zone)); return places().find((x) => x.id === p.id) ?? p; }
export const here = (): Place => { const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; return zone === 'UTC' ? UTC : place(zone, cityOf(zone)); };

/** The stretches of a day, in minutes from its start, in which it is between two hours in every zone. The day is the one that `at` falls on in `zone`. */
export function shared(zone: string, zones: string[], at: number, from: number, to: number): [number, number][] {
  const c = clockIn(zone, at), start = momentOf(zone, { ...c, h: 0, min: 0 }), out: [number, number][] = [];
  for (let m = 0; m < 1440; m += 15) if (zones.every((z) => { const k = clockIn(z, start + m * 60_000), t = k.h * 60 + k.min; return t >= from * 60 && t + 15 <= to * 60; })) { const last = out.at(-1); if (last && last[1] === m) last[1] = m + 15; else out.push([m, m + 15]); }
  return out;
}
export const dayStart = (zone: string, at: number) => momentOf(zone, { ...clockIn(zone, at), h: 0, min: 0 });
