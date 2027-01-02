import React, { useCallback, useEffect, useRef, useState } from 'react';
import { IconAlertTriangle, IconCheck, IconCloud, IconCloudUpload, IconDeviceFloppy, IconDotsVertical, IconDownload, IconFileImport, IconFolder, IconHistory, IconCopy, IconPencil, IconPlus, IconTrash, IconX } from '@tabler/icons-react';
import { cx, toast } from '../../ui';
import { formatBytes, triggerDownload } from '../../utils/format';
import { openMenu, type Acts } from './Ctx';
import { Dots } from './Others';
import { IconButton, brief } from './kit';
import { all, copyOf, fromFile, isDesign, remove, rename, sizeOf, toFile, watch, type Desk, type Meta } from './vault';
import { PROJECTS, kindOfJpxo } from './jpxo';
import { useAccount } from '../../account/account';
import * as cloud from '../../account/cloud';
import './projects.css';

const ago = (at: number) => { const s = (Date.now() - at) / 1000, d = new Date(at); return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : d.toDateString() === new Date().toDateString() ? `today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : s < 6 * 86400 ? d.toLocaleString([], { weekday: 'long', hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(); };
export const size = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : n >= 1e7 ? `${Math.round(n / 1048576)} MB` : formatBytes(n)), STATE = { new: 'Not started', saved: 'Saved', saving: 'Saving…', full: 'No room, not saved', failed: 'Not saved yet' };

/** Opens the projects, and says whether the open one is stored. */
export const ProjectButton: React.FC<{ desk: Desk; words?: boolean }> = ({ desk, words }) => {
  const bad = desk.state === 'full' || desk.state === 'failed', say = STATE[desk.state];
  const { who } = useAccount();
  useEffect(() => { if (who && desk.id && desk.state === 'saved') cloud.autoSave(desk.id, desk.kind, (problem) => toast(problem, 'bad', 6000)); }, [who?.uid, desk.id, desk.state, desk.at]);
  return <button type="button" className={cx('pj-open', `is-${desk.state}`)} aria-label={`Projects. ${say}`} data-tip={`Projects  Ctrl O${desk.state === 'saved' ? `\nSaved ${ago(desk.at)}` : ''}`} onClick={() => desk.pick(true)}><IconFolder size={20} /><Dots crowd={desk.crowd} />{desk.state !== 'new' && (words ? <span role="status">{bad ? <IconAlertTriangle size={14} /> : desk.state === 'saved' ? <IconCheck size={14} stroke={2.6} /> : <IconDeviceFloppy size={14} />}<em>{say}</em></span> : <i />)}</button>;
};

/** Every project of a studio, to open one or start anew. It lies over the studio. */
export const ProjectPicker: React.FC<{ desk: Desk; title: string; /** The files it can open, if not only projects. */ accept?: string }> = ({ desk, title, accept = '.jpxo,.jpxvideo,.jpxaudio' }) => {
  const { kind, id: open } = desk, [list, setList] = useState<Meta[]>(), [naming, setNaming] = useState(''), [room, setRoom] = useState<{ used: number; all: number }>(), [busy, setBusy] = useState(''), box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const read = useCallback(() => { void all(kind).then(setList).catch((e) => { console.warn(e); setList([]); toast('The projects could not be read', 'bad'); }); void navigator.storage?.estimate?.().then((e) => setRoom({ used: e.usage ?? 0, all: e.quota ?? 0 })).catch(() => undefined); }, [kind]);
  // Signed out there is nothing in the cloud to show; `null` means it could not be asked.
  const { who } = useAccount(), [remote, setRemote] = useState<cloud.Remote[] | null>();
  const readCloud = useCallback(() => { if (who) void cloud.list(kind).then(setRemote).catch((e) => { console.warn(e); setRemote(null); }); else setRemote(undefined); }, [who, kind]);
  useEffect(readCloud, [readCloud]);
  useEffect(() => { read(); return watch(read); }, [read]); useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  const work = async (what: string, fn: () => Promise<unknown>) => { setBusy(what); try { await fn(); } catch (e) { console.warn(e); toast(e instanceof DOMException && e.name === 'QuotaExceededError' ? 'There is no room left. Delete old projects first.' : e instanceof Error ? e.message : 'That did not work', 'bad', 6000); } finally { setBusy(''); } };
  const take = (f: File) => work('Reading…', async () => { if (isDesign(kind)) return desk.create([f]); const of = await kindOfJpxo(f); if (!of) throw new Error(`${f.name} is not a project file`); if (of === kind) await desk.open(await fromFile(f)); else if (kind === 'audio' && of === 'image') throw new Error(`${f.name} is a design and has no sound in it`); else await desk.create([f]); });
  const drop = (m: Meta) => work('Deleting…', async () => { if (m.id === open) await desk.create(); await remove(m.id); if (m.id === open) desk.pick(true); });
  const send = (m: Meta) => work('Uploading…', async () => { if (m.id === open) await desk.saveNow(); const { copied } = await cloud.save(m.id, setBusy); toast(copied ? `The cloud had a newer one, so yours was saved as ${copied}` : 'Saved to the cloud', 'ok', copied ? 6000 : 2600); readCloud(); });
  const fetched = (r: cloud.Remote) => work('Downloading…', async () => { if (r.id === open) await desk.create(); const got = await cloud.open(r, setBusy); if (got.copied) toast(`Changes that were only here are kept in ${got.copied}`, 'info', 6000); await desk.open(got.id); });
  const cloudActs = (r: cloud.Remote): Acts => [{ name: 'Open', run: () => void fetched(r) }, null, { name: 'Delete from the cloud', icon: <IconTrash size={17} />, bad: true, more: () => [`${r.name || 'Untitled'} stays on this device if it is here`, { name: 'Delete it from the cloud', bad: true, run: () => void work('Deleting…', async () => { await cloud.forget(r.id); readCloud(); }) }] }];
  const acts = (m: Meta): Acts => [
    { name: 'Open', run: () => void desk.open(m.id) }, null, { name: 'Rename', icon: <IconPencil size={17} />, off: m.id === open, run: () => setNaming(m.id) }, { name: 'Duplicate', icon: <IconCopy size={17} />, run: () => void work('Copying…', async () => { if (m.id === open) await desk.saveNow(); await copyOf(m.id, `${m.name || 'Untitled'} copy`); }) },
    { name: 'Earlier versions', icon: <IconHistory size={17} />, off: !m.backs?.length, more: () => ['Opens as a project of its own', ...[...(m.backs ?? [])].reverse().map((b) => ({ name: isDesign(kind) ? ago(b.at) : `${ago(b.at)}, ${brief(b.length)}`, run: () => void work('Opening…', async () => { await desk.open(await copyOf(m.id, `${m.name || 'Untitled'}, ${new Date(b.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, b.at)); }) }))] },
    { name: 'Save to cloud', icon: <IconCloudUpload size={17} />, run: () => void send(m) },
    { name: 'Save as a file', icon: <IconDownload size={17} />, run: () => void work('Writing…', async () => { if (m.id === open) await desk.saveNow(); const f = await toFile(m.id); triggerDownload(f.blob, f.name); toast(`Saved ${f.name}`, 'ok'); }) }, null,
    { name: 'Delete', icon: <IconTrash size={17} />, bad: true, more: () => [`${m.name || 'Untitled'} cannot be brought back`, { name: 'Delete it for good', bad: true, run: () => void drop(m) }] },
  ];
  const named = (m: Meta, v: string) => { setNaming(''); const name = v.trim(); if (name && name !== m.name) void rename(m.id, name); };
  return (
    <div ref={box} className="pj" role="dialog" aria-modal aria-label="Projects" tabIndex={-1} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape' && !naming) desk.pick(false); }} onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); const l = [...e.dataTransfer.files], p = l.length === 1 && PROJECTS.test(l[0].name); if (p) void take(l[0]); else if (l.length) void desk.create(l); }}>
      <header><h2>{title}</h2>{(busy || desk.busy) && <p role="status">{busy || 'Opening…'}</p>}<button type="button" className="ms-btn" onClick={() => input.current?.click()}><IconFileImport size={18} />Open a file</button><IconButton tip="Close" onClick={() => desk.pick(false)}><IconX size={20} /></IconButton></header>
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void take(f); e.target.value = ''; }} />
      <div className={cx('pj-list', (busy || desk.busy) && 'is-busy')}>
        <button type="button" className="ms-tray pj-new" onClick={() => void desk.create()}><svg aria-hidden><rect x="1.5" y="1.5" rx="11" /></svg><IconPlus size={26} stroke={2.2} /><span>New project</span></button>
        {list?.map((m) => (
          <article key={m.id} className={cx('pj-card', m.id === open && 'is-open')} onContextMenu={(e) => openMenu(e, acts(m), m.name || 'Untitled')}>
            <button type="button" className="pj-pic" aria-label={`Open ${m.name || 'Untitled'}`} onClick={() => void desk.open(m.id)}>{m.thumb ? <img src={m.thumb} alt="" draggable={false} /> : <IconFolder size={34} stroke={1.4} />}{!isDesign(kind) && <em>{brief(m.length)}</em>}{m.id === open && <b>Open now</b>}</button>
            <div>{naming === m.id ? <input className="ms-field" aria-label="Project name" defaultValue={m.name} autoFocus onFocus={(e) => e.currentTarget.select()} onBlur={(e) => named(m, e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.stopPropagation(); e.currentTarget.value = m.name; e.currentTarget.blur(); } }} /> : <h3 title={m.name} onDoubleClick={() => m.id !== open && setNaming(m.id)}>{m.name || 'Untitled'}</h3>}
              <p>{ago(m.changed)}</p><p>{m.note ? `${m.note} · ` : ''}{size(sizeOf(m))}</p></div>
            <button type="button" className="ms-ico" aria-label={`More for ${m.name || 'Untitled'}`} aria-haspopup="menu" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); openMenu({ clientX: r.right, clientY: r.bottom + 4, preventDefault: () => undefined, stopPropagation: () => e.stopPropagation() }, acts(m), m.name || 'Untitled'); }}><IconDotsVertical size={18} /></button>
          </article>))}
        {remote === null && <p className="pj-cloud" role="status">The cloud could not be reached.</p>}
        {!!remote?.length && <h3 className="pj-cloud">In the cloud</h3>}
        {remote?.map((r) => (
          <article key={`cloud-${r.id}`} className="pj-card is-cloud" onContextMenu={(e) => openMenu(e, cloudActs(r), r.name || 'Untitled')}>
            <button type="button" className="pj-pic" aria-label={`Open ${r.name || 'Untitled'} from the cloud`} onClick={() => void fetched(r)}><IconCloud size={34} stroke={1.4} /></button>
            <div><h3 title={r.name}>{r.name || 'Untitled'}</h3><p>{ago(r.updated)}</p><p>{list?.some((m) => m.id === r.id) ? 'Also on this device' : 'Only in the cloud'}</p></div>
            <button type="button" className="ms-ico" aria-label={`More for ${r.name || 'Untitled'} in the cloud`} aria-haspopup="menu" onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); openMenu({ clientX: b.right, clientY: b.bottom + 4, preventDefault: () => undefined, stopPropagation: () => e.stopPropagation() }, cloudActs(r), r.name || 'Untitled'); }}><IconDotsVertical size={18} /></button>
          </article>))}
      </div>
      <footer><p>Work is saved by itself, in this browser on this device. To move a project or keep it safe, save it as a file.</p>{room && room.all > 0 && <p className="pj-room"><span><i style={{ width: `${Math.max(1, (room.used / room.all) * 100)}%` }} /></span>{size(room.used)} used, room for {size(room.all - room.used)} more</p>}</footer>
    </div>
  );
};
