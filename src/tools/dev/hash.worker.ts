import { HASHES, hex, keyed, start } from './hash';

/** All checksums of a file or a text in one go, with word of how far it is. */
onmessage = async (e: MessageEvent<{ id: number; data: Blob; key?: string }>) => {
  const { id, data, key } = e.data, k = key ? new TextEncoder().encode(key) : null, all = HASHES.map((n) => (k ? keyed(n, k) : start(n))), part = 4 << 20;
  try {
    for (let at = 0; at < data.size; at += part) { const b = new Uint8Array(await data.slice(at, at + part).arrayBuffer()); for (const h of all) h.add(b); if (data.size > part) postMessage({ id, share: Math.min(1, (at + part) / data.size) }); }
    postMessage({ id, all: Object.fromEntries(HASHES.map((n, i) => [n, hex(all[i].end())])) });
  } catch { postMessage({ id, failed: true }); }
};
