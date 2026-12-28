import { Desk, type Order, type Reply } from './desk';

/** Works out cloth beside the page, so that neither the picture nor a finger waits for it. */
const post = postMessage as unknown as (m: Reply, move: Transferable[]) => void, desk = new Desk((r, move) => post(r, move));
onmessage = ({ data }: MessageEvent<Order>) => desk.do(data);
post({ ready: true, lane: 'full', turn: 0, done: -1, many: 0, ms: 0 }, []);
