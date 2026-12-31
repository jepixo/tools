import { createReadStream, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Tells index.html where the pixel animations are. The splash screen may ask for them before any of the app is there. */
function pixels(): Plugin {
  const file = 'src/app/pixels/play.ts'; let building = false;
  return {
    name: 'pixels',
    configResolved(c) { building = c.command === 'build'; },
    buildStart() { if (building) this.emitFile({ type: 'chunk', id: file, name: 'pixels' }); },
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const chunk = Object.values(bundle ?? {}).find((c) => c.type === 'chunk' && c.facadeModuleId?.replace(/\\/g, '/').endsWith(file));
        if (building && !chunk) throw new Error('The pixel animations have no file of their own.');
        return html.replace('__PIXELS__', chunk ? `./${chunk.fileName}` : `/${file}`);
      },
    },
  };
}

/** Python for the scripts of the 3D Studio. It looks for its files by name in one folder, so they keep their names and the folder has the version in it. */
function python(): Plugin {
  const from = 'node_modules/pyodide', folder = `python-${JSON.parse(readFileSync(`${from}/package.json`, 'utf8')).version}`, types: Record<string, string> = { 'pyodide.mjs': 'text/javascript', 'pyodide.asm.mjs': 'text/javascript', 'pyodide.asm.wasm': 'application/wasm', 'python_stdlib.zip': 'application/zip', 'pyodide-lock.json': 'application/json' };
  return {
    name: 'python',
    generateBundle() { for (const f of Object.keys(types)) this.emitFile({ type: 'asset', fileName: `${folder}/${f}`, source: readFileSync(`${from}/${f}`) }); },
    configureServer(s) { s.middlewares.use((q, r, next) => { const f = q.url?.split('?')[0].split(`/${folder}/`)[1]; if (!f || !types[f]) { next(); return; } r.setHeader('Content-Type', types[f]); createReadStream(`${from}/${f}`).pipe(r); }); },
  };
}

export default defineConfig({
  plugins: [react(), pixels(), python()],
  base: './',
  optimizeDeps: {
    exclude: ['@jsquash/avif', '@jsquash/jpeg', '@jsquash/png', '@jsquash/webp'],
  },
  // Built output and the docs site are not part of the app; rebuilding them should not reload it.
  server: {
    watch: { ignored: ['**/site/**', '**/docs/**', '**/dist/**', '**/.claude/**'] },
  },
  worker: {
    format: 'es',
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
  },
});
