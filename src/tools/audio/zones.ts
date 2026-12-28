import { uid } from '../media/small';
import { pitchOf } from './hear';
import type { Zone } from './synth/instruments';

/** A recording over all keys. Its own key is the one it sounds like, where that can be told. */
export const wholeZone = (name: string, buffer: AudioBuffer): Zone => ({ id: uid(), name, buffer, lo: 0, hi: 127, vl: 0, vh: 1, root: pitchOf(buffer) ?? 60 });
/** Lays several recordings out over the keys, each from halfway below its own pitch to halfway above. */
export function spread(l: Zone[]): Zone[] { const z = [...l].sort((a, b) => a.root - b.root); return z.map((x, i) => ({ ...x, lo: i ? Math.ceil((z[i - 1].root + x.root) / 2) : 0, hi: i < z.length - 1 ? Math.ceil((x.root + z[i + 1].root) / 2) - 1 : 127 })); }
