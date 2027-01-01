import React, { useSyncExternalStore } from 'react';
import { IconDeviceGamepad2, IconDownload } from '@tabler/icons-react';
import { toast } from '../../../ui';
import { bundle } from '../../media/pack';
import { packVideo } from '../keep';
import { usedIn } from '../lines';
import { useStudio, type Studio } from '../studio';
import { plays } from './play';

/** A game as files that run by themselves: a page, the pieces of the studio that it needs, and the project. */
const HOME = `${import.meta.env.BASE_URL}assets/pro/player/`, safe = (s: string) => s.trim().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, '-') || 'game';
const get = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url.split('/').at(-1)} could not be loaded`); return r.blob(); };
/** What a phone shows on its home screen: the picture of the game, square. */
const icon = (from: HTMLCanvasElement) => { const c = document.createElement('canvas'), n = 512, k = Math.min(from.width, from.height) || 1; c.width = c.height = n; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.drawImage(from, (from.width - k) / 2, (from.height - k) / 2, k, k, 0, 0, n, n); return new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/png')); };
export async function webGame(s: Studio): Promise<Blob> {
  const { default: Zip } = await import('jszip'), zip = new Zip(), name = s.name.trim() || 'Game', needs = new Set([s.root, ...(s.root.lines ?? []).map((l) => l.project)].flatMap((p) => [...usedIn(p)])), assets = s.assets.filter((a) => a.kind === 'audio' || needs.has(a.id)), p = packVideo(s.root, assets, [], true, s.engine.reels, s.engine.picture, 0), files: [string, Blob][] = []; for (const [k, f] of p.files) files.push([k, await f()]);
  const list = (await (await get(`${HOME}files.json`)).text().then((t) => JSON.parse(t))) as string[], own = [...new Set(['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold'].map((w) => `Lexend-${w}`))], fonts = [...own, ...['AbrilFatface-Regular', 'LeagueSpartan-Bold', 'LeagueSpartan-Regular', 'PressStart2P-Regular', 'Silkscreen-Bold', 'Silkscreen-Regular'].filter((f) => JSON.stringify(s.root).replace(/[^a-z0-9]/gi, '').toLowerCase().includes(f.split('-')[0].toLowerCase()))];
  await Promise.all([...list.map(async (f) => { const b = await get(HOME + f); zip.file(f, f === 'index.html' ? (await b.text()).replace('<title>Game</title>', `<title>${name.replace(/[<&]/g, '')}</title>`) : b); }), ...fonts.map(async (f) => zip.file(`fonts/${f}.ttf`, await get(`${import.meta.env.BASE_URL}fonts/${f}.ttf`)))]);
  for (const l of ['godot', 'jolt', 'recast']) zip.file(`licenses/${l}.txt`, await get(`${import.meta.env.BASE_URL}licenses/${l}.txt`));
  zip.file('game.jpxo', bundle({ kind: 'video', name, made: Date.now(), changed: Date.now(), length: p.length } as { kind: 'video'; name: string }, p.body, files)); zip.file('icon.png', await icon(s.engine.picture)); const tall = s.root.aspect !== 'own' && /^(9:16|4:5|3:4)$/.test(s.root.aspect);
  zip.file('manifest.webmanifest', JSON.stringify({ name, short_name: name.slice(0, 12), start_url: './index.html', scope: './', display: 'fullscreen', orientation: tall ? 'portrait' : 'any', background_color: '#000000', theme_color: '#000000', icons: [{ src: './icon.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }, null, 1));
  const all = ['./', './index.html', './game.jpxo', './icon.png', './manifest.webmanifest', ...list.filter((f) => f !== 'index.html').map((f) => `./${f}`), ...fonts.map((f) => `./fonts/${f}.ttf`)];
  zip.file('sw.js', `// Keeps the game on the device, so that it also runs without a connection.\nconst NAME = 'game-${Date.now().toString(36)}', FILES = ${JSON.stringify(all)};\nself.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));\nself.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('game-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));\nself.addEventListener('fetch', (e) => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request))); });\n`);
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}
let busy_ = false; const subs = new Set<() => void>(), set = (on: boolean) => { busy_ = on; subs.forEach((f) => f()); };
export const saveGame = async (s: Studio) => {
  if (busy_) return; set(true); try { const b = await webGame(s), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${safe(s.name)}.zip`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); toast(`Saved ${a.download}, ${(b.size / 1e6).toFixed(1)} MB`); } catch (e) { console.warn(e); toast(`The game could not be saved${e instanceof Error ? `: ${e.message}` : ''}`, 'bad', 6000); } finally { set(false); }
};
export const GameExport: React.FC = () => {
  const s = useStudio(), busy = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => busy_), can = [...s.root.clips, ...s.root.texts, ...(s.root.lines ?? []).flatMap((l) => [...l.project.clips, ...l.project.texts])].some(plays);
  return <div className="ms-insp-body is-many is-project gs-out"><section className="is-all"><h4 className="gs-h"><IconDeviceGamepad2 size={18} />Web game</h4><p className="ms-note">A ZIP with everything in it. Upload it to a site for games or to your own, and it plays in any browser, on phones too. On a phone it can go on the home screen and then plays without a connection.</p><button type="button" className="sc-run" disabled={!can || busy} onClick={() => void saveGame(s)}><IconDownload size={17} />{busy ? 'Packing' : 'Download game'}</button>{!can && <p className="ms-note">There is nothing to play yet. Add a player first.</p>}</section></div>;
};
