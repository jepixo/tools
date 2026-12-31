import { Core, partsOf, type Plain } from './engine';
import { work, type Job } from './jobs';
let core: Promise<Core> | undefined;
self.onmessage = async (e: MessageEvent<{ id: number; j: Job; wasm: string }>) => { const { id, j, wasm } = e.data; try { core ??= fetch(wasm).then(async (r) => Core.from(await r.arrayBuffer())); const out = work(await core, j); (self as unknown as Worker).postMessage({ id, out }, partsOf(out as Plain)); } catch (x) { core = undefined; (self as unknown as Worker).postMessage({ id, bad: x instanceof Error ? x.message : String(x) }); } };
