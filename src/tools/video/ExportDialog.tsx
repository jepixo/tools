import React, { useEffect, useRef, useState } from 'react';
import { IconDownload, IconX } from '@tabler/icons-react';
import { formatBytes, triggerDownload } from '../../utils/format';
import { toast } from '../../ui';
import { IconButton, Pick, useClock } from '../media/kit';
import { formats, type Engine } from './engine';
import { canFilm } from './film';
import { Choose } from './Settings';
import { FPS, SHORTS, endOf, exact, setOf, shortOf, sizeOf, timecode, type Project } from './model';

const Progress: React.FC<{ engine: Engine; total: number }> = ({ engine, total }) => { const p = Math.min(1, useClock(engine.clock) / total), from = useRef(0), now = performance.now(); if (p > 0 && !from.current) from.current = now; const left = p > 0.02 ? ((now - from.current) * (1 - p)) / p / 1000 : undefined; return <><div className="ms-bar" role="progressbar" aria-valuenow={Math.round(p * 100)}><i style={{ width: `${p * 100}%` }} /></div><p><b>{Math.round(p * 100)}%</b>{left === undefined ? '' : p >= 0.999 ? ' · finishing' : left > 90 ? ` · about ${Math.round(left / 60)} min left` : ` · about ${Math.ceil(left)}s left`}</p></>; };

export const ExportDialog: React.FC<{ engine: Engine; project: Project; name: string; onName: (v: string) => void; still?: string; onClose: () => void }> = ({ engine, project, name, onName, still, onClose }) => {
  const [list] = useState(formats), [ext, setExt] = useState<string>(list[0]?.ext ?? ''), [short, setShort] = useState(String(shortOf(project))), [fps, setFps] = useState(String(setOf(project).fps)), [way, setWay] = useState('every'), [can, setCan] = useState(false);
  const [busy, setBusy] = useState(false), [done, setDone] = useState<{ blob: Blob; file: string }>();
  const box = useRef<HTMLDivElement>(null), total = endOf(project), { w, h } = sizeOf(project, Number(short)), bits = Math.round(w * h * Number(fps) * 0.13);
  useEffect(() => { box.current?.querySelector<HTMLElement>('.ms-go')?.focus(); }, []);
  const want = { ext, w, h, fps: exact(Number(fps)), bits }, every = can && way === 'every'; useEffect(() => { let on = true; void canFilm({ ext, w, h, fps: exact(Number(fps)), bits }).then((v) => on && setCan(v)); return () => { on = false; }; }, [ext, w, h, fps, bits]);
  const close = () => { if (busy) engine.cancel(); else onClose(); };
  const run = async () => {
    const f = list.find((x) => x.ext === ext); if (!f) return; setBusy(true); setDone(undefined);
    try { const blob = await (every ? engine.film({ short: Number(short), ...want }) : engine.export({ short: Number(short), fps: Number(fps), mime: f.mime, bits })); if (blob) { const file = `${name.trim() || 'video'}.${ext}`; triggerDownload(blob, file); setDone({ blob, file }); } } catch (e) { console.error(e); toast(every ? 'The export did not work. Try the quick way, or WebM.' : 'The export did not work. Try WebM or a smaller size.', 'bad', 6000); } finally { setBusy(false); }
  };
  return (
    <div className="ms-veil" onPointerDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={box} className="ms-dialog" role="dialog" aria-modal aria-label="Export" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') close(); }}>
        <header><h2>Export</h2><IconButton tip="Close" onClick={close}><IconX size={20} /></IconButton></header>
        <div className="ms-export">
          <div className="ms-export-still" style={{ aspectRatio: `${w} / ${h}` }}>{still && <img src={still} alt="" />}</div>
          <div className="ms-insp-body">
            <label className="ms-line"><span>Name</span><input className="ms-field" value={name} disabled={busy} onChange={(e) => onName(e.target.value)} /></label>
            <fieldset disabled={busy}>
              <Choose label="Resolution" value={short} items={[...new Map([[shortOf(project), `${shortOf(project)}p`], ...SHORTS])].sort((a, b) => a[0] - b[0])} onChange={setShort} />
              <div className="ms-line"><span>Format</span><Pick label="Format" value={ext} items={list.map((f) => ({ value: f.ext, label: f.name }))} onChange={setExt} /></div>
              <Choose label="Frame rate" value={fps} items={FPS.map((n) => [n, `${n} fps`])} onChange={setFps} />
              {can && <div className="ms-line"><span>Way</span><Pick label="Way" value={way} items={[{ value: 'every', label: 'Every frame' }, { value: 'quick', label: 'Quick' }]} onChange={setWay} /></div>}
            </fieldset>
            <p className="ms-note">{w} × {h} · {timecode(total, Number(fps))} · up to {formatBytes(((bits + 192_000) / 8) * total)}</p>
          </div>
        </div>
        <footer>
          {busy ? <div className="ms-run"><Progress engine={engine} total={total} /><button type="button" className="ms-btn" onClick={() => engine.cancel()}>Cancel</button></div>
            : done ? <><p>Saved {done.file} ({formatBytes(done.blob.size)})</p><button type="button" className="ms-btn" onClick={() => triggerDownload(done.blob, done.file)}><IconDownload size={18} />Save again</button><button type="button" className="ms-btn is-main ms-go" onClick={onClose}>Done</button></>
              : <><p>{list.length ? (every ? 'Draws each frame on its own, so none is missing. Heavy effects take longer.' : 'It plays through once while it records. Keep this tab open.') : 'This browser cannot record video.'}</p><button type="button" className="ms-btn is-main ms-go" disabled={!list.length} onClick={() => void run()}>Export</button></>}
        </footer>
      </div>
    </div>
  );
};
