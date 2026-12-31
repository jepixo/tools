import { Core } from './engine';
import wasmUrl from './core/sculpt.wasm?url';

let ready: Promise<Core> | undefined;
/** The engine of this page. It is only fetched when something is sculpted. */
export const boot = () => (ready ??= fetch(wasmUrl).then(async (r) => { if (!r.ok) throw new Error('The sculpting engine could not be loaded'); return Core.from(await r.arrayBuffer()); }).catch((e) => { ready = undefined; throw e; }));
