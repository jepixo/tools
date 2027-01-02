import type { Act } from './engine';

/** The brushes: what each one does to the clay, how its stroke goes and how it feels in the hand. The numbers were set by hand on a head and a sphere. */
export type Stroke = 'dots' | 'free' | 'spray' | 'colours' | 'dragdot' | 'dragrect' | 'grab' | 'line';
export const STROKES: { id: Stroke; name: string; what: string }[] = [
  { id: 'free', name: 'Freehand', what: 'Evenly spaced along the way of the hand' }, { id: 'dots', name: 'Dots', what: 'One for each time the hand is read, denser where it is slow' }, { id: 'spray', name: 'Spray', what: 'Scattered round the way, each a little different' }, { id: 'colours', name: 'Colour spray', what: 'Scattered, and each in a slightly different colour' },
  { id: 'dragrect', name: 'Drag to size', what: 'One mark that grows and turns with the hand' }, { id: 'dragdot', name: 'Drag to place', what: 'One mark that follows until the hand lifts' }, { id: 'line', name: 'Line', what: 'Straight from the first place to the last' }, { id: 'grab', name: 'Hold', what: 'Keeps hold of what it took' },
];
export type Fall = 'smooth' | 'dome' | 'tip' | 'cone' | 'flat' | 'plateau' | 'needle';
export const FALLS: Record<Fall, { name: string; at: (t: number) => number }> = {
  smooth: { name: 'Smooth', at: (t) => 1 - t * t * (3 - 2 * t) }, dome: { name: 'Dome', at: (t) => Math.sqrt(Math.max(0, 1 - t * t)) }, tip: { name: 'Sharp', at: (t) => (1 - t) ** 2 }, needle: { name: 'Needle', at: (t) => (1 - t) ** 4 }, cone: { name: 'Straight', at: (t) => 1 - t }, plateau: { name: 'Plateau', at: (t) => (t < 0.55 ? 1 : 1 - ((t - 0.55) / 0.45) ** 2 * (3 - 2 * ((t - 0.55) / 0.45))) }, flat: { name: 'Flat', at: (t) => (t < 0.94 ? 1 : (1 - t) / 0.06) },
};
export type Group = 'Build' | 'Move' | 'Cut in' | 'Flatten' | 'Surface' | 'Smooth' | 'Paint' | 'Add' | 'Shape';
/** What a shape drawn on the screen is for. */
export type Shape = 'rect' | 'circle' | 'lasso' | 'curve';
export type ShapeUse = 'mask' | 'show' | 'clip' | 'trim' | 'slice';
export interface Brush {
  id: string; name: string; /** Two letters after B. */ keys: string; /** Other words people look for it by. */ also?: string; group: Group; what: string;
  act: Act | 'paint' | 'mask' | 'blur' | 'clone' | 'make'; /** Makes something new instead of working the clay. */ makes?: 'insert' | 'tube' | 'strap' | 'beads'; stroke: Stroke; fall: Fall; /** How strong it is at first, from 0 to 100. */ z: number; /** How much of the radius it moves at 100 in one go. */ k: number;
  /** How far apart marks are, as a part of the radius. */ gap?: number; focal?: number; alpha?: string; /** The mark turns with the stroke. */ turns?: boolean; /** Each mark is turned by chance. */ spin?: boolean; /** Digs by itself; Alt raises. */ digs?: boolean;
  /** How deep it sits. */ deep?: number; sample?: number; up?: number; down?: number; pinch?: number; lift?: number; times?: number; grain?: number; square?: boolean; aflat?: number; line?: boolean; /** Looks at the surface as it is now and not as it was when the stroke began. */ builds?: boolean; /** The plane stays where the stroke began. */ still?: boolean; topo?: boolean; before?: boolean; edges?: boolean; back?: number; wrap?: boolean; /** Works from what a pen presses. */ press?: { size?: number; z?: number };
  shape?: Shape; use?: ShapeUse;
}
const b = (id: string, name: string, keys: string, group: Group, act: Brush['act'], what: string, more: Partial<Brush> = {}): Brush => ({ id, name, keys, group, act, what, stroke: 'free', fall: 'smooth', z: 25, k: 0.5, press: { z: 1 }, ...more });
export const BRUSHES: Brush[] = [
  b('standard', 'Standard', 'ST', 'Build', 'draw', 'Raises the surface under it, straight out', { also: 'draw', fall: 'smooth' }),
  b('clay', 'Clay', 'CL', 'Build', 'clay', 'Lays on a flat strip and fills hollows first', { fall: 'plateau', z: 30, k: 0.4, deep: 0.02 }),
  b('buildup', 'Clay Build', 'CB', 'Build', 'clay', 'Lays strip over strip, the quickest way to mass', { also: 'claybuildup buildup', fall: 'plateau', z: 35, k: 0.7, alpha: 'pad', turns: true, square: true, builds: true, sample: 0.6 }),
  b('tubes', 'Clay Strips', 'CT', 'Build', 'clay', 'Narrow flat strips with an edge', { also: 'claytubes tubes', fall: 'flat', z: 35, k: 0.5, alpha: 'square', turns: true, square: true, sample: 0.7, gap: 0.15 }),
  b('softclay', 'Soft Clay', 'SC', 'Build', 'clay', 'Clay with a wide, gentle edge', { fall: 'smooth', z: 30, k: 0.45, builds: true }),
  b('concrete', 'Rough Clay', 'RC', 'Build', 'clay', 'Clay with a coarse skin', { also: 'softconcrete concrete', fall: 'plateau', z: 35, k: 0.6, alpha: 'rock', spin: true, builds: true }),
  b('layer', 'Layer', 'LA', 'Build', 'layer', 'One even height, however often it goes over itself', { fall: 'plateau', z: 40, k: 0.4 }),
  b('inflate', 'Inflate', 'IN', 'Build', 'inflate', 'Swells the surface along its own directions', { also: 'inflat', z: 25 }),
  b('blob', 'Blob', 'BL', 'Build', 'blob', 'Swells into a bead', { z: 25, k: 0.35 }),
  b('displace', 'Displace', 'DI', 'Build', 'elastic', 'Swells and keeps the detail that is there', { also: 'elastic', z: 25, k: 0.4 }),
  b('rake', 'Rake', 'RA', 'Build', 'draw', 'Pulls ridges behind it like a tool with teeth', { z: 30, k: 0.35, alpha: 'rake', turns: true, digs: true, fall: 'plateau', gap: 0.12 }),
  b('spheres', 'Bumps', 'BU', 'Build', 'draw', 'A round bump where you press, as large as you pull it', { also: 'orb sphere', stroke: 'dragrect', fall: 'dome', z: 60, k: 1 }),

  b('move', 'Move', 'MV', 'Move', 'grab', 'Takes hold and pulls', { also: 'grab', stroke: 'grab', z: 100, before: true, press: {} }),
  b('movetopo', 'Move Connected', 'MT', 'Move', 'grab', 'Pulls only what hangs together under it, such as one lip', { also: 'topological', stroke: 'grab', z: 100, topo: true, before: true, press: {} }),
  b('elastic', 'Move Elastic', 'ME', 'Move', 'grab', 'Pulls with a long, soft reach', { stroke: 'grab', z: 100, fall: 'tip', before: true, press: {} }),
  b('bend', 'Bend', 'BE', 'Move', 'bend', 'Pulls and turns along, for limbs and hair', { stroke: 'grab', z: 100, before: true, press: {} }),
  b('snake', 'Snake Hook', 'SH', 'Move', 'snake', 'Draws out horns, tails and tentacles', { also: 'snakehook', z: 100, gap: 0.08, pinch: 0.05, press: { size: 0.6 } }),
  b('nudge', 'Nudge', 'NU', 'Move', 'nudge', 'Pushes points along the surface', { also: 'thumb smear', z: 60, gap: 0.08 }),
  b('twist', 'Twist', 'TW', 'Move', 'rotate', 'Turns round the place you hold', { also: 'rotate spiral', stroke: 'grab', z: 100, before: true, press: {} }),
  b('swell', 'Scale', 'SZ', 'Move', 'scale', 'Makes what is under it larger or smaller as you pull', { stroke: 'grab', z: 100, before: true, press: {} }),
  b('spiral', 'Swirl', 'SI', 'Move', 'rotate', 'Stirs the surface round as it goes', { z: 20, k: 0.3 }),
  b('magnify', 'Magnify', 'MA', 'Move', 'pinch', 'Pushes points apart from its middle', { also: 'spread', z: 40, k: 0.25, digs: true, lift: 0.01 }),

  b('dam', 'Groove', 'DS', 'Cut in', 'draw', 'A fine sharp groove; with Alt a sharp ridge', { also: 'damstandard dam standard crease', fall: 'needle', z: 22, k: 0.55, digs: true, pinch: 0.09, line: true, gap: 0.08, focal: -10 }),
  b('slash', 'Slash', 'SL', 'Cut in', 'draw', 'A deep cut that starts and ends thin', { also: 'slash knife', fall: 'tip', z: 40, k: 0.9, digs: true, pinch: 0.06, line: true, gap: 0.08, press: { z: 1, size: 0.7 } }),
  b('chisel', 'Chisel', 'CH', 'Cut in', 'plane', 'Cuts a flat bottomed channel', { fall: 'flat', z: 60, k: 1, up: 1, down: 0, deep: -0.12, square: true, turns: true }),
  b('pinch', 'Pinch', 'PI', 'Cut in', 'pinch', 'Draws points together into an edge', { z: 40, k: 0.25 }),
  b('crease', 'Crease', 'CR', 'Cut in', 'pinch', 'Draws points onto the line of the stroke and lifts it', { also: 'pen soft crisp', z: 40, k: 0.3, line: true, lift: 0.02, gap: 0.1 }),
  b('stitch', 'Stitch', 'TI', 'Cut in', 'draw', 'A row of stitches', { also: 'stitchbasic', z: 40, k: 0.3, alpha: 'stitch', turns: true, gap: 1, fall: 'flat', square: true }),
  b('chain', 'Rope', 'RO', 'Cut in', 'layer', 'A rope that lies on the surface', { also: 'weave braid', z: 60, k: 0.5, alpha: 'rope', turns: true, gap: 0.6667, fall: 'flat', square: true, aflat: 1 }),

  b('flatten', 'Flatten', 'FL', 'Flatten', 'plane', 'Takes off and fills up to one plane', { z: 40, k: 1, up: 1, down: 1, fall: 'plateau' }),
  b('hard', 'Hard Polish', 'HP', 'Flatten', 'plane', 'Takes off what stands out and leaves hard planes', { also: 'hpolish polish', z: 35, k: 1, up: 1, down: 0.15, fall: 'plateau', deep: -0.01, sample: 0.8, back: 1 }),
  b('soft', 'Soft Polish', 'SP', 'Flatten', 'plane', 'Evens out and keeps soft edges', { also: 'spolish mpolish', z: 25, k: 1, up: 1, down: 0.5, fall: 'smooth', sample: 0.9 }),
  b('trim', 'Trim Planes', 'TD', 'Flatten', 'plane', 'Shaves off planes that follow the form', { also: 'trimdynamic', z: 45, k: 1, up: 1, down: 0, fall: 'flat', deep: -0.03, sample: 1, back: 1 }),
  b('planar', 'Planar', 'PL', 'Flatten', 'plane', 'Shaves down to the plane it began on', { also: 'planarcut trimadaptive', z: 70, k: 1, up: 1, down: 0, fall: 'flat', still: true, back: 1 }),
  b('fill', 'Fill', 'FI', 'Flatten', 'plane', 'Fills hollows up to the surface round them', { z: 40, k: 1, up: 0, down: 1, fall: 'smooth', deep: 0.01 }),
  b('scrape', 'Scrape', 'SR', 'Flatten', 'plane', 'Takes off peaks and leaves hollows', { z: 40, k: 1, up: 1, down: 0, fall: 'smooth' }),

  b('alphastamp', 'Stamp', 'SA', 'Surface', 'draw', 'Presses a shape on, as large as you pull it', { also: 'alpha', stroke: 'dragrect', alpha: 'reptile', fall: 'plateau', z: 40, k: 0.2 }),
  b('pores', 'Pores', 'PO', 'Surface', 'draw', 'Scatters skin', { also: 'skin texture', stroke: 'spray', alpha: 'pores', z: 25, k: 0.3, fall: 'smooth', gap: 0.4, spin: true }),
  b('rough', 'Roughen', 'RH', 'Surface', 'rough', 'Makes the surface uneven', { also: 'noise', z: 30, k: 0.15, grain: 7 }),
  b('sharpen', 'Sharpen', 'SE', 'Surface', 'sharpen', 'Makes edges and grooves stronger', { also: 'enhance', z: 25, k: 1, times: 1 }),
  b('morph', 'Go Back', 'MO', 'Surface', 'morph', 'Brings the stored form back where you paint', { also: 'morph', z: 40, k: 1 }),

  b('smooth', 'Smooth', 'SM', 'Smooth', 'smooth', 'Evens out. Shift does this with every other brush', { z: 60, k: 1, times: 1, gap: 0.2 }),
  b('smoother', 'Smooth Strong', 'SO', 'Smooth', 'smooth', 'Evens out many times over', { also: 'smoothstronger', z: 100, k: 1, times: 6, gap: 0.2 }),
  b('valleys', 'Smooth Hollows', 'SV', 'Smooth', 'smooth', 'Evens out only what lies deep', { also: 'smoothvalleys', z: 70, k: 1, up: 0, down: 1, times: 2 }),
  b('peaks', 'Smooth Peaks', 'SK', 'Smooth', 'smooth', 'Evens out only what stands out', { also: 'smoothpeaks', z: 70, k: 1, up: 1, down: 0, times: 2 }),
  b('relax', 'Relax', 'RX', 'Smooth', 'relax', 'Spreads points evenly and keeps the form', { also: 'smooth directional', z: 80, k: 1, times: 3 }),
  b('smoothgroups', 'Smooth in Groups', 'SG', 'Smooth', 'smooth', 'Evens out and leaves the borders of groups', { also: 'smoothgroups', z: 70, k: 1, times: 2, edges: true }),

  b('paint', 'Paint', 'PA', 'Paint', 'paint', 'Colour, as strong as RGB says', { also: 'polypaint colour color', z: 0, fall: 'plateau', press: { z: 1 } }),
  b('airbrush', 'Airbrush', 'AI', 'Paint', 'paint', 'Colour that builds up softly', { z: 0, fall: 'tip', builds: true, gap: 0.15 }),
  b('mottle', 'Mottle', 'MM', 'Paint', 'paint', 'Specks in slightly different colours, for skin', { z: 0, stroke: 'colours', alpha: 'warts', fall: 'plateau', gap: 0.35, spin: true }),
  b('blur', 'Blend Colours', 'BC', 'Paint', 'blur', 'Lets colours run into each other', { z: 0, builds: true, gap: 0.15 }),
  b('maskpen', 'Mask', 'MP', 'Paint', 'mask', 'Holds what it covers. Ctrl does this with every other brush', { also: 'maskpen', z: 100, fall: 'plateau' }),

  b('insert', 'Set a Part', 'IP', 'Add', 'make', 'Pull a part out of the clay, as large as you pull it. With Alt it cuts out when things are joined', { also: 'insert mesh imm', makes: 'insert', z: 0, press: {} }),
  b('tube', 'Tube', 'TU', 'Add', 'make', 'Draws a tube over the clay and past it, for horns, hair and cables', { also: 'curve tube', makes: 'tube', z: 0, press: { size: 1 } }),
  b('strap', 'Strap', 'SB', 'Add', 'make', 'Draws a flat band that lies on the clay', { also: 'curve strap belt', makes: 'strap', z: 0, press: {} }),
  b('beads', 'Row of Parts', 'RP', 'Add', 'make', 'Sets one part after the other along a line', { also: 'curve chain beads multi', makes: 'beads', z: 0, press: { size: 1 } }),

  ...([['mask', 'Mask', 'M'], ['show', 'Show', 'S'], ['clip', 'Clip', 'C'], ['trim', 'Trim', 'T'], ['slice', 'Slice', 'K']] as const).flatMap(([use, name, k]) => ([['rect', 'Box', 'R'], ['circle', 'Circle', 'C'], ['lasso', 'Lasso', 'L'], ['curve', 'Line', 'U']] as const).filter(([s]) => use !== 'show' || s !== 'curve').map(([shape, word, l]) => b(`${use}-${shape}`, `${name} ${word}`, `${k}${l}`, 'Shape', 'mask', { mask: 'Holds what the shape covers', show: 'Shows only what the shape covers; with Alt hides it', clip: 'Presses what is outside flat onto the shape', trim: 'Cuts off what is outside and closes the cut', slice: 'Cuts new edges and groups along the shape' }[use], { shape, use, also: `${{ mask: 'mask', show: 'select', clip: 'clip', trim: 'trim', slice: 'slice knife' }[use]}${shape}` }))),
];
export const brushOf = (id: string) => BRUSHES.find((x) => x.id === id) ?? BRUSHES[0];
/** Finds brushes by what people call them. */
export const findBrush = (q: string) => { const w = q.trim().toLowerCase().replace(/\s+/g, ' '), flat = w.replace(/ /g, ''); return !w ? BRUSHES : BRUSHES.filter((x) => `${x.name} ${x.also ?? ''} ${x.group}`.toLowerCase().includes(w) || `${x.name}${x.also ?? ''}`.toLowerCase().replace(/ /g, '').includes(flat)); };
/** The weights for the engine: 0 is the middle, 256 the edge. `focal` moves where it is half as strong. */
export const curve = (fall: Fall, focal: number, own?: (t: number) => number): Float32Array => { const at = own ?? FALLS[fall].at, i = Math.min(0.97, Math.max(0.03, (1 - focal / 100) / 2)), e = Math.log(0.5) / Math.log(i), o = new Float32Array(258); for (let j = 0; j < 258; j++) o[j] = j > 255 ? 0 : Math.max(0, at((j / 256) ** e)); return o; };
