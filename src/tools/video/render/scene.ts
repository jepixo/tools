import type { V3 } from '../fire/grid';
import type { Eye, View } from '../fire/look';
import type { Flat } from './flats';
import type { Tex } from './gpu';
import type { Fine } from './fine';

export type { V3, Eye };
/** What everything in a scene has in common. Fire, water, cloth and objects fill these in, and all three looks read them. Metres, seconds, linear light. */

/** What a thing is made of. Only `colour` and `rough` are needed. What a cloth says about its skin fits in here as it is. */
export interface Stuff {
  colour: V3; /** 0 is a mirror, 1 is chalk. */ rough: number;
  /** 1 is bare metal: it throws light back in its own colour. */ metal?: number;
  /** A clear layer on top, as on car paint, from 0 to 1. */ coat?: number;
  /** Soft shine at grazing light, as of cotton, velvet and skin. */ fuzz?: number;
  /** Long bright streaks along the threads, or along brushed metal. */ silk?: number;
  /** How much light comes through a thin sheet from behind. */ through?: number;
  /** 0 is solid, 1 like a veil. */ sheer?: number;
  /** 1 is clear, like glass or water. Then `bend` is how strongly it bends light, and `colour` is left of white light after a metre divided by `deep`. */ clear?: number; bend?: number; deep?: number;
  /** It gives light of its own. */ glow?: V3;
  /** Cloth: threads across, the back, the weave, metres from thread to thread, how high they stand, small creases. */ second?: V3; back?: number; weave?: number; thread?: number; high?: number; crease?: number;
  /** How large the sheet is in metres, how far from its edge it is stitched, and the colour of those stitches. */ wide?: [number, number]; hem?: number; stitch?: V3;
  /** Metres from knot to knot when it is a net. */ net?: number; /** Where it is torn: a small picture of how close a tear is (red) and which way it runs (green), how many metres that counts, and how much it frays. */ torn?: { tex: Tex; gap: number; fray: number };
  /** A picture on it: how much of it lies on the sheet across and up, how often it repeats, and whether what is see-through in it is cut away. `made` counts up with what it shows, `mean` is its colour from afar. */ print?: { tex: Tex; fit: [number, number, number, number]; cut: boolean; made: number; mean?: V3; /** It is on something solid, which has no threads. */ plain?: boolean };
  /** The material whose picture goes on it, how often it repeats, and whether what is see-through in it is cut away. Whoever draws it puts that picture into `print`. */ pic?: { of: string; many: number; cut: boolean };
}
/** A lamp as fire has it, with a size. */
export interface Lamp { kind: 'sun' | 'lamp' | 'spot'; round: number; up: number; pos: V3; aim: V3; cone: number; edge: number; colour: V3; /** Of a lamp it is what arrives one metre away. */ power: number; /** How large it is: a radius in metres, or for a sun half its width in degrees. The larger, the softer its shadows. */ wide?: number; /** The light of flames. What mirrors them shows no round lamp in their place. */ flames?: boolean }
/** What is all around. It gives light, and shows in everything that shines. */
export interface Room { kind: 'studio' | 'day' | 'evening' | 'night' | 'plain' | 'picture'; /** Degrees it is turned. */ turn: number; bright: number; colour: V3; /** How many heaps of cloud stand in the sky, from 0 to 1. Only seen where the surroundings are. */ clouds?: number; /** Of a picture: a full turn from left to right, straight up at the top, linear, three numbers a point. */ picture?: { w: number; h: number; d: Float32Array } }
/** A net of triangles. `x` has four numbers a point (the fourth is free), `face` four (which way it faces), `uv` two (metres on a sheet). */
export interface Net { x: Float32Array; face: Float32Array; uv?: Float32Array; tris: Uint32Array; /** Counts up when places have changed, and when triangles have. */ moved: number; made: number }
/** One thing with a net. */
export interface Thing { id: string; net: Net; stuff: Stuff; /** Where it stands: twelve numbers, three columns that say where its sides point and one with its place. Nothing: as the net says. */ at?: Float32Array; /** A simpler net of the same thing for rays and for light from the sky. */ low?: Net; /** Pieces of a very dense net in many finenesses. */ fine?: Fine; /** Half as wide, high and deep as it is, if it is a ball. Rays then find it without its net. */ ball?: V3; /** No straight line leaves it and comes back in. */ convex?: boolean; /** Water and the like. Drawn looks do not treat it as glass. */ liquid?: boolean; /** Thin sheets are seen from both sides. */ thin?: boolean; /** 0 is not seen itself, but throws shadows and is mirrored. */ seen?: boolean;
  /** A sheet that things stand on or in front of, like a floor or a wall. It may be large without making the shadows of everything else coarse. */ flat?: boolean;
  /** It stands in for something in footage: nothing is seen of it but the shadows that fall on it, this dark from 0 to 1, and it hides what is behind it. */ catch?: number }
export interface Ground { /** `catch` only shows the shadows on it, so that things can stand in footage. */ kind: 'none' | 'catch' | 'solid'; high: number; stuff: Stuff; /** How dark its shadows are, from 0 to 1. */ shadow: number }
export interface Toon { /** Steps from dark to light. */ steps: number; /** How soft the edge between two steps is, from 0 to 1. */ soft: number; /** What shadows are tinted with. */ shade: V3; /** Light along the edge. */ rim: number; /** How wide the lines are, in thousandths of the height of the picture. */ ink: number; line: V3; /** How much of the lines is inside of things: creases and edges. */ inner: number }
export type LookKind = 'toon' | 'real' | 'traced' | 'anime' | 'painted';
/** Smoke among the things: a small picture for each lamp of how much of its light the smoke takes. `is` changes with the smoke. */
export interface Veil { is: string; draw(lamps: Lamp[]): Record<string, unknown> }
export interface Scene { veil?: Veil; /** Sprites and levels made of tiles, as a camera sees them. */ flats?: (v: View) => Flat[]; /** The same in words, for whoever asks whether anything has changed. */ flat?: string; /** For a look that is drawn and not lit: water throws no shadow there. */ drawn?: boolean; things: Thing[]; lamps: Lamp[]; room: Room; ground: Ground; eye: Eye; /** What the camera looks at the middle of, in metres. */ stage: V3; exposure: number; /** Contrast: 0 is as light falls, 1 is like a strong film. Leave it at 0 for things that have to match footage. */ punch: number; toon: Toon; /** Shows what is around behind the things. Otherwise it stays see-through. */ behind: boolean; /** Times light bounces, for rays. */ bounces: number; /** How strong the light is that glass, water and metal gather: 1 is as in life, 0 leaves it out. */ caustics?: number; /** How far they split it into colours, from 0 to 1. */ rainbow?: number; /** How strong the light is that goes from thing to thing in the realistic look: 1 is as in life. Without it only the sky fills the shade, as a guess. */ bounce?: number; /** A picture of the fire that burns there, for what mirrors it: light, see-through where there is none. It stands upright around `mid` and always looks at who looks at it. `half` is half of how wide and high it is, `gain` how bright. */ flames?: { tex: Tex; mid: V3; half: [number, number]; gain: number } }
export const PLAIN_TOON: Toon = { steps: 3, soft: 0.06, shade: [0.42, 0.36, 0.66], rim: 0.5, ink: 4.5, line: [0.02, 0.015, 0.04], inner: 0.6 };

/** Which net it is, and how it is now, in a word. Nets have numbers of their own: a box that gets wider is another net, although both have never moved. */
const nets = new WeakMap<Net, number>(); let many = 0; export const wordOf = (n: Net) => { let k = nets.get(n); if (!k) nets.set(n, (k = ++many)); return `${k},${n.moved},${n.made}`; };
