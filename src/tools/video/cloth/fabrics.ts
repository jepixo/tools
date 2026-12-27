import type { Skin } from './look';
import { PLAIN, type Fabric } from './solver';

/** Fabrics that are ready to use: how each one falls, and how it looks. Weights are what shops say for a square metre. */
export interface Ready { id: string; name: string; feel: Fabric; skin: Skin }
const feel = (o: Partial<Fabric>): Fabric => ({ ...PLAIN, tear: 0.5, uneven: 0.45, ...o }), skin = (o: Partial<Skin> & Pick<Skin, 'colour' | 'weave' | 'thread'>): Skin => ({ second: o.colour, back: 0, rough: 0.8, fuzz: 0.3, silk: 0, through: 0.15, sheer: 0, deep: 0.4, crease: 0, ...o });
export const FABRICS: Ready[] = [
  { id: 'cotton', name: 'Cotton', feel: feel({ weight: 0.14, stiff: 1.2e-5 }), skin: skin({ colour: [0.72, 0.69, 0.63], fuzz: 0.35, through: 0.25, weave: 'plain', thread: 0.0032 }) },
  { id: 'silk', name: 'Silk', feel: feel({ weight: 0.06, stiff: 1.5e-6, slant: 0.05, calm: 0.01 }), skin: skin({ colour: [0.42, 0.006, 0.02], second: [0.5, 0.01, 0.035], back: 0.6, rough: 0.45, fuzz: 0.12, silk: 0.8, through: 0.2, weave: 'satin', thread: 0.0008, deep: 0.12 }) },
  { id: 'denim', name: 'Denim', feel: feel({ weight: 0.42, stiff: 1.6e-4, slant: 0.3, calm: 0.04, tear: 0.75 }), skin: skin({ colour: [0.012, 0.032, 0.1], second: [0.42, 0.44, 0.46], back: 1, rough: 0.85, fuzz: 0.25, through: 0.02, weave: 'twill', thread: 0.0036, deep: 0.45, crease: 0.012 }) },
  { id: 'velvet', name: 'Velvet', feel: feel({ weight: 0.32, stiff: 5e-5, tear: 0.6 }), skin: skin({ colour: [0.012, 0.055, 0.035], second: [0.02, 0.05, 0.035], rough: 0.9, fuzz: 1, through: 0.02, weave: 'smooth', thread: 0.001, deep: 0 }) },
  { id: 'veil', name: 'Veil', feel: feel({ weight: 0.035, stiff: 1e-6, slant: 0.04, tear: 0.4 }), skin: skin({ colour: [0.75, 0.8, 0.92], rough: 0.6, fuzz: 0.1, silk: 0.2, through: 0.7, sheer: 0.7, weave: 'plain', thread: 0.0011, deep: 0.2 }) },
  { id: 'wool', name: 'Wool', feel: feel({ weight: 0.36, stiff: 9e-5, slant: 0.1, give: 0.04, calm: 0.05, tear: 0.6 }), skin: skin({ colour: [0.36, 0.2, 0.07], second: [0.16, 0.09, 0.035], back: 0.3, rough: 0.95, fuzz: 0.75, through: 0.03, weave: 'twill', thread: 0.0052, deep: 0.55 }) },
  { id: 'jersey', name: 'Jersey', feel: feel({ weight: 0.18, stiff: 6e-6, slant: 0.05, give: 0.12, pull: 700, tear: 0.8 }), skin: skin({ colour: [0.3, 0.33, 0.36], rough: 0.85, fuzz: 0.45, through: 0.12, weave: 'knit', thread: 0.0036, deep: 0.5 }) },
  { id: 'leather', name: 'Leather', feel: feel({ weight: 0.8, stiff: 9e-4, slant: 0.5, calm: 0.08, tear: 1 }), skin: skin({ colour: [0.11, 0.035, 0.014], second: [0.2, 0.12, 0.07], back: 1, rough: 0.42, fuzz: 0, silk: 0.1, through: 0, weave: 'leather', thread: 0.004, deep: 0.55, crease: 0.03 }) },
];
