import './entries';
import { serve } from './serve';

/* Works sounds out away from the page, so that nothing stutters meanwhile. */
self.onmessage = ({ data: { n, id, turn } }: MessageEvent<{ n: number; id: string; turn: number }>) => { try { const x = serve(id, turn); (self as unknown as Worker).postMessage({ n, ...x }, x.l.map((b) => b.buffer as ArrayBuffer)); } catch (e) { (self as unknown as Worker).postMessage({ n, bad: (e as Error).message }); } };
