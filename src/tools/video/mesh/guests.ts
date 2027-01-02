import type { ColourNode } from '../nodes';
import type { Work } from './work';
import type { Cam, Sight } from './cam';
import type { V3 } from './mesh';

/** How another studio brings its own tools into the viewport, such as brushes. It gets the pointer, the wheel and the keys before the viewport does, can lend a net for a thing or draw that thing by itself, and adds its own rows of tools. */
/** One place the pointer has been. A pen gives many of them for each picture, and all of them arrive. `x` and `y` count from the top left of the picture. */
export interface Touch { x: number; y: number; /** From 0 to 1. A mouse gives 0.5. */ press: number; /** How a pen leans, in degrees. */ lean: [number, number]; /** How it is turned round itself. */ twist: number; time: number; kind: 'mouse' | 'pen' | 'touch'; /** Into the scene. */ o: V3; d: V3 }
export interface Keys { shift: boolean; ctrl: boolean; alt: boolean; /** Which button went down, and all that are down now, as the browser counts them. */ button: number; buttons: number }
/** A net that belongs to a guest: typed arrays that can hold millions of points. Only what `dirty` says goes to the graphics card again. */
export interface Lent { /** Three numbers a point. */ x: Float32Array; face: Float32Array; tris: Uint32Array; /** Four bytes a point. */ colour?: Uint8Array; /** One byte a point: how much of it is masked. */ mask?: Uint8Array; /** Counts up when triangles have changed. */ made: number; /** First point and how many. It is emptied once they are taken. */ dirty: [number, number][] }
/** What a guest needs to draw by itself in the context of the viewport. Matrices are as WebGL wants them. */
export interface Eyes { view: Float32Array; proj: Float32Array; vp: Float32Array; eye: V3; flat: boolean; /** The picture in pixels, and how many of them make a point of the screen. */ w: number; h: number; ratio: number; dark: boolean; shading: string }
export interface Around {
  sight: Sight; ratio: number; ui: Work['ui']; nodes: ColourNode[]; scene: string; /** The layer the scene is on. */ layer: string;
  /** Tries out a change on the draft; `keep` puts it in the project as one step. */ change: (fn: (w: Work) => void, keep: boolean, tag?: string) => void; redraw: () => void;
  /** How the viewport looks at the scene, and a new way to. */ cam: Cam; look: (c: Partial<Cam>) => void; /** Which thing a point of the picture shows. */ under: (x: number, y: number) => string | undefined;
}
export interface Guest {
  id: string; /** Whether it is at work here. While it is, its tools take the place of those of the viewport. */ on: (a: Around) => boolean;
  /** The first touch. True keeps the pointer until it is lifted. */ down?: (t: Touch, k: Keys, a: Around) => boolean; move?: (all: Touch[], k: Keys, a: Around) => void; /** `gone` when the system took the pointer away. */ up?: (k: Keys, a: Around, gone: boolean) => void; /** The pointer goes by without being pressed, or leaves. */ over?: (t: Touch | undefined, k: Keys, a: Around) => void;
  /** True when it was taken, and the viewport leaves it alone. */ wheel?: (e: WheelEvent, a: Around) => boolean; key?: (e: KeyboardEvent, a: Around) => boolean; keyUp?: (e: KeyboardEvent, a: Around) => boolean;
  /** The viewport looks from somewhere else now. */ moved?: (a: Around) => void;
  /** Its net for a thing, in the space of that thing. The viewport draws it as it draws the others. */ net?: (id: string, a: Around) => Lent | undefined;
  /** Things that the viewport does not draw, because the guest does. */ hides?: (id: string, a: Around) => boolean;
  /** Draws with its own programs and buffers, right after the solid things and with their depth. Then once more after everything else, without. It may leave any state behind but the viewport's framebuffer has to stay bound. */ draw?: (g: WebGL2RenderingContext, e: Eyes, a: Around) => void; after?: (g: WebGL2RenderingContext, e: Eyes, a: Around) => void; /** The context is gone, and with it all that was made in it. */ lost?: (g: WebGL2RenderingContext) => void;
  /** Rings and lines that follow the pointer: pairs of places with a colour. */ lines?: (a: Around) => { a: V3; b: V3; colour: [number, number, number, number] }[];
  /** What stands in the head of the panel, at both sides and at the bottom. On a phone the three rows become one below the picture. */ Head?: React.FC<{ around: Around }>; Left?: React.FC<{ around: Around }>; Right?: React.FC<{ around: Around }>; Bottom?: React.FC<{ around: Around }>;
}
const all: Guest[] = [], hear = new Set<() => void>(); let count = 0;
export const guests = () => all; export const guestCount = () => count;
export const invite = (g: Guest) => { const i = all.findIndex((x) => x.id === g.id); if (i < 0) all.push(g); else all[i] = g; count++; hear.forEach((f) => f()); return () => { const k = all.indexOf(g); if (k >= 0) all.splice(k, 1); count++; hear.forEach((f) => f()); }; };
export const onGuests = (f: () => void) => { hear.add(f); return () => { hear.delete(f); }; };
