import type { Skin } from './look';
import { PLAIN, type Fabric } from './solver';

/** Fabrics that are ready to use: how each one falls, and how it looks. Weights are what shops say for a square metre. */
export interface Ready { id: string; name: string; feel: Fabric; skin: Skin }
const feel = (o: Partial<Fabric>): Fabric => ({ ...PLAIN, tear: 0.5, uneven: 0.45, ...o }), skin = (o: Partial<Skin> & Pick<Skin, 'colour' | 'weave' | 'thread'>): Skin => ({ second: o.colour, back: 0, rough: 0.8, fuzz: 0.3, silk: 0, through: 0.15, sheer: 0, deep: 0.4, crease: 0, hem: 0.02, ...o });
export const FABRICS: Ready[] = [
  { id: 'cotton', name: 'Cotton', feel: feel({ weight: 0.14, stiff: 1.2e-5, crook: 0.5 }), skin: skin({ fray: 0.7, colour: [0.72, 0.69, 0.63], fuzz: 0.35, through: 0.4, weave: 'plain', thread: 0.0022, deep: 0.45, crease: 0.16 }) },
  { id: 'silk', name: 'Silk', feel: feel({ weight: 0.06, stiff: 1.5e-6, slant: 0.05, calm: 0.01, crook: 0.15 }), skin: skin({ fray: 0.4, colour: [0.42, 0.006, 0.02], second: [0.5, 0.01, 0.035], back: 0.6, rough: 0.5, fuzz: 0.12, silk: 0.85, through: 0.2, weave: 'satin', thread: 0.0009, deep: 0.08, crease: 0.03 }) },
  { id: 'denim', name: 'Denim', feel: feel({ weight: 0.42, stiff: 1.6e-4, slant: 0.3, calm: 0.04, tear: 0.75, crook: 0.3 }), skin: skin({ fray: 1, colour: [0.012, 0.032, 0.1], second: [0.2, 0.23, 0.29], back: 1, rough: 0.85, fuzz: 0.25, through: 0.02, weave: 'twill', thread: 0.0015, deep: 0.5, crease: 0.12, stitch: [0.55, 0.24, 0.04] }) },
  { id: 'velvet', name: 'Velvet', feel: feel({ weight: 0.32, stiff: 5e-5, tear: 0.6, crook: 0.45 }), skin: skin({ fray: 0.5, colour: [0.012, 0.055, 0.035], second: [0.02, 0.05, 0.035], rough: 0.9, fuzz: 1, through: 0.02, weave: 'smooth', thread: 0.002, deep: 0.35, crease: 0.1 }) },
  { id: 'veil', name: 'Veil', feel: feel({ weight: 0.035, stiff: 1e-6, slant: 0.04, tear: 0.4, crook: 0.5 }), skin: skin({ fray: 0.5, colour: [0.75, 0.8, 0.92], rough: 0.6, fuzz: 0.1, silk: 0.2, through: 0.7, sheer: 0.7, weave: 'plain', thread: 0.0014, deep: 0.25, crease: 0.04 }) },
  { id: 'wool', name: 'Wool', feel: feel({ weight: 0.36, stiff: 9e-5, slant: 0.1, give: 0.04, calm: 0.05, tear: 0.6, crook: 0.6 }), skin: skin({ fray: 0.8, colour: [0.33, 0.175, 0.06], second: [0.2, 0.11, 0.04], back: 0.3, rough: 0.95, fuzz: 0.75, through: 0.03, weave: 'twill', thread: 0.003, deep: 0.6, crease: 0.05 }) },
  { id: 'jersey', name: 'Jersey', feel: feel({ weight: 0.18, stiff: 6e-6, slant: 0.05, give: 0.12, pull: 700, tear: 0.8, crook: 0.8 }), skin: skin({ fray: 0.2, colour: [0.3, 0.33, 0.36], rough: 0.85, fuzz: 0.45, through: 0.12, weave: 'knit', thread: 0.0024, deep: 0.5, crease: 0.04 }) },
  { id: 'leather', name: 'Leather', feel: feel({ weight: 0.8, stiff: 9e-4, slant: 0.5, calm: 0.08, tear: 1, crook: 0.9 }), skin: skin({ fray: 0, colour: [0.11, 0.035, 0.014], second: [0.2, 0.12, 0.07], back: 1, rough: 0.45, fuzz: 0, silk: 0.1, through: 0, weave: 'leather', thread: 0.0022, deep: 0.4, crease: 0.08, hem: 0.012 }) },
  { id: 'foil', name: 'Foil', feel: feel({ weight: 0.06, stiff: 4e-5, slant: 1, give: 0.02, calm: 0.03, tear: 0.4, crook: 0.6 }), skin: skin({ fray: 0, colour: [0.75, 0.42, 0.1], second: [0.8, 0.48, 0.14], back: 0, rough: 0.28, fuzz: 0, silk: 1, through: 0, weave: 'smooth', thread: 0.002, deep: 0, crease: 0.06, hem: 0.012, stitch: [0.62, 0.34, 0.08] }) },
];
