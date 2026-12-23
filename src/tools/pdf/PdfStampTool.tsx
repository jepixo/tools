import React, { useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { baseName, formatBytes, pdfToBlob, triggerDownload } from '../../utils/format';
import type { ToolContextProps } from '../../types/tool';

/* Watermark, Page Numbers / Bates / Header & Footer */
export const PdfStampTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [kind, setKind] = useState<'numbers' | 'watermark' | 'bates'>((preset?.kind as any) || 'numbers');
  const [text, setText] = useState(kind === 'watermark' ? 'CONFIDENTIAL' : kind === 'bates' ? 'EX-' : 'Page {n} of {total}');
  const [pos, setPos] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [opacity, setOpacity] = useState(0.25);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  const runStamp = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer());
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((p, idx) => {
        const { width, height } = p.getSize();
        if (kind === 'watermark') {
          const size = Math.max(24, Math.min(width, height) * 0.09);
          p.drawText(text || 'CONFIDENTIAL', {
            x: width * 0.18,
            y: height * 0.42,
            size,
            font,
            color: rgb(0.2, 0.2, 0.2),
            opacity,
            rotate: degrees(35),
          });
        } else {
          const label =
            kind === 'bates'
              ? `${text}${String(idx + 1).padStart(5, '0')}`
              : (text || 'Page {n} of {total}').replace('{n}', String(idx + 1)).replace('{total}', String(total));
          const x = pos === 'bottom-center' ? width / 2 - label.length * 3 : width - 120;
          const y = pos === 'top-right' ? height - 28 : 22;
          p.drawText(label, { x, y, size: 10, font, color: rgb(0.15, 0.15, 0.15) });
        }
      });

      const blob = await pdfToBlob(doc);
      setOut({ blob, name: `${baseName(file.name)}-${kind}.pdf` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={file ? `Selected: ${file.name}` : 'Drop a PDF here'} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-3">
        <div className="field">
          <span className="field-label">Stamp Type</span>
          <select className="select" value={kind} onChange={(e) => setKind(e.target.value as any)}>
            <option value="numbers">Page Numbers / Header & Footer</option>
            <option value="watermark">Diagonal Watermark</option>
            <option value="bates">Bates Numbering</option>
          </select>
        </div>
        <div className="field">
          <span className="field-label">Text / Format</span>
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        {kind === 'watermark' ? (
          <div className="field">
            <span className="field-label">Opacity ({Math.round(opacity * 100)}%)</span>
            <input type="range" min={0.05} max={0.8} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
          </div>
        ) : (
          <div className="field">
            <span className="field-label">Position</span>
            <select className="select" value={pos} onChange={(e) => setPos(e.target.value as any)}>
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="top-right">Top Right</option>
            </select>
          </div>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={runStamp}>{busy ? 'Applying…' : 'Apply Stamp'}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> Download {out.name} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
    </div>
  );
};
