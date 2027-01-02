/* What an audio thread gives the engine, for a worker that has none. The engine reads the speed when it is loaded, so this has to come first. */
export interface Engine { process(ins: Float32Array[][], outs: Float32Array[][]): boolean; port: { onmessage: ((e: { data: unknown }) => void) | null } }
export const world = globalThis as unknown as { sampleRate: number; currentTime: number; registerProcessor: unknown; AudioWorkletProcessor: unknown };
export const engines: Record<string, new (o: unknown) => Engine> = {}, said: string[] = [];
world.sampleRate = Number((globalThis as { name?: string }).name) || 48000; world.currentTime = 0;
world.registerProcessor = (name: string, c: new (o: unknown) => Engine) => { engines[name] = c; };
world.AudioWorkletProcessor = class { port = { postMessage: (m: { bad?: string }) => { if (m?.bad) said.push(m.bad); }, onmessage: null }; };
