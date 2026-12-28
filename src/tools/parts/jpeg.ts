/** How a JPG says it has to be turned, from 1 to 8; 1 is upright. */
export function turnOfJpeg(b: Uint8Array): number {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); if (b.length < 4 || v.getUint16(0) !== 0xffd8) return 1;
  for (let i = 2; i + 4 < b.length;) { if (b[i] !== 0xff) return 1; const kind = b[i + 1], size = v.getUint16(i + 2); if (kind === 0xda) return 1; if (kind === 0xe1 && i + 18 < b.length && v.getUint32(i + 4) === 0x45786966) { const t = i + 10, le = v.getUint16(t) === 0x4949, at = t + v.getUint32(t + 4, le); if (at + 2 > b.length) return 1; for (let k = 0, n = v.getUint16(at, le); k < n && at + 2 + (k + 1) * 12 <= b.length; k++) if (v.getUint16(at + 2 + k * 12, le) === 0x112) return v.getUint16(at + 10 + k * 12, le) || 1; return 1; } i += 2 + size; }
  return 1;
}
