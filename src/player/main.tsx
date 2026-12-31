import React from 'react';
import { createRoot } from 'react-dom/client';
import { getAudioContext } from '../utils/audioCore';
import { unbundle } from '../tools/media/pack';
import type { Asset } from '../tools/video/model';
import { openVideo, type Body } from '../tools/video/keep';
import { Screen } from '../tools/video/game/Screen';
import { Reels } from '../tools/video/sound';

/** A game that stands by itself: this page, the pieces of the studio that it needs, and the project beside it as game.jpxo. */
const wait = document.getElementById('wait')!, say = (s: string) => { wait.textContent = s; };
async function begin() {
  const got = await fetch('./game.jpxo'); if (!got.ok) throw new Error('game.jpxo is not beside this page'); const { meta, body, files } = await unbundle<{ name: string }>(await got.blob()), b = body as Body, reels = new Reels(), { assets, made } = await openVideo(b, files, () => {}); reels.reset(made); document.title = meta.name || 'Game';
  /* Browsers only let a page make sounds after a press, so a game begins with one. */ wait.textContent = ''; const h = document.createElement('h1'), go = document.createElement('button'); h.textContent = meta.name || 'Game'; go.textContent = 'Play'; wait.append(h, go); await new Promise<void>((ok) => { go.onclick = () => ok(); go.focus(); }); void getAudioContext().resume(); wait.remove();
  createRoot(document.getElementById('game')!).render(<Screen alone root={b.project} files={new Map(assets.map((a: Asset) => [a.id, a]))} reels={reels} name={meta.name || 'Game'} keyFor={location.pathname} />);
}
begin().catch((e: unknown) => { console.error(e); say(location.protocol === 'file:' ? 'A browser cannot open a game straight from a folder. Put these files on a web server, or upload the ZIP to a site for games' : `This game could not begin: ${e instanceof Error ? e.message : String(e)}`); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => undefined);
