import { AUDIO } from './edit-audio';
import { STUDIO } from './edit-image';
import { OFFICE } from './edit-office';
import { VIDEO } from './edit-video';
import { EVERYDAY } from './everyday';
import { FAMOUS } from './famous';
import type { About, Act, Tier } from './grid';
import { MEMES } from './memes';
import { POP } from './pop';
import { SEASONS, seasonsAt } from './season';
import { SMALL_AUDIO } from './small-audio';
import { SMALL_DOCS } from './small-docs';
import { SMALL_IMAGE } from './small-image';
import { SMALL_LAST } from './small-last';
import { SMALL_VIDEO } from './small-video';
import { CONVERT } from './tools-convert';
import { IMAGE } from './tools-image';
import { PDF } from './tools-pdf';
import { REST } from './tools-rest';
import { WILD } from './wild';

export const ACTS: Act[] = [...EVERYDAY, ...PDF, ...IMAGE, ...CONVERT, ...REST, ...SMALL_AUDIO, ...SMALL_DOCS, ...SMALL_IMAGE, ...SMALL_VIDEO, ...SMALL_LAST, ...VIDEO, ...AUDIO, ...STUDIO, ...OFFICE, ...FAMOUS, ...POP, ...MEMES, ...SEASONS, ...WILD];

/** Out of 100 plays, how many are of each kind. */
export const ODDS: Record<Tier, number> = { common: 60, meme: 14, uncommon: 17, rare: 6, legendary: 3 };
/** In its season, how many of all but the rare and legendary ones are seasonal. */
export const IN_SEASON = .2;
/** The same for one that someone asked for: by tapping the word, or by opening the page. */
export const ON_ASKING = .55;
/** With a tool open or in the light, how many of the common ones show that very tool, and how many of the rest at least fit what it is about. */
const OWN = .75, FITTING = .6;

const one = <T,>(all: T[], dice: () => number) => all[Math.floor(dice() * all.length)];
const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** One that shows this very tool, if there is any. */
export function ofTool(tool: string | undefined, recent: string[] = [], dice: () => number = Math.random): Act | undefined {
  const own = ACTS.filter((a) => tool && a.tools?.includes(tool)), fresh = own.filter((a) => !recent.includes(a.id)), other = own.filter((a) => a.id !== recent[0]);
  return one(fresh.length ? fresh : other.length ? other : own, dice);
}
/** Draws the next one. Those in `recent`, the last one first, have to wait, unless nothing else is left. `tool` is the last part of the address of the tool that is open or in the light. */
export function draw({ tool, about = [], recent = [], date = new Date(), dice = Math.random, festival = IN_SEASON }: { festival?: number; tool?: string; about?: About[]; recent?: string[]; date?: Date; dice?: () => number } = {}): Act {
  const acts = ACTS.filter((a) => !a.until || day(date) < a.until), seasons = seasonsAt(date), fresh = (all: Act[]) => { const left = all.filter((a) => !recent.includes(a.id)); return left.length ? left : all; };
  let at = dice() * 100, tier = (Object.keys(ODDS) as Tier[]).find((k) => (at -= ODDS[k]) < 0) ?? 'common'; if (!acts.some((a) => a.tier === tier)) tier = 'common';
  // The same one may come back while its tool stays open, only not twice running.
  const own = tool && tier === 'common' ? acts.filter((a) => a.tools?.includes(tool) && a.id !== recent[0]) : []; if (own.length && dice() < OWN) return one(fresh(own), dice);
  const festive = tier === 'rare' || tier === 'legendary' ? [] : acts.filter((a) => a.season && seasons.includes(a.season)); if (festive.length && dice() < festival) return one(fresh(festive), dice);
  const all = acts.filter((a) => !a.season && a.tier === tier), fitting = all.filter((a) => a.about?.some((k) => about.includes(k)));
  return one(fresh(fitting.length && dice() < FITTING ? fitting : all), dice);
}
