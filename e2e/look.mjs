import { spawnSync } from 'node:child_process'; import fs from 'node:fs';
const r = spawnSync('npx', ['playwright', 'test', '--project=e2e', 'e2e/pixels.spec.ts', 'e2e/startup.spec.ts', 'e2e/look.spec.ts', '--reporter=list', ...process.argv.slice(2)], { stdio: 'inherit' });
if (fs.existsSync('shots')) for (const f of fs.readdirSync('shots')) { if (f.endsWith('.txt')) { console.log(`@@TXT ${f}\n${fs.readFileSync(`shots/${f}`)}`); continue; } const b = fs.readFileSync(`shots/${f}`).toString('base64'); for (let i = 0; i < b.length; i += 6000) console.log(`@@IMG ${f} ${String(i / 6000).padStart(4, '0')} ${b.slice(i, i + 6000)}`); }
process.exit(0);
