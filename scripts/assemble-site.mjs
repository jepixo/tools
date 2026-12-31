// Builds the deployable folder: the app at /, the docs at /docs/.
// Run after `npm run build` and `npm run build` in docs/.
import { cpSync, existsSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const app = join(root, 'dist');
const docs = join(root, 'docs', 'dist');
const out = join(root, 'site');

for (const dir of [app, docs]) {
  if (!existsSync(join(dir, 'index.html'))) throw new Error(`Missing build output: ${dir}`);
}

rmSync(out, { recursive: true, force: true });
cpSync(app, out, { recursive: true });
cpSync(docs, join(out, 'docs'), { recursive: true });
// The docs show the icon of the app.
for (const f of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png']) cpSync(join(app, f), join(out, 'docs', f));

// The server (worker/) sends the app's pages to index.html; this rule would also swallow /docs 404s.
rmSync(join(out, '_redirects'), { force: true });

// Only one Cache-Control rule may match a path: Cloudflare joins duplicates with a comma.
const immutable = 'public, max-age=31536000, immutable';
const day = 'public, max-age=86400';
const rules = [
  ['/assets/*', immutable], // Vite output, content-hashed (JS, CSS, wasm)
  ['/docs/_astro/*', immutable], // Astro output, content-hashed
  ['/lib/*', day], // vendored libraries and wasm, not hashed
  ['/brand/*', day],
  ['/fonts/*', day],
];
writeFileSync(join(out, '_headers'), rules.map(([path, value]) => `${path}\n  Cache-Control: ${value}\n`).join('\n'));

// Workers static assets limits (free plan): 25 MiB per file, 20,000 files.
const files = readdirSync(out, { recursive: true }).map((f) => join(out, f)).filter((f) => statSync(f).isFile());
const tooBig = files.filter((f) => statSync(f).size > 25 * 1024 * 1024);
if (tooBig.length) throw new Error(`Over Cloudflare's 25 MiB per-file limit:\n${tooBig.join('\n')}`);
if (files.length > 20000) throw new Error(`${files.length} files is over Cloudflare's 20,000 file limit.`);
console.log(`site/ ready: ${files.length} files.`);
