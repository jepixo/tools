import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Asset, Live, Project } from '../video/model';
import type { Line } from '../video/lines';
import type { Director } from './director';
import type { Outs } from './outs';
import type { Sources } from './sources';
import type { Title } from './show';

/** What the panels of the live studio share, beside what every panel of the video studio has. */
export interface Stage {
  director: Director; sources: Sources; outs: Outs; root: Project; live: Live; /** The shot or title being worked on. */ open: string; shots: Line[]; overs: Line[];
  /** One press on a shot puts it on air. Otherwise it is only got ready. */ quick: boolean; setQuick: (on: boolean) => void; /** The show can be heard in the room. */ loud: boolean; setLoud: (on: boolean) => void;
  /** Works on a shot or a title. */ edit: (id: string) => void; /** Puts the one that is ready on air, by its way or with a hard cut, and gets the last one ready. */ take: (cut?: boolean) => void; /** What a press on a shot does. */ press: (id: string) => void; goLive: (id: string, cut?: boolean) => void; /** Shows nothing but the picture on air. */ bare: () => void;
  addShot: () => void; /** A shot in a ready-made place, with the source of the shot on the table in it. */ addPlace: (id: string) => Promise<void>; /** Takes a green wall away from a source on every shot, or puts it back. */ green: (a: Asset, on: boolean) => void; setLive: (p: Partial<Live>, tag?: string) => void; addTitle: (t: Title) => void; write: (id: string, fn: (p: Project) => Project, tag?: string) => void; moveShot: (id: string, by: number) => void;
  camera: (from?: string, back?: boolean) => Promise<void>; screen: () => Promise<void>; microphone: (from?: string) => Promise<void>; /** Turns a source that is off on again. */ wake: (a: Asset) => Promise<void>; put: (a: Asset, fresh?: boolean) => void; forget: (a: Asset) => void;
}
export const LiveContext = createContext<Stage | null>(null);
export const useLive = () => useContext(LiveContext)!;
/** Follows what the director does. */
export const useAir = () => { const { director: d } = useLive(); useSyncExternalStore(d.sub, d.count); return d; };
export const useOuts = () => { const { outs } = useLive(); useSyncExternalStore(outs.sub, outs.count); return outs; };
export const useSources = () => { const { sources } = useLive(); useSyncExternalStore(sources.sub, sources.count); return sources; };

/** The size and the number of pictures of the last show, which are up to the device and not to the project. */
const FIT = 'jpxo_live_fit';
export const fitWas = (): { short: number; fps: number; rate: number } => { try { return { short: 720, fps: 30, rate: 6, ...JSON.parse(localStorage.getItem(FIT) ?? '{}') as object }; } catch { return { short: 720, fps: 30, rate: 6 }; } };
export const keepFit = (v: { short: number; fps: number; rate: number }) => { try { localStorage.setItem(FIT, JSON.stringify(v)); } catch { /* private window */ } };
