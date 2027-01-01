import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** The page that a downloaded game runs in, built on its own so that only what a game needs is in it. The Game Studio packs these files into a ZIP, beside the project. */
const slash = (x: string) => x.replace(/\\/g, '/');
/** What a game never does: opening strange files, reading PDFs, writing videos. */
const NEVER = [/\/node_modules\/(gifenc|jszip|gifuct-js|heic2any)\//, /\/src\/utils\/(pdfCore|imageCodecs)\./, /\/src\/studio\/io\//, /\/src\/registry\/tools\./, /\/src\/tools\/media\/HomeMenu\./, /\/ImageStudio\.tsx/];
function pieces(): Plugin {
  return {
    name: 'pieces', enforce: 'pre',
    async resolveId(id, by, o) { if (!by || id.startsWith('\0')) return null; const r = await this.resolve(id, by, { ...o, skipSelf: true }); return r && NEVER.some((n) => n.test(slash(r.id))) ? '\0never' : null; },
    load(id) { return id === '\0never' ? 'export default {};' : null; },
    generateBundle: { order: 'post', handler(_, bundle) { this.emitFile({ type: 'asset', fileName: 'files.json', source: JSON.stringify(Object.keys(bundle).filter((f) => f !== 'files.json')) }); } },
  };
}
export default defineConfig({ root: 'src/player', publicDir: false, base: './', plugins: [pieces(), react()], worker: { format: 'es' }, build: { rollupOptions: { shimMissingExports: true }, outDir: '../../dist/assets/pro/player', emptyOutDir: true, chunkSizeWarningLimit: 4000 } });
