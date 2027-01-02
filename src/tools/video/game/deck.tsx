import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconBolt, IconBox, IconBulb, IconDeviceGamepad2, IconFlame, IconGridDots, IconPhoto, IconPlayerPause, IconPlayerPlay, IconPlayerStop, IconPlus, IconRun, IconSearch, IconSettings, IconShape, IconX } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { openMenu } from '../../media/Ctx';
import { opt, reader } from '../fire/nodes';
import { change, Form } from '../mesh/Props';
import { mapOf } from '../mesh/nodes';
import { FLAT_OPS } from '../mesh/sprite';
import { askFront } from '../mesh/ViewPanel';
import { useDesk3, useSolid, type Desk3 } from '../mesh/solid';
import { useStudio, type Studio } from '../studio';
import { worldFor } from '../physics/acts';
import { gameFor, gameOf } from './acts';
import { ADDITIONS, seek, type Addition } from './additions';
import { KindRow, NewBox } from './NewGame';
import { ask, halt, live, seats, start, useBox, useLive } from './live';
import { ACTIONS } from './pad';
import { keysOf } from './play';

/** What stands around the panels of the Game Studio: the buttons that play, the scenes, the list of what can be added, and the settings of the whole game. */
const here = (s: Studio) => s.trail.at(-1)?.id ?? '';
/** A game is played in the Game panel. Where none is open it takes the place of the viewport for as long as it runs. */
export const play = (s: Studio, scene: string) => { s.engine.pause(); if (live().on) halt(); if (s.compact || (!seats.play && !seats.view)) s.show('play'); setTimeout(() => start(scene), 0); };

/* ---------- playing ---------- */
export const PlayBar: React.FC = () => {
  const s = useStudio(), l = useLive(), still = !!l.show?.paused, { compact } = s, B = (p: { name: string; keys: string; on?: boolean; off?: boolean; run: () => void; children: React.ReactNode }) => <button type="button" className={cx('ms-ico', p.on && 'is-on')} aria-label={p.name} data-tip={`${p.name}  ${p.keys}`} disabled={p.off} onClick={p.run}>{p.children}</button>;
  if (compact) return null; /* A phone has these in the row at its bottom. */
  return <div className="gd-play" role="group" aria-label="Play">{B({ name: 'Play the game', keys: 'F5', on: l.on > 0 && !still, run: () => play(s, ''), children: <IconPlayerPlay size={18} /> })}{B({ name: 'Pause', keys: 'F7', on: still, off: !l.on, run: () => l.session?.pause(), children: <IconPlayerPause size={18} /> })}{B({ name: 'Stop', keys: 'F8', off: !l.on, run: halt, children: <IconPlayerStop size={18} /> })}{B({ name: 'Play this scene', keys: 'F6', run: () => play(s, here(s)), children: <IconDeviceGamepad2 size={18} /> })}<button type="button" className="ms-ico" aria-label="Game settings" data-tip="Game settings" onClick={() => ask('set')}><IconSettings size={18} /></button></div>;
};
/** The keys that hold everywhere in the studio. */
export const useKeys = () => { const s = useStudio(), now = useRef(s); now.current = s; useEffect(() => { const f = (e: KeyboardEvent) => { const q = now.current; if (e.key === 'F5' && !e.ctrlKey && !e.shiftKey) play(q, ''); else if (e.key === 'F6') play(q, here(q)); else if (e.key === 'F7') live().session?.pause(); else if (e.key === 'F8') halt(); else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === 'KeyA' && !/^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName) && !live().on) ask('add'); else return; e.preventDefault(); e.stopPropagation(); }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true); }, []); };

/* ---------- scenes ---------- */
let wants = ''; /* A new scene is empty until the studio has it on the table. */
export const SceneTabs: React.FC = () => {
  const s = useStudio(), id = here(s), all = [{ id: '', name: 'Main' }, ...(s.root.lines ?? []).map((x) => ({ id: x.id, name: x.name }))], [naming, setNaming] = useState(''), row = useRef<HTMLDivElement>(null);
  useEffect(() => { if (wants && id && wants !== id && !s.project.clips.length) { wants = ''; s.solid?.(); } }, [id, s]); useEffect(() => { row.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }, [id]);
  const go = (to: string) => { if (to === id) return; if (!to) s.closeLine(''); else s.openLine(to); };
  return <div className="gd-tabs" role="tablist" aria-label="Scenes" ref={row}>{all.map((x) => (naming === x.id && x.id ? <input key={x.id} autoFocus defaultValue={x.name} aria-label="Name of the scene" onFocus={(e) => e.target.select()} onBlur={(e) => { if (e.target.value.trim()) s.renameLine(x.id, e.target.value.trim()); setNaming(''); }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Escape') e.currentTarget.value = ''; e.currentTarget.blur(); } }} />
    : <button key={x.id} type="button" role="tab" aria-selected={x.id === id} onClick={() => go(x.id)} onDoubleClick={() => x.id && setNaming(x.id)} onContextMenu={(e) => { e.preventDefault(); openMenu(e, [{ name: 'Play this scene', keys: 'F6', run: () => play(s, x.id) }, ...(x.id ? [{ name: 'Rename', run: () => setNaming(x.id) }, { name: 'Duplicate', run: () => s.copyLine(x.id) }, null, { name: 'Delete', bad: true, run: () => s.dropLine(x.id) }] : [])], x.name); }}>{x.name}</button>))}
    <button type="button" className="ms-ico" aria-label="New scene" data-tip="New scene" onClick={() => { wants = id || 'main'; s.addLine(); }}><IconPlus size={15} /></button></div>;
};

/* ---------- a box over the studio ---------- */
export const Over: React.FC<{ name: string; children: React.ReactNode; className?: string }> = ({ name, children, className }) => {
  const el = useRef<HTMLDialogElement>(null); useEffect(() => { const d = el.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return createPortal(<dialog ref={el} className={cx('gd-box', className)} data-theme={document.querySelector('.ms.is-game')?.getAttribute('data-theme') ?? undefined} aria-label={name} onCancel={(e) => { e.preventDefault(); ask(''); }} onPointerDown={(e) => { if (e.target === e.currentTarget) ask(''); }} onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); }}>{children}</dialog>, document.querySelector('.ms.is-game') ?? document.body);
};
const ICONS: Record<string, React.ReactNode> = { Characters: <IconRun size={19} />, Physics: <IconBox size={19} />, Shapes: <IconShape size={19} />, 'Light and camera': <IconBulb size={19} />, '2D': <IconGridDots size={19} />, Effects: <IconFlame size={19} />, 'Screen and sound': <IconPhoto size={19} />, Logic: <IconBolt size={19} /> };
const LAST = 'jpxo_game_added', lately = (): string[] => { try { return JSON.parse(localStorage.getItem(LAST) ?? '[]') as string[]; } catch { return []; } };
const AddBox: React.FC<{ desk: Desk3 }> = ({ desk }) => {
  const s = useStudio(), [word, setWord] = useState(''), [group, setGroup] = useState(''), [at, setAt] = useState(0), old = useMemo(lately, []), groups = useMemo(() => [...new Set(ADDITIONS.map((a) => a.group))], []), list = useMemo(() => { const l = seek(word).filter((a) => !group || word || a.group === group); if (word || group) return l; const o = old.map((n) => l.find((a) => a.name === n)).filter((x): x is Addition => !!x); return [...o, ...l.filter((x) => !o.includes(x))]; }, [word, group, old]), here_ = list[Math.min(at, list.length - 1)], ul = useRef<HTMLDivElement>(null);
  useEffect(() => { ul.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }, [at, list]);
  const take = (a?: Addition) => { if (!a) return; try { localStorage.setItem(LAST, JSON.stringify([a.name, ...old.filter((x) => x !== a.name)].slice(0, 6))); } catch { /* private window */ } ask(''); const flat = a.group === '2D' && !a.name.includes('blocks') && !desk.nodes().some((n) => n.op === 'object3d' && !FLAT_OPS.has(mapOf(desk.nodes()).get((n.ins?.geo ?? '').split(':')[0])?.op ?? '')); a.run(desk, s); /* In a game that is all flat one looks at it straight, as it will be seen. */ if (flat) setTimeout(() => { askFront(/above|ground/.test(a.name) || desk.nodes().some((n) => n.op === 'tiles3d' && opt(n, 'lay') === 1) ? 'view:top' : 'view:front'); askFront('view:around'); }, 60); };
  return <Over name="Add to the scene" className="is-add"><header><IconSearch size={18} /><input autoFocus={!s.compact} value={word} placeholder="What do you want to add?" aria-label="What do you want to add?" spellCheck={false} onChange={(e) => { setWord(e.target.value); setAt(0); }} onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((i) => Math.min(list.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))); } if (e.key === 'Enter') take(here_); }} /><button type="button" className="ms-ico" aria-label="Close" onClick={() => ask('')}><IconX size={18} /></button></header>
    <nav aria-label="Kinds">{['', ...groups].map((g) => <button key={g} type="button" aria-pressed={group === g && !word} onClick={() => { setGroup(g); setWord(''); setAt(0); }}>{g || 'Everything'}</button>)}</nav>
    <div className="gd-list" role="listbox" aria-label="What can be added" ref={ul}>{list.map((a, i) => <button key={`${a.name}${a.like}`} type="button" role="option" aria-selected={a === here_} className={cx(!word && !group && i < old.length && 'is-old')} onPointerMove={(e) => e.pointerType === 'mouse' && at !== i && setAt(i)} onClick={() => take(a)}>{ICONS[a.group]}<span><b>{a.name}</b><small>{a.about}</small></span><code>{a.like}</code></button>)}{!list.length && <p className="ms-note">Nothing has that name. Try another word, such as box, light or score.</p>}</div></Over>;
};

/* ---------- settings of the whole game ---------- */
const SAID: Record<string, string> = { move_left: 'Walk left', move_right: 'Walk right', move_forward: 'Walk forward', move_back: 'Walk back', jump: 'Jump', run: 'Run', act: 'Act', fire: 'Fire', aim: 'Aim', pause: 'Pause' }, PADS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'Left stick', 'Right stick', 'Up', 'Down', 'Left', 'Right'];
const nameOf = (c: string) => (c.startsWith('pad') ? `Pad ${PADS[Number(c.slice(3))] ?? c.slice(3)}` : ({ Mouse0: 'Left button', Mouse1: 'Middle button', Mouse2: 'Right button', Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift' }[c] ?? c.replace(/^(Key|Digit|Arrow)/, '').replace(/([a-z])([A-Z])/g, '$1 $2')));
const Keys: React.FC<{ desk: Desk3 }> = ({ desk }) => {
  const g = gameOf(desk.nodes(), desk.home!.scene), own = keysOf(g), [waits, setWaits] = useState(''), [name, setName] = useState(''), all = { ...Object.fromEntries(Object.keys(SAID).map((k) => [k, ACTIONS[k]])), ...own }, put = (k: string, l?: string[]) => change(desk, (w) => { const n = gameFor(w), next = { ...keysOf(n) }; if (l) next[k] = l; else delete next[k]; w.update(n.id, (x) => ({ ...x, say: { ...x.say, keys: JSON.stringify(next) } })); });
  useEffect(() => { if (!waits) return; const take = (c: string) => { const l = all[waits] ?? []; if (!l.includes(c)) put(waits, [...l, c]); setWaits(''); }, k = (e: KeyboardEvent) => { e.preventDefault(); e.stopImmediatePropagation(); if (e.code !== 'Escape' || waits === 'pause') take(e.code); else setWaits(''); }, m = (e: PointerEvent) => { if ((e.target as HTMLElement).closest('.gd-wait')) { e.preventDefault(); e.stopPropagation(); take(`Mouse${e.button}`); } else setWaits(''); }, t = setInterval(() => { const i = navigator.getGamepads?.().find((x) => x?.connected)?.buttons.findIndex((b) => b.pressed) ?? -1; if (i >= 0) take(`pad${i}`); }, 60); addEventListener('keydown', k, true); addEventListener('pointerdown', m, true); return () => { clearInterval(t); removeEventListener('keydown', k, true); removeEventListener('pointerdown', m, true); }; }); // eslint-disable-line react-hooks/exhaustive-deps
  return <><p className="ms-note">Scripts ask for these by name, as in Input.is_action_pressed("jump"). On a phone the stick and buttons do the same.</p>{Object.entries(all).map(([k, l]) => <div key={k} className="gd-key"><span><b>{SAID[k] ?? k}</b><code>{k}</code></span><div>{l.map((c) => <button key={c} type="button" aria-label={`Take ${nameOf(c)} away`} data-tip="Take it away" onClick={() => put(k, l.filter((x) => x !== c))}>{nameOf(c)}<IconX size={12} /></button>)}<button type="button" className={cx('is-add', waits === k && 'gd-wait')} onClick={() => waits !== k && setWaits(k)}>{waits === k ? 'Press a key, a button or click here' : <><IconPlus size={14} />Key</>}</button>{own[k] && <button type="button" className="is-quiet" onClick={() => put(k)}>{k in SAID ? 'As it was' : 'Delete'}</button>}</div></div>)}
    <form className="gd-key" onSubmit={(e) => { e.preventDefault(); const k = name.trim().toLowerCase().replace(/\W+/g, '_'); if (k && !all[k]) { put(k, []); setName(''); setWaits(k); } }}><input value={name} placeholder="New action, such as dash" aria-label="New action" onChange={(e) => setName(e.target.value)} /><button type="submit" className="ms-btn" disabled={!name.trim()}><IconPlus size={16} />Add</button></form></>;
};
const PAGES = ['Game', 'Keys', 'Picture', 'World'] as const;
const Settings: React.FC<{ desk: Desk3 }> = ({ desk }) => {
  const s = useStudio(), [page, setPage] = useState<(typeof PAGES)[number]>('Game'), l = desk.nodes(), g = gameOf(l, desk.home!.scene), world = reader(mapOf(l)).at(mapOf(l).get(desk.home!.scene)!, 'fall', 'world3d'), lines = s.root.lines ?? [];
  useEffect(() => { if (!g || !world) change(desk, (w) => { gameFor(w); worldFor(w); }); }, [g, world]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Over name="Game settings" className="is-set"><header><h2>Game settings</h2><button type="button" className="ms-ico" aria-label="Close" onClick={() => ask('')}><IconX size={18} /></button></header><nav aria-label="Pages">{PAGES.map((p) => <button key={p} type="button" aria-pressed={p === page} onClick={() => setPage(p)}>{p}</button>)}</nav>
    <div className="gd-page">{page === 'Game' && <><label className="p3-line"><span>Name</span><input type="text" value={s.name} placeholder="Untitled game" onChange={(e) => s.setName(e.target.value)} /></label><p className="ms-note">{lines.length ? `The game begins with Main and has ${lines.length + 1} scenes.` : 'The game begins with the scene Main. Add more with the plus beside its name.'}</p><KindRow desk={desk} />{g && <Form desk={desk} n={g} only={['pad', 'grab', 'deep']} />}<div className="p3-line"><span /><button type="button" className="ms-btn" onClick={() => ask('new')}>Begin another game</button></div></>}
      {page === 'Keys' && <Keys desk={desk} />}{page === 'Picture' && g && <><Form desk={desk} n={g} only={['fits', 'sharp', 'pace', 'eases']} /><p className="ms-note">Fewer dots keeps a game quick on a slow phone. It gets them back as soon as there is time.</p></>}{page === 'World' && world && <Form desk={desk} n={world} />}</div></Over>;
};
export const Boxes: React.FC = () => { const b = useBox(), desk = useDesk3(); useSolid((d) => d.draft); useKeys(); useEffect(() => () => ask(''), []); if (!b || !desk.home) return null; return b === 'new' ? <NewBox /> : b === 'add' ? <AddBox desk={desk} /> : <Settings desk={desk} />; };
