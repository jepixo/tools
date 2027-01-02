import React, { useEffect, useRef, useState } from 'react';
import { IconArrowLeft, IconFile, IconFileTypePdf, IconFolderFilled, IconFolderPlus, IconMovie, IconMusic, IconPlus } from '@tabler/icons-react';
import * as tree from '../../app/tree';
import { cx } from '../../ui';
import { classifyFile } from '../../utils/matcher';
import { openMenu, type Acts } from './Ctx';
import './yourfiles.css';

const Thumb: React.FC<{ file: File }> = ({ file }) => {
  const [src, setSrc] = useState('');
  const kind = classifyFile(file);
  useEffect(() => { if (kind !== 'image') return; const url = URL.createObjectURL(file); setSrc(url); return () => URL.revokeObjectURL(url); }, [file]);
  if (src) return <img src={src} alt="" draggable={false} />;
  const Icon = kind === 'video' ? IconMovie : kind === 'audio' ? IconMusic : kind === 'pdf' ? IconFileTypePdf : IconFile;
  return <Icon size={26} stroke={1.6} />;
};

/** The same files and folders as on the home page, inside a studio's library. A click puts a file into the project. */
export const YourFiles: React.FC<{ kinds: string[]; onUse: (files: File[]) => void }> = ({ kinds, onUse }) => {
  const { folders, files } = tree.useTree();
  const [at, setAt] = useState(''), [naming, setNaming] = useState(''), input = useRef<HTMLInputElement>(null);
  const inside = folders.find((f) => f.id === at), placeOf = (f: File) => { const id = tree.info(f).folder; return folders.some((x) => x.id === id) ? id! : ''; };
  const here = files.filter((f) => placeOf(f) === (inside?.id ?? '') && kinds.includes(classifyFile(f)));
  const drop = (folder: string | undefined) => ({ onDragOver: (e: React.DragEvent) => { if (e.dataTransfer.types.includes('jpxo/mine')) { e.preventDefault(); e.stopPropagation(); } }, onDrop: (e: React.DragEvent) => { const f = files.find((x) => tree.info(x).id === e.dataTransfer.getData('jpxo/mine')); if (!f) return; e.preventDefault(); e.stopPropagation(); tree.move([f], folder); } });
  const fileActs = (f: File): Acts => [
    { name: 'Add to the project', run: () => onUse([f]) },
    { name: 'Move to folder', more: () => [{ name: 'Out of folders', on: !placeOf(f), run: () => tree.move([f]) }, ...folders.map((x) => ({ name: x.name, on: placeOf(f) === x.id, run: () => tree.move([f], x.id) }))] },
    null, { name: 'Remove from your files', bad: true, more: () => [`${f.name} is removed everywhere you are signed in`, { name: 'Remove it', bad: true, run: () => tree.remove([f]) }] },
  ];
  const folderActs = (x: tree.Folder): Acts => [{ name: 'Rename', run: () => setNaming(x.id) }, { name: 'Ungroup', run: () => tree.dropFolder(x.id) }];
  return (
    <div className="yf" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (e.dataTransfer.files.length) tree.add([...e.dataTransfer.files], inside?.id); }}>
      <div className="yf-bar">
        {inside ? <button type="button" className="yf-back" onClick={() => setAt('')} {...drop(undefined)}><IconArrowLeft size={15} />{inside.name}</button> : <b>Your files</b>}
        {!inside && <button type="button" aria-label="New folder in your files" data-tip="New folder" onClick={() => setNaming(tree.addFolder('New folder'))}><IconFolderPlus size={17} /></button>}
        <button type="button" aria-label="Add to your files" data-tip="Add files" onClick={() => input.current?.click()}><IconPlus size={17} /></button>
        <input ref={input} type="file" multiple hidden onChange={(e) => { if (e.target.files?.length) tree.add([...e.target.files], inside?.id); e.target.value = ''; }} />
      </div>
      <div className="yf-grid">
        {!inside && folders.map((x) => (
          <div key={x.id} className="yf-card is-folder" onContextMenu={(e) => openMenu(e, folderActs(x), x.name)} {...drop(x.id)}>
            <button type="button" aria-label={`Open ${x.name}`} onClick={() => setAt(x.id)}><IconFolderFilled size={28} /></button>
            {naming === x.id ? <input className="ms-field" aria-label="Folder name" defaultValue={x.name} autoFocus onFocus={(e) => e.currentTarget.select()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') e.currentTarget.blur(); }} onBlur={(e) => { const name = e.currentTarget.value.trim(); if (name) tree.renameFolder(x.id, name); setNaming(''); }} /> : <span title={x.name}>{x.name}</span>}
          </div>))}
        {here.map((f) => (
          <div key={tree.info(f).id} className={cx('yf-card')} draggable onDragStart={(e) => e.dataTransfer.setData('jpxo/mine', tree.info(f).id)} onContextMenu={(e) => openMenu(e, fileActs(f), f.name)}>
            <button type="button" aria-label={`Add ${f.name} to the project`} onClick={() => onUse([f])}><Thumb file={f} /></button>
            <span title={f.name}>{f.name}</span>
          </div>))}
      </div>
      {!here.length && (inside || !folders.length) && <p className="ms-note">{inside ? 'Nothing in this folder for this studio.' : 'Files you add on the home page show here.'}</p>}
    </div>
  );
};
