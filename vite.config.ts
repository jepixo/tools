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
        return html.replace('__PIXELS__', chunk ? `/${chunk.fileName}` : `/${file}`);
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

/* The code only the audio, video, 3D, sculpt and live studios use goes to assets/pro/, which the server hands only to a paid plan.
   Whatever anything free also imports stays where it is. */
const PRO = ['src/tools/audio/AudioStudioTool.tsx', 'src/tools/video/VideoStudioTool.tsx', 'src/tools/video/mesh/Solid3DTool.tsx', 'src/tools/video/sculpt/SculptStudioTool.tsx', 'src/tools/live/LiveStudioTool.tsx'];
let paidOnly = new Set<string>();
/** Packages are anyone's to download; only our own code decides where a file goes. */
const own = (ids: string[]) => ids.filter((id) => !id.includes('node_modules'));
function studios(): Plugin {
  return {
    name: 'studio-code',
    apply: 'build',
    buildEnd() {
      const ids = [...this.getModuleIds()], paid = new Set(ids.filter((id) => PRO.some((p) => id.replace(/\\/g, '/').endsWith(p)))), free = new Set<string>();
      const queue = ids.filter((id) => this.getModuleInfo(id)?.isEntry);
      for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
        if (free.has(id) || paid.has(id)) continue;
        free.add(id); const info = this.getModuleInfo(id); if (info) queue.push(...info.importedIds, ...info.dynamicallyImportedIds);
      }
      paidOnly = new Set(ids.filter((id) => !free.has(id)));
      if (paid.size !== PRO.length) this.error('A studio that is to be locked was not found.');
    },
  };
}

export default defineConfig({
  plugins: [react(), pixels(), python(), studios()],
  base: '/',
  optimizeDeps: {
    exclude: ['@jsquash/avif', '@jsquash/jpeg', '@jsquash/png', '@jsquash/webp'],
  },
  // Built output and the docs site are not part of the app; rebuilding them should not reload it.
  server: {
    // The server half (worker/) runs beside this one: npx wrangler dev
    proxy: { '/api': 'http://localhost:8787' },
    watch: { ignored: ['**/site/**', '**/docs/**', '**/dist/**', '**/.claude/**'] },
  },
  worker: {
    format: 'es',
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    rolldownOptions: { output: { chunkFileNames: (c) => (own(c.moduleIds).length && own(c.moduleIds).every((id) => paidOnly.has(id)) ? 'assets/pro/[name]-[hash].js' : 'assets/[name]-[hash].js') } },
  },
});
