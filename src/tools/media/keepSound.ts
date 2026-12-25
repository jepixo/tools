import { getAudioContext } from '../../utils/audioCore';

/* Sound exactly as it is in memory: how many channels, how long and how fast, then each channel after the other. */
export const SOUND = 'application/x-jpxo-sound';
export const packSound = (b: AudioBuffer) => new Blob([new Uint32Array([b.numberOfChannels, b.length, b.sampleRate]), ...Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i) as Float32Array<ArrayBuffer>)], { type: SOUND });
export async function openSound(f: Blob): Promise<AudioBuffer> {
  const buf = await f.arrayBuffer(), [ch, len, rate] = new Uint32Array(buf, 0, 3), b = getAudioContext().createBuffer(ch, len, rate); for (let i = 0; i < ch; i++) b.copyToChannel(new Float32Array(buf, 12 + i * len * 4, len), i); return b;
}
export const sizeOfSound = (b: AudioBuffer) => 12 + b.numberOfChannels * b.length * 4;
