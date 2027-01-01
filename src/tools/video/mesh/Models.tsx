import React, { useEffect, useRef, useState } from 'react';
import { IconFileExport, IconFileImport } from '@tabler/icons-react';
import { triggerDownload } from '../../../utils/format';
import { toast } from '../../../ui';
import { Pick, IconButton } from '../../media/kit';
import { Swap } from '../colour';
import { ExportBody } from '../Export';
import { exact, inside, selOf, setOf } from '../model';
import { useDesk3, type Desk3 } from './solid';
import { shelf } from './commands';
import { Work } from './work';
import { MODELS, type Kind } from './trade';

/** Models in and out. The part that reads and writes them comes when it is needed. */
let taking: ((files: File[]) => Promise<string>) | undefined, ask: (() => void) | undefined;
/** Whether some files are models, or belong to one. */
export const isModel = (files: File[]) => files.some((f) => MODELS.test(f.name));
export const PICKS3 = '.glb,.gltf,.bin,.obj,.mtl,.stl';
/** Lets people choose models to open. */
export const askModels = () => ask?.();
export const bring = async (files: File[]): Promise<void> => { if (!taking) return; try { toast(`Added ${await taking(files)}`); } catch (e) { toast((e as Error).message, 'bad', 7000); } };
export const openModels = async (desk: Desk3, files: File[]): Promise<string> => { const m = await import('./trade'), pieces = await m.readModels(files), w = desk.work(); if (!w) throw new Error('There is no 3D scene here yet.'); if (!pieces.length) throw new Error('There is no model among these files.'); const said = m.place(w, pieces); desk.keep(w, `open${Date.now()}`); return said; };
export const saveModel = async (desk: Desk3, kind: Kind, name: string, only = false, moves = true) => { const m = await import('./trade'), w = desk.work(); if (!w) throw new Error('There is no 3D scene here yet.'); const { s } = desk, layer = w.layer, fps = exact(setOf(s.project).fps), at = inside(s.project, selOf(desk.home!.layer)), long = at ? at.to - at.from : 0; return m.writeModel(w, kind, name, { only, ...(moves && at && { film: { at: (t: number) => new Work(layer, w.scene, w.ui, at!.of(at!.from + t), fps), long, fps } }) }); };
/** Waits for models, without being seen but for the button that opens files. */
export const Taker: React.FC = () => { const desk = useDesk3(), sc = desk.nodes().find((n) => n.id === desk.home?.scene), sims = !!(sc?.ins?.cloth || sc?.ins?.water) || desk.nodes().some((n) => n.op === 'stuff3d' && n.ins?.pic), { engine } = desk.s; useEffect(() => { engine.needed = sims; return () => { engine.needed = false; }; }, [engine, sims]); useEffect(() => { shelf.files = desk.s.assets.filter((a) => a.kind === 'image' || a.kind === 'video').map((a) => ({ id: a.id, name: a.name })); }, [desk.s.assets]); const box = useRef<HTMLInputElement>(null); useEffect(() => { const f = (files: File[]) => openModels(desk, files), g = () => box.current?.click(); taking = f; ask = g; return () => { if (taking === f) taking = undefined; if (ask === g) ask = undefined; }; }, [desk]); return <input ref={box} type="file" accept={PICKS3} multiple hidden aria-label="Models" onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; if (l.length) void bring(l); }} />; };
const SAYS: Record<Kind, string> = { glb: 'Meshes, materials and movement in one file. Opens in most 3D programs, games and on the web.', obj: 'Meshes with their corners as they are, and a second file with the materials. No movement.', stl: 'Only the shape, for 3D printing. One unit is a metre here, and a millimetre in most printing programs.' };
/** The export of the Video Studio with models in front of it. */
export const Export3Body: React.FC = () => {
  const desk = useDesk3(), [kind, setKind] = useState<Kind>('glb'), [only, setOnly] = useState(false), [moves, setMoves] = useState(true), [busy, setBusy] = useState(false), name = (desk.s.name || 'scene').trim().replace(/[\\/:*?"<>|]+/g, ' ');
  const save = async () => { setBusy(true); try { for (const f of await saveModel(desk, kind, name, only, moves)) triggerDownload(f.blob, f.file); } catch (e) { toast((e as Error).message, 'bad', 6000); } setBusy(false); };
  return <><div className="ms-insp-body is-many is-project p3-models"><section><div className="ms-line"><span>3D model</span><Pick label="3D model" value={kind} items={[{ value: 'glb', label: 'GLB' }, { value: 'obj', label: 'OBJ' }, { value: 'stl', label: 'STL' }]} onChange={(v) => setKind(v as Kind)} /></div><Swap label="Only what is chosen" on={only} set={setOnly} />{kind === 'glb' && <Swap label="Movement" on={moves} set={setMoves} />}</section><section className="is-go"><p className="ms-note">{SAYS[kind]}</p><div className="p3-row"><IconButton tip="Open a model" onClick={askModels}><IconFileImport size={20} /></IconButton><button type="button" className="ms-btn is-main" disabled={busy || !desk.home} onClick={() => void save()}><IconFileExport size={18} />{busy ? 'Writing' : 'Save the model'}</button></div></section></div><ExportBody /></>;
};
