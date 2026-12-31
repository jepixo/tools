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

export default defineConfig({
  plugins: [react(), pixels()],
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
    emptyOutDir: true, minify: false,
    chunkSizeWarningLimit: 1500,
  },
});
