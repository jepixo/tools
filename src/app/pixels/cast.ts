import { EVERYDAY } from './everyday';
import { FAMOUS } from './famous';
import type { About, Act, Tier } from './grid';
import { SEASONS, seasonsAt } from './season';
import { WILD } from './wild';

export const ACTS: Act[] = [...EVERYDAY, ...FAMOUS, ...SEASONS, ...WILD];

/** Out of 100 plays, how many are of each kind. */
export const ODDS: Record<Tier, number> = { common: 58, uncommon: 30, rare: 9, legendary: 3 };
/** In its season, how many of the common and uncommon ones are seasonal. */
export const IN_SEASON = .4;
/** With a tool open, how many have to do with what it is for. */
const FITTING = .6;

const one = <T,>(all: T[], dice: () => number) => all[Math.floor(dice() * all.length)];
/** Draws the next one. Those in `recent` have to wait, unless nothing else is left. */
export function draw({ about = [], recent = [], date = new Date(), dice = Math.random }: { about?: About[]; recent?: string[]; date?: Date; dice?: () => number } = {}): Act {
  let at = dice() * 100; const tier = (Object.keys(ODDS) as Tier[]).find((k) => (at -= ODDS[k]) < 0) ?? 'common', usual = tier === 'common' || tier === 'uncommon', now = seasonsAt(date);
  const fresh = (all: Act[]) => { const left = all.filter((a) => !recent.includes(a.id)); return left.length ? left : all; };
  const festive = ACTS.filter((a) => a.season && now.includes(a.season));
  if (usual && festive.length && dice() < IN_SEASON) return one(fresh(festive), dice);
  const all = ACTS.filter((a) => !a.season && a.tier === tier), fitting = all.filter((a) => a.about?.some((k) => about.includes(k)));
  return one(fresh(fitting.length && dice() < FITTING ? fitting : all), dice);
}
