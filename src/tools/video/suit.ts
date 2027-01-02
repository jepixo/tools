import type React from 'react';
import type { Project as Desk } from '../audio/mixer';
import type { Kind } from '../media/vault';
import type { Editor, Space } from '../media/panes';
import type { Reels } from './sound';
import type { Asset, Project, Selection } from './model';
import type { Studio } from './studio';

/* The video studio can be worn by another studio: the same project, layers, nodes, library and panels, laid out for other work and with panels of its own. What it needs beyond that it says here. Nothing of it is loaded in the video studio itself. */

/** What the studio hands to whoever wears it. */
export interface Hands { studio: Studio; reels: Reels; root: Project; /** The timeline on the table. */ open: string; goTo: (ids: string[]) => void; writeRoot: (fn: (p: Project) => Project, tag?: string) => void; setAssets: React.Dispatch<React.SetStateAction<Asset[]>>; setSel: (s: Selection) => void; /** The panel that is open on a phone. */ sheet: string; setSheet: (id: string) => void; /** The projects are being looked at. */ away: boolean }
export interface Worn {
  /** Stands round everything, for what its own panels share. */ wrap?: (all: React.ReactNode) => React.ReactNode;
  /** Takes the place of the export button. */ acts?: React.ReactNode;
  /** Keys that mean something else here. True once it has done something. */ key?: (e: KeyboardEvent) => boolean;
  /** The keys at the foot of a phone, in place of the usual ones while nothing is chosen. */ keys?: (key: (word: string, icon: React.ReactNode, on: () => void, lit?: boolean) => React.ReactNode) => React.ReactNode;
  /** Another project comes. */ clear?: () => void;
}
export interface Suit {
  /** In the list of tools. */ id: string; name: string; kind: Kind; hue: string; untitled: string; /** Above the list of projects. */ projects: string; /** Where the layout is kept. */ store: string;
  editors: Record<string, Editor>; ship: () => Space[];
  /** What a phone shows above and below. */ main: string; rest: string; /** The panels beside which `main` stays. Any other one is about the picture being worked on. */ stays?: string[];
  /** Puts a project in order after every change. */ after?: (p: Project) => Project; /** What a new or an opened project is turned into, and the timeline that is opened with it. */ begin?: (p: Project) => { project: Project; open: string };
  /** The tracks of the mixer, where they are not the clips. */ desk?: (root: Project, assets: Map<string, Asset>) => Desk; /** Carries what was turned on them back. */ desked?: (root: Project, was: Desk, now: Desk) => Project;
  /** Something new comes onto the picture instead of onto the timeline. */ place?: (p: Project, list: Asset[]) => Project;
  /** Everything it does while it is open. */ use?: (h: Hands) => Worn;
  /** Whether there is a time that runs from here to there. */ timed: boolean;
}
