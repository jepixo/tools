import type { PDFDocument } from 'pdf-lib';

export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  if (n >= 1048576) return `${(n / 1048576).toFixed(2)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${n} B`;
}

export function baseName(name: string): string {
  return name.replace(/\.[^.]+$/, '');
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function pdfToBlob(doc: PDFDocument): Promise<Blob> {
  const bytes = await doc.save();
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
}

export function parsePageRanges(input: string, totalPages: number): number[] {
  const clean = input.trim();
  if (!clean) return Array.from({ length: totalPages }, (_, i) => i);
  const indices: number[] = [];
  const seen = new Set<number>();
  for (const part of clean.split(',')) {
    const seg = part.trim();
    if (!seg) continue;
    const rangeMatch = seg.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      // Both ends are brought onto the PDF; a range wholly past its end names no page.
      const from = parseInt(rangeMatch[1], 10), to = parseInt(rangeMatch[2], 10);
      if (Math.min(from, to) > totalPages || Math.max(from, to) < 1) continue;
      const a = Math.min(totalPages, Math.max(1, from));
      const b = Math.min(totalPages, Math.max(1, to));
      const step = a <= b ? 1 : -1;
      for (let p = a; step > 0 ? p <= b : p >= b; p += step) {
        if (!seen.has(p - 1)) {
          seen.add(p - 1);
          indices.push(p - 1);
        }
      }
    } else if (/^\d+$/.test(seg)) {
      const p = parseInt(seg, 10);
      if (p >= 1 && p <= totalPages && !seen.has(p - 1)) {
        seen.add(p - 1);
        indices.push(p - 1);
      }
    }
  }
  return indices;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
