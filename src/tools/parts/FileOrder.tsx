import React from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useI18n } from '../../i18n';
import { formatBytes } from '../../utils/format';

/** The files a tool puts together, in order. Which ones take part is up to the ticks in the files panel. */
export const FileOrder: React.FC<{ files: File[]; onOrder: (next: File[]) => void; detail?: (f: File) => string }> = ({ files, onOrder, detail = (f) => formatBytes(f.size) }) => {
  const { t } = useI18n();
  if (files.length < 2) return null;
  const move = (i: number, by: -1 | 1) => { const next = [...files]; [next[i], next[i + by]] = [next[i + by], next[i]]; onOrder(next); };
  return (
    <div className="field" style={{ gap: 6 }}>
      {files.map((f, i) => (
        <div key={`${f.name}-${f.lastModified}-${files.slice(0, i).filter((x) => x.name === f.name).length}`} className="list-item">
          <span><b>{i + 1}.</b> {f.name} <small style={{ color: 'var(--mute)' }}>({detail(f)})</small></span>
          <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
            <button type="button" className="btn-ghost btn-sm" disabled={!i} onClick={() => move(i, -1)} aria-label={t('common.moveUp')}><ArrowUp size={14} /></button>
            <button type="button" className="btn-ghost btn-sm" disabled={i === files.length - 1} onClick={() => move(i, 1)} aria-label={t('common.moveDown')}><ArrowDown size={14} /></button>
          </div>
        </div>
      ))}
    </div>
  );
};
