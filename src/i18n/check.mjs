// Verifies every locale has every message key, placeholder and tool entry.
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const locales = ['hi', 'mr', 'ta', 'de', 'es', 'ml'];
const load = async (contents) => {
  const res = await build({ stdin: { contents, resolveDir: here, loader: 'ts' }, bundle: true, write: false, format: 'esm', logLevel: 'error' });
  return import(`data:text/javascript;base64,${Buffer.from(res.outputFiles[0].contents).toString('base64')}`);
};

const en = await load("import ui from './locales/en/ui'; import shell from './locales/en/shell'; import studio from './locales/en/studio'; import small from './locales/en/small'; import film from './locales/en/film'; import apart from './locales/en/apart'; import quick from './locales/en/quick'; export default { ...ui, ...shell, ...studio, ...small, ...film, ...apart, ...quick };");
const toolIds = [...readFileSync(new URL('../registry/tools.tsx', import.meta.url), 'utf8').matchAll(/^\s+id: '([^']+)'/gm)].map((m) => m[1]);
if (!toolIds.length) throw new Error('No tool ids found in the registry');

const placeholders = (msg) =>
  [...new Set(Object.values(typeof msg === 'string' ? { other: msg } : msg).flatMap((s) => s.match(/\{\w+\}/g) ?? []))].sort().join();
const problems = [];

for (const locale of locales) {
  const { default: bundle } = await load(`export { default } from './locales/${locale}';`);
  for (const [key, source] of Object.entries(en.default)) {
    const msg = bundle.messages[key];
    if (msg === undefined || msg === '') problems.push(`${locale}: missing ${key}`);
    else if (placeholders(msg) !== placeholders(source)) problems.push(`${locale}: placeholders differ in ${key}`);
  }
  for (const key of Object.keys(bundle.messages)) if (!(key in en.default)) problems.push(`${locale}: unknown key ${key}`);
  for (const id of toolIds) {
    const entry = bundle.tools[id];
    if (!entry?.[0] || !entry?.[1]) problems.push(`${locale}: missing tool ${id}`);
  }
  for (const id of Object.keys(bundle.tools)) if (!toolIds.includes(id)) problems.push(`${locale}: unknown tool ${id}`);
}

if (problems.length) {
  console.error(problems.slice(0, 50).join('\n'));
  console.error(`\n${problems.length} i18n problem(s).`);
  process.exit(1);
}
console.log(`i18n ok: ${Object.keys(en.default).length} messages and ${toolIds.length} tools in ${locales.length + 1} locales.`);
