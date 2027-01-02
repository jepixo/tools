import type { Axis } from './solid';

/** What settings of things in space are called in 3D programs. The other studios say it in everyday words, such as Dull and Bends light. The 3D Studio uses these everywhere: in the properties, on the nodes, in the timeline and on the curves. */
const PLACE = { pos: 'Location', turn: 'Rotation', size: 'Scale', scale: 'Scale', up: 'Parent', aim: 'Track to' };
export const WORDS: Record<string, Record<string, string>> = {
  object3d: { ...PLACE, size: 'Dimensions', as: 'Ray visibility', dark: 'Shadow strength', round: 'Bevel', geo: 'Mesh', stuff: 'Material' }, rig3d: PLACE, cam3d: { ...PLACE, lens: 'Focal length' },
  stuff3d: { col: 'Base colour', rough: 'Roughness', metal: 'Metallic', coat: 'Coat', clear: 'Transmission', bend: 'IOR', tint: 'Absorption', fuzz: 'Sheen', silk: 'Anisotropic', glow: 'Emission strength', glowc: 'Emission' },
  room3d: { bright: 'Strength', turn: 'Rotation', kind: 'Background' }, firelamp: { pos: 'Location', aim: 'Target', soft: 'Blend', power: 'Strength', cone: 'Spot size', kind: 'Type' },
  scene3d: { look: 'Render engine', passes: 'Samples', clean: 'Denoise', bounces: 'Max bounces', steps: 'Volume steps', soft: 'Light softness', rainbow: 'Dispersion', behind: 'Background', expo: 'Exposure', punch: 'Contrast', eye: 'Camera', room: 'World', size: 'Domain', place: 'Domain location', turn: 'Domain rotation' },
  geobevel: { on: 'Limit method' }, georows: { own: 'Fit' }, geowave: { long: 'Width', time: 'Phase' },
};
const FOLDS: Record<string, string> = { 'Hangs on': 'Relations', Glows: 'Emission' };
let on: Axis[] | undefined;
/** The 3D Studio says which way its axes go while it is open, and nothing when it closes. */
export const speak3 = (axes?: Axis[]) => { on = axes; };
export const wordFor = (op: string | undefined, id: string, name: string): string => (on && op ? (id.startsWith('fold:') ? FOLDS[name] : WORDS[op]?.[id]) ?? name : name);
/** The name of one number of a setting, such as `s.object3d.pos.y`. Its axis is called as in the view, with a minus where it counts the other way. */
export const wordOfDial = (id: string, name: string): string => {
  if (!on) return name; const m = /(?:^|:)(?:s\.(\w+)\.(\w+)(?:\.([xyz]))?|b\.[^.]+\.([prs])([xyz]))$/.exec(id); if (!m) return name; const bone = m[4] && { p: 'Location', r: 'Rotation', s: 'Scale' }[m[4]], said = bone ?? WORDS[m[1]]?.[m[2]], c = m[3] ?? m[5]; if (!said) return name; if (!c) return said; if (bone) return `${said} ${c.toUpperCase()}`;
  const a = on.find((q) => 'xyz'[q.i] === c); return a ? `${said} ${a.s < 0 && !/^(scale|dimensions)$/i.test(said) ? '−' : ''}${a.name}` : name;
};
