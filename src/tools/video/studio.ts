import type { Line } from './lines';
import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Fn, Key } from '../media/keys';
import type { Engine } from './engine';
import type { Out } from './Export';
import type { LibraryTab } from './Library';
import type { Board, ColourNode, CurveId } from './nodes';
import { layerOf, placesOf, wholeOf, type Asset, type AudioItem, type Clip, type Grade, type Layer, type Project, type Selection, type TextItem, type TransitionKind } from './model';

/** Which graph the panels inside work on, where it is not the one of the chosen node. */

/** Keeps what is inside it to one node, whichever is chosen. */
export const NodeContext = createContext<string | undefined>(undefined);
/** Keeps what is inside it to one layer, whichever is selected. */
export const LayerContext = createContext<string | undefined>(undefined);
/** What the colour panels share: the node being worked on, what the pointer does on the picture, and how the picture is shown. */
/** What a dragged file from the library is marked with. */
export const DRAG_TYPE = 'application/x-jpxo-asset';
export interface ColourView { node: string; /** The graph worked on last. */ board: Board; /** The node whose picture the player shows instead of the finished one. */ view: string; /** The shape of a drawn mask that is being changed. */ shape: string; tool: '' | 'pick' | 'white' | 'bend' | 'pen' | 'roto' | 'brush' | 'rub' | 'magic' | 'magicout' | 'warp' | 'key'; curve: CurveId; /** The point of the colour net that is chosen. */ point?: string; peek: 0 | 1 | 2; before: boolean; window: boolean; /** The group that is open. */ into?: string; /** The tracker is open. */ track?: boolean; /** Width of the brush. */ size: number }
export interface Still { id: string; name: string; nodes: ColourNode[]; lut?: boolean }
/** What every panel of the video studio works with. */
export interface Studio {
  /** Nothing here comes after anything else, so there are no cuts and no timelines to put in. */ untimed?: boolean;
  /** Opens the sewing pattern of a node on the canvas. `how` makes another one for it first. */ pattern?: (layer: string, node: string, how?: string, /** Only changes the node. */ calm?: boolean) => void;
  engine: Engine; project: Project; assets: Asset[]; byId: Map<string, Asset>; sel: Selection; name: string; setName: (v: string) => void; total: number; theme: string;
  compact: boolean; playing: boolean; busy: boolean; recording: boolean; snap: boolean; loop: boolean; /** Squares where the picture is see-through. */ chess: boolean; setChess(on: boolean): void; quality: number; setQuality(q: number): void;
  setSnap: (v: boolean) => void; setLoop: (v: boolean) => void; select: (s: Selection) => void;
  setProject: (next: Project) => void; onProject: (patch: Partial<Project>, tag?: string) => void;
  onClip: (id: string, patch: Partial<Clip>, tag?: string) => void; onText: (id: string, patch: Partial<TextItem>, tag?: string) => void; onAudio: (id: string, patch: Partial<AudioItem>, tag?: string) => void;
  /** Sets values of an item. One that has points gets a point at the playhead instead. */ turn: (sel: NonNullable<Selection>, patch: Record<string, number>, tag?: string) => void;
  setKeys: (sel: NonNullable<Selection>, id: string, keys: Key[] | undefined, last?: number, tag?: string) => void; setFns: (sel: NonNullable<Selection>, id: string, fns: Fn[] | undefined, tag?: string) => void; clearGrade: (id: string, tag?: string) => void;
  /** Changes a clip or a text, whichever has this id. */ onLayer: (id: string, patch: Partial<Clip> & Partial<TextItem>, tag?: string) => void;
  /** Lets a number node drive a slider of a layer, or stops it. */ feed: (id: string, dial: string, from?: string, tag?: string) => void;
  /** Changes a layer's nodes. */ onNodes: (id: string, fn: (l: ColourNode[]) => ColourNode[], tag?: string, board?: Board, /** More to do with the layer in the same step. */ then?: <T extends Layer>(x: T) => T) => void; /** Sets the points of several values in one step. */ setMany: (sel: NonNullable<Selection>, all: Record<string, { keys?: Key[]; last?: number }>, tag?: string) => void;
  /** Changes the project that is on the table, as it is by then. */ onAll: (fn: (p: Project) => Project, tag?: string) => void;
  /** Takes off all keyframes and functions of a node. */ dropKeys: (clip: string, node: string) => void;
  colour: ColourView; setColour: (p: Partial<ColourView>) => void; stills: Still[]; keepStill: (s: Still) => void; dropStill: (id: string) => void;
  /** The stretch that is marked, to play over and over or to export. */ range: { a: number; b: number } | null; setRange: (r: { a: number; b: number } | null) => void; out: Out; setOut: (p: Partial<Out>) => void; /** Writes the video as the export settings say. */ startExport: () => void;
  gradeAll: (g: Grade) => void; cutAll: (id: string) => void; transition: (id: string, kind: TransitionKind | null) => void;
  browse: (kind: 'media' | 'audio') => void; take: (files: File[], put: boolean) => Promise<Asset[]>; place: (list: Asset[], at?: number, over?: boolean) => void; hide: (a: Asset) => void;
  addText: (style: Omit<TextItem, 'id' | 'start' | 'duration'>) => void; record: () => void; save: () => void;
  /** Puts a file into the project that nobody sees in the library, such as a dense mesh, or a new version of it. */ store?: (a: Asset) => void;
  /** Begins a drawing over the video at the playhead. */ draw: () => void; /** Lays a fire over the video at the playhead. Only a film can burn: the studios for still pictures have none. */ fire?: () => void; /** Lays one of the ready-made waters over it, the first one without a name. */ water?: (id?: string) => void; /** Puts a new 3D scene on the timeline, with a cube, a light and a camera. */ solid?: () => void;
  /** The main timeline, with all others in `lines`. */ root: Project; /** The timelines that are open, one inside the other. None means the main one is on the table. */ trail: Line[];
  /** Puts a timeline on the table. With a clip it opens at the moment the playhead is on. */ openLine: (id: string, clip?: string) => void; /** One step back, or to a timeline of the trail; '' is the main one. */ closeLine: (to?: string) => void; addLine: () => void;
  /** Makes a timeline of the chosen strip or of the marked part. */ fold: (of: 'sel' | 'range') => void; /** Puts what a strip holds back on this timeline. */ unfold: (clip: string) => void;
  renameLine: (id: string, name: string) => void; copyLine: (id: string) => void; dropLine: (id: string) => void;
  split: () => void; copy: () => void; remove: () => void; cutOff: (side: 'left' | 'right') => void;
  /** Shows a slider in the graph editor. */ /** Shows an editor, in a panel of its own if none has it yet. */ show: (kind: string, opt?: Record<string, unknown>, /** Leaves the layout as it is if no panel has it. */ calm?: boolean) => void; graph: (lane: string) => void;
  /** Brings a shelf of the library into view, in the library panel used last. */ openTab: (t: LibraryTab) => void;
  /** The library panels on screen, the one used last at the end. */ shelves: Map<string, { tab: LibraryTab; show: (t: LibraryTab) => void }>;
}
export const StudioContext = createContext<Studio | null>(null);
export const useStudio = () => useContext(StudioContext)!;

/** The clip that looks and colours go on: the selected one, or else the one under the playhead. Redraws only when that changes. */
export function useNear(s: Studio): Clip | undefined {
  const chosen = s.sel?.kind === 'clip' ? s.sel.id : '', places = placesOf(s.project.clips);
  const at = useSyncExternalStore(s.engine.clock.sub, () => (places.find((x) => s.engine.clock.t < x.end) ?? places.at(-1))?.clip.id);
  return s.project.clips.find((c) => c.id === (chosen || at));
}
/** What effects and colours go on: the selected text or sticker, or else the clip from above. */
export function useLayer(s: Studio): Layer | undefined { const near = useNear(s), only = useContext(LayerContext), kept = only ? layerOf(s.project, only) : undefined; return kept ?? (s.sel?.kind === 'whole' ? wholeOf(s.project) : undefined) ?? (s.sel?.kind === 'text' ? s.project.texts.find((x) => x.id === s.sel!.id) : undefined) ?? near; }
/** The clip whose way in is being chosen: the selected cut, or else the cut closest to the playhead. */
export function useCut(s: Studio): Clip | undefined {
  const chosen = s.sel?.kind === 'cut' ? s.sel.id : '', cuts = placesOf(s.project.clips).slice(1);
  const at = useSyncExternalStore(s.engine.clock.sub, () => { const t = s.engine.clock.t; let best = cuts[0]; for (const c of cuts) if (Math.abs(c.start - t) < Math.abs(best.start - t)) best = c; return best?.clip.id; });
  return s.project.clips.find((c) => c.id === (chosen || at));
}
