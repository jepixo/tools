/** What can be measured, and how much of the first unit one of each is. A `name` is what Intl calls it; `own` is a word of ours. */
export interface Unit { id: string; sign: string; by: number; name?: string; own?: 'gunta' | 'cent' | 'tola' | 'quintal' | 'tonne' | 'nmi' | 'cup' | 'tbsp' | 'tsp' | 'ukgal' | 'knot'; zero?: number }
export type Kind = 'length' | 'weight' | 'heat' | 'area' | 'volume' | 'speed' | 'time' | 'data' | 'energy' | 'pressure';
const u = (id: string, by: number, name?: string, sign = id, more: Partial<Unit> = {}): Unit => ({ id, sign, by, name, ...more });
const FT2 = 0.09290304, GAL = 3.785411784;

export const UNITS: Record<Kind, Unit[]> = {
  length: [u('cm', 0.01, 'centimeter'), u('in', 0.0254, 'inch'), u('ft', 0.3048, 'foot'), u('m', 1, 'meter'), u('km', 1000, 'kilometer'), u('mi', 1609.344, 'mile'), u('mm', 0.001, 'millimeter'), u('yd', 0.9144, 'yard'), u('µm', 1e-6, 'micrometer'), u('nmi', 1852, undefined, 'nmi', { own: 'nmi' })],
  weight: [u('kg', 1, 'kilogram'), u('lb', 0.45359237, 'pound'), u('g', 0.001, 'gram'), u('oz', 0.028349523125, 'ounce'), u('mg', 1e-6, 'milligram'), u('st', 6.35029318, 'stone'), u('tola', 0.0116638038, undefined, 'tola', { own: 'tola' }), u('q', 100, undefined, 'q', { own: 'quintal' }), u('t', 1000, undefined, 't', { own: 'tonne' })],
  heat: [u('C', 1, 'celsius', '°C', { zero: 273.15 }), u('F', 5 / 9, 'fahrenheit', '°F', { zero: 459.67 * (5 / 9) }), u('K', 1, undefined, 'K', { zero: 0 })],
  area: [u('ft2', FT2, undefined, 'ft²'), u('m2', 1, undefined, 'm²'), u('acre', 43560 * FT2, 'acre', 'ac'), u('ha', 10000, 'hectare'), u('gunta', 1089 * FT2, undefined, 'gunta', { own: 'gunta' }), u('cent', 435.6 * FT2, undefined, 'cent', { own: 'cent' }), u('yd2', 9 * FT2, undefined, 'yd²'), u('km2', 1e6, undefined, 'km²'), u('mi2', 1609.344 ** 2, undefined, 'mi²'), u('in2', FT2 / 144, undefined, 'in²'), u('cm2', 1e-4, undefined, 'cm²')],
  volume: [u('L', 1, 'liter'), u('mL', 0.001, 'milliliter'), u('cup', GAL / 16, undefined, 'cup', { own: 'cup' }), u('tbsp', GAL / 256, undefined, 'tbsp', { own: 'tbsp' }), u('tsp', GAL / 768, undefined, 'tsp', { own: 'tsp' }), u('floz', GAL / 128, 'fluid-ounce', 'fl oz'), u('gal', GAL, 'gallon'), u('ukgal', 4.54609, undefined, 'UK gal', { own: 'ukgal' }), u('m3', 1000, undefined, 'm³'), u('ft3', 28.316846592, undefined, 'ft³'), u('cm3', 0.001, undefined, 'cm³')],
  speed: [u('kmh', 1 / 3.6, 'kilometer-per-hour', 'km/h'), u('mph', 0.44704, 'mile-per-hour'), u('ms', 1, 'meter-per-second', 'm/s'), u('kn', 1852 / 3600, undefined, 'kn', { own: 'knot' }), u('fts', 0.3048, 'foot-per-second', 'ft/s')],
  time: [u('min', 60, 'minute'), u('h', 3600, 'hour'), u('s', 1, 'second'), u('day', 86400, 'day', 'd'), u('week', 604800, 'week', 'wk'), u('month', 31556952 / 12, 'month', 'mo'), u('year', 31556952, 'year', 'yr'), u('msec', 0.001, 'millisecond', 'ms')],
  data: [u('MB', 1024 ** 2, 'megabyte'), u('GB', 1024 ** 3, 'gigabyte'), u('KB', 1024, 'kilobyte'), u('TB', 1024 ** 4, 'terabyte'), u('B', 1, 'byte'), u('Mbit', 1e6 / 8, 'megabit'), u('Gbit', 1e9 / 8, 'gigabit'), u('kbit', 1000 / 8, 'kilobit'), u('bit', 1 / 8, 'bit')],
  energy: [u('kcal', 4184, undefined), u('kJ', 1000, undefined), u('J', 1, undefined), u('cal', 4.184, undefined), u('kWh', 3.6e6, undefined), u('Wh', 3600, undefined), u('BTU', 1055.05585262, undefined)],
  pressure: [u('bar', 1e5, undefined), u('psi', 6894.757293168, undefined), u('kPa', 1000, undefined), u('atm', 101325, undefined), u('mmHg', 133.322387415, undefined), u('Pa', 1, undefined), u('hPa', 100, undefined)],
};
export const KINDS = Object.keys(UNITS) as Kind[];

/** Disk makers count a kilobyte as 1,000 bytes, Windows and most phones' tools as 1,024. */
const size = (x: Unit, thousand: boolean) => (thousand && /^[KMGT]B$/.test(x.id) ? 1000 ** ('KMGT'.indexOf(x.id[0]) + 1) : x.by);
export function convert(n: number, from: Unit, to: Unit, thousand = false) {
  if (from.id === to.id) return n;
  if (from.zero !== undefined) return (n * from.by + from.zero - to.zero!) / to.by;
  return (n * size(from, thousand)) / size(to, thousand);
}
/** Up to eight figures that count, never more than a person can check. */
export const tidy = (n: number, locale?: string) => { if (!Number.isFinite(n)) return '—'; const r = Number(n.toPrecision(10)); if (Math.abs(r) < 1e-9 && Math.abs(n) > 0) return n.toExponential(4).replace(/\.?0+e/, 'e'); return Math.abs(r) >= 1e15 ? r.toExponential(6).replace(/\.?0+e/, 'e') : r.toLocaleString(locale, { maximumSignificantDigits: 10, maximumFractionDigits: 12 }); };

/** The words people type for a unit, beside its sign and its English name. */
const SAID: Record<string, string> = { metre: 'm', metres: 'm', meters: 'm', feet: 'ft', "'": 'ft', '"': 'in', inches: 'in', miles: 'mi', kilometre: 'km', kilometres: 'km', kms: 'km', centimetre: 'cm', centimetres: 'cm', cms: 'cm', millimetre: 'mm', yards: 'yd', kgs: 'kg', kilo: 'kg', kilos: 'kg', lbs: 'lb', grams: 'g', gm: 'g', gms: 'g', ounces: 'oz', stones: 'st', tolas: 'tola', quintal: 'q', quintals: 'q', ton: 't', tons: 't', tonne: 't', tonnes: 't', c: 'C', f: 'F', k: 'K', '°c': 'C', '°f': 'F', kelvin: 'K', sqft: 'ft2', 'sq ft': 'ft2', 'square feet': 'ft2', 'square foot': 'ft2', 'square meter': 'm2', 'square meters': 'm2', 'square metre': 'm2', 'square metres': 'm2', sqm: 'm2', 'sq m': 'm2', 'sq meter': 'm2', 'sq metre': 'm2', 'sq yd': 'yd2', gaj: 'yd2', 'square yard': 'yd2', 'square yards': 'yd2', acres: 'acre', hectares: 'ha', guntas: 'gunta', guntha: 'gunta', cents: 'cent', litre: 'L', litres: 'L', liters: 'L', ltr: 'L', ml: 'mL', cups: 'cup', tablespoon: 'tbsp', tablespoons: 'tbsp', teaspoon: 'tsp', teaspoons: 'tsp', gallons: 'gal', kmph: 'kmh', 'km/hr': 'kmh', 'm/s': 'ms', knots: 'kn', knot: 'kn', minutes: 'min', mins: 'min', hours: 'h', hr: 'h', hrs: 'h', seconds: 's', sec: 's', days: 'day', weeks: 'week', months: 'month', years: 'year', kb: 'KB', mb: 'MB', gb: 'GB', tb: 'TB', mbps: 'Mbit', calories: 'kcal', calorie: 'kcal', kj: 'kJ', joule: 'J', joules: 'J', kwh: 'kWh', btu: 'BTU' };
const FIND = new Map<string, [Kind, Unit]>();
for (const k of KINDS) for (const x of UNITS[k]) for (const w of [x.id.toLowerCase(), x.sign.toLowerCase(), x.name, x.name && `${x.name}s`]) if (w && !FIND.has(w)) FIND.set(w, [k, x]);
for (const [w, id] of Object.entries(SAID)) for (const k of KINDS) { const x = UNITS[k].find((y) => y.id === id); if (x) { FIND.set(w, [k, x]); break; } }
/** Reads "5 acres to sq ft", "72 f in c" or "kg to lb". */
export function asked(text: string): { n?: string; kind: Kind; from: string; to?: string } | null {
  const m = /^\s*(?:convert\s+)?([+-]?[\d.,]+)?\s*(.+?)(?:\s+(?:to|in|into|=)\s+(.+?))?\s*\??\s*$/i.exec(text ?? ''); if (!m) return null;
  const from = FIND.get(m[2].toLowerCase()), to = m[3] ? FIND.get(m[3].toLowerCase()) : undefined; if (!from || (!m[1] && !to) || (to && to[0] !== from[0])) return null;
  return { n: m[1], kind: from[0], from: from[1].id, to: to?.[1].id };
}
