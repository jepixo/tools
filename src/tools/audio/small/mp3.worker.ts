import { createEncoder } from 'wasm-media-encoders';
import wasm from 'wasm-media-encoders/wasm/mp3?url';

type Ask = { rate: number; channels: 1 | 2; kbps: 64 | 96 | 128 | 192 | 256 | 320 } | { sides: Float32Array[] } | { end: true };
let made: Awaited<ReturnType<typeof createEncoder<'audio/mpeg'>>> | undefined;
self.onmessage = async (e: MessageEvent<Ask>) => {
  try {
    const m = e.data, tell = (b: Uint8Array) => { const own = b.slice(); (self as unknown as Worker).postMessage(own, [own.buffer]); };
    if ('rate' in m) { made ??= await createEncoder('audio/mpeg', wasm); made.configure({ sampleRate: m.rate, channels: m.channels, bitrate: m.kbps, outputSampleRate: m.rate as 44100 }); tell(new Uint8Array()); }
    else if ('sides' in m) { for (const s of m.sides) for (let i = 0; i < s.length; i++) s[i] = s[i] > 1 ? 1 : s[i] < -1 ? -1 : s[i] || 0; tell(made!.encode(m.sides)); }
    else tell(made!.finalize());
  } catch (x) { (self as unknown as Worker).postMessage(String(x)); }
};
