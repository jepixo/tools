import React, { useState } from 'react';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { baseName, formatBytes, pdfToBlob, triggerDownload } from '../../utils/format';
import { useI18n } from '../../i18n';
import { useResult } from '../parts/files';
import type { ToolContextProps } from '../../types/tool';
import { pdfTrouble, shown, stampText } from '../parts/pdfPages';
import { Select } from '../parts/Select';
import { useIdentity } from '../parts/identity';

const STAMPS = { numbers: 'pdf-num', bates: 'pdf-bates', watermark: 'pdf-wm' };

/* Watermark, Page Numbers / Bates / Header & Footer */
export const PdfStampTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [kind, setKind] = useState<'numbers' | 'watermark' | 'bates'>((preset?.kind as any) || 'numbers');
  useIdentity(STAMPS, [kind], { kind });
  const [text, setText] = useState(kind === 'watermark' ? 'CONFIDENTIAL' : kind === 'bates' ? 'EX-' : 'Page {n} of {total}');
  const [pos, setPos] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [opacity, setOpacity] = useState(0.25);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useResult(file, '');
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);

  const runStamp = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    setErr('');
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer());
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const total = pages.length;

      const mark = kind === 'watermark' ? await stampText(doc, font, text || 'CONFIDENTIAL', 0.2) : null;
      const slope = 35, rad = (slope * Math.PI) / 180;
      for (const [idx, p] of pages.entries()) {
        const { width, height, turn, at } = shown(p);
        if (mark) {
          // Centred on the page, and made smaller if it would run off it.
          const room = Math.min(width / Math.cos(rad), height / Math.sin(rad)) * 0.9;
          const size = Math.min(Math.max(24, Math.min(width, height) * 0.09), room / mark.width(1));
          const half = mark.width(size) / 2, low = size * 0.35;
          mark.draw(p, at(width / 2 - Math.cos(rad) * half + Math.sin(rad) * low, height / 2 - Math.sin(rad) * half - Math.cos(rad) * low), size, slope + turn, opacity);
        } else {
          const label =
            kind === 'bates'
              ? `${text}${String(idx + 1).padStart(5, '0')}`
              : (text || 'Page {n} of {total}').replaceAll('{n}', String(idx + 1)).replaceAll('{total}', String(total));
          if (!label) continue;
          const line = await stampText(doc, font, label, 0.15);
          const size = Math.min(10, (width - 48) / line.width(1)), w = line.width(size);
          const x = pos === 'bottom-center' ? (width - w) / 2 : width - w - 24;
          line.draw(p, at(x, pos === 'top-right' ? height - 28 : 22), size, turn, 1);
        }
      }

      const blob = await pdfToBlob(doc);
      setOut({ blob, name: `${baseName(file.name)}-${kind}.pdf` });
    } catch (e: any) {
      setErr(pdfTrouble(e, t, t('pdf.opFailed')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropOne')} />
      <div className="grid-3">
        <div className="field">
          <span className="field-label">Stamp Type</span>
          <Select label="Stamp Type" value={kind} onChange={(v) => setKind(v)}>
            <option value="numbers">Page Numbers / Header & Footer</option>
            <option value="watermark">Diagonal Watermark</option>
            <option value="bates">Bates Numbering</option>
          </Select>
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
            <Select label="Position" value={pos} onChange={(v) => setPos(v)}>
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="top-right">Top Right</option>
            </Select>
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
      {err && <div className="notice warn">{err}</div>}
    </div>
  );
};
