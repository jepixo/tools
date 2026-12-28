export interface Asked { pattern: string; flags: string; text: string; put?: string }
export interface Hit { at: number; text: string; groups: [name: string, text: string | undefined][] }
export interface Found { hits: Hit[]; /** Counted past the ones that are listed. */ count: number; put?: string; wrong?: string }
export const MOST = 2000;
export function search({ pattern, flags, text, put }: Asked): Found {
  try {
    const re = new RegExp(pattern, flags), every = new RegExp(pattern, flags.includes('g') ? flags : `${flags}g`), hits: Hit[] = []; let count = 0; if (!pattern) return { hits, count, put: put === undefined ? undefined : text };
    for (const m of text.matchAll(every)) { if (count++ < MOST) { const names = new Map(Object.keys(m.groups ?? {}).map((n) => [n, false])); hits.push({ at: m.index, text: m[0], groups: m.slice(1).map((g, i) => { const n = [...names].find(([k, used]) => !used && m.groups![k] === g)?.[0]; if (n) names.set(n, true); return [n ?? String(i + 1), g]; }) }); } }
    return { hits, count, put: put === undefined ? undefined : text.replace(re, put.replace(/\\n/g, '\n').replace(/\\t/g, '\t')) };
  } catch (e) { return { hits: [], count: 0, wrong: e instanceof Error ? e.message.replace(/^Invalid regular expression: /, '') : String(e) }; }
}
export const READY: [key: 'mail' | 'link' | 'number' | 'date' | 'phone' | 'pin' | 'pan' | 'gstin' | 'colour' | 'double', pattern: string, flags: string][] = [
  ['mail', String.raw`\b[\w.%+-]+@[\w-]+(?:\.[\w-]+)+\b`, 'gi'], ['link', String.raw`https?:\/\/[^\s<>"']+`, 'gi'], ['number', String.raw`-?\d+(?:[.,]\d+)*`, 'g'], ['date', String.raw`\b(\d{4})-(\d{2})-(\d{2})\b`, 'g'], ['phone', String.raw`(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b`, 'g'], ['pin', String.raw`\b[1-9]\d{2}\s?\d{3}\b`, 'g'],
  ['pan', String.raw`\b[A-Z]{5}\d{4}[A-Z]\b`, 'g'], ['gstin', String.raw`\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[\dA-Z]\b`, 'g'], ['colour', String.raw`#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b`, 'gi'], ['double', String.raw`\b(\p{L}+)\s+\1\b`, 'giu'],
];
