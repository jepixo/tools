import React, { useContext, useRef, useState } from 'react';
import { IntakeContext, droppedFiles } from './intake';

interface DropZoneProps {
  accept: string;
  multiple?: boolean;
  label: string;
  /** Something about the file in use, such as its number of pages. */
  detail?: string;
}

/** A tray that catches files and opens while something hangs over it. Once there are files to use, a line saying what will happen to them takes its place. */
export const DropZone: React.FC<DropZoneProps> = ({ accept, multiple = false, label, detail }) => {
  const intake = useContext(IntakeContext);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const take = (list: FileList | File[]) => {
    const tokens = accept.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    const fits = [...list].filter((file) => {
      const type = file.type.toLowerCase(), name = file.name.toLowerCase();
      return !tokens.length || tokens.some((k) => k === '*/*' || (k.startsWith('.') ? name.endsWith(k) : k.endsWith('/*') ? type.startsWith(k.slice(0, -1)) : type === k));
    });
    if (!fits.length) return;
    intake?.add(multiple ? fits : [fits[0]]);
  };

  if (intake?.note) return <p className="tool-note" role="status"><span>{intake.note}{detail && ` · ${detail}`}</span>{intake.hint && <small>{intake.hint}</small>}</p>;
  return (
    <div
      className={`dropzone${over ? ' dragover' : ''}`} role="button" tabIndex={0}
      onClick={() => input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files?.length) void droppedFiles(e.dataTransfer).then(take); }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click(); } }}
    >
      <svg className="dz-edge" aria-hidden><rect x="1.5" y="1.5" rx="16" /></svg>
      <svg className="dz-tray" viewBox="0 0 64 56" aria-hidden>
        <path className="dz-back" d="M12 30h40l6 12v6a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6v-6z" />
        <g className="dz-sheet"><path d="M22 4h14l10 10v28a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" /><path className="dz-fold" d="M36 4v7a3 3 0 0 0 3 3h7z" /></g>
        <path className="dz-front" d="M6 38h14a3 3 0 0 1 3 2.6 3 3 0 0 0 3 2.4h12a3 3 0 0 0 3-2.4 3 3 0 0 1 3-2.6h14v10a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" />
      </svg>
      <span className="dz-label">{label}</span>
      <input ref={input} type="file" accept={accept} multiple={multiple} className="hide" onClick={(e) => e.stopPropagation()}
        onChange={(e) => { if (e.target.files?.length) take(e.target.files); e.target.value = ''; }} />
    </div>
  );
};
