import { prores } from './prores';

self.onmessage = (e: MessageEvent<{ id: number; data: Uint8Array }>) => { const { id, data } = e.data; try { const shot = prores(data); (self as unknown as { postMessage: (m: unknown, t: Transferable[]) => void }).postMessage({ id, shot }, [shot.rgba.buffer]); } catch (x) { self.postMessage({ id, bad: x instanceof Error ? x.message : 'A damaged picture' }); } };
