// Usage: node scripts/snapshot.mjs 1.2.3
// Registers the version; the next `npm run build` snapshots the current pages into it.
import { readFileSync, writeFileSync } from 'node:fs';

const version = (process.argv[2] ?? '').replace(/^v/, '');
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(version)) throw new Error(`Not a version: "${process.argv[2]}"`);

const file = new URL('../versions.json', import.meta.url);
const versions = JSON.parse(readFileSync(file, 'utf8'));
// Starlight drops dots from URL segments, so the slug uses dashes.
const slug = `v${version.replaceAll('.', '-')}`.toLowerCase();

if (versions.some((v) => v.slug === slug)) {
  console.log(`${version} is already registered.`);
} else {
  writeFileSync(file, `${JSON.stringify([{ slug, label: `v${version}` }, ...versions], null, 2)}\n`);
  console.log(`Registered ${version} as ${slug}.`);
}
