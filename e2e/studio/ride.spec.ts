import { expect, test } from '@playwright/test';
import { firm } from '../../src/tools/video/graph';
import { settled } from '../../src/tools/video/group';
import { newNode, type ColourNode } from '../../src/tools/video/nodes';
import { seen } from '../../src/tools/video/fire/handles';
import { spaceOf, viewOf } from '../../src/tools/video/fire/look';
import { bodyOf, cameraOf } from '../../src/tools/video/fire/nodes';
import { FIRE_SETS, ignite } from '../../src/tools/video/fire/presets';
import { RIDE, ride } from '../../src/tools/video/fire/ride';

/* A fire that rides on something is, at every moment, where that is on the picture, as wide and as turned as it. */
for (const id of ['camp', 'tall', 'torch', 'firenado']) test(`a ${id} rides along with a place on the picture`, () => {
  const l = firm(settled(ignite([newNode()], FIRE_SETS.find((s) => s.id === id)!).list)), pic = l.find((n) => n.op === 'fire')!, wide = 16 / 9, path = [{ t: 0, at: [0.3, 0.7] as [number, number], wide: 0.2, turn: 0 }, { t: 1, at: [0.8, 0.2] as [number, number], wide: 0.05, turn: 20 }, { t: 2, at: [0.5, 0.9] as [number, number], wide: 0.4, turn: -35 }], got = ride(l, pic.id, path, wide); expect(got).toHaveLength(3); let first = 0;
  got.forEach(({ v }, i) => { const n: ColourNode = { ...pic, v: { ...pic.v, ...Object.fromEntries(RIDE.map((k, j) => [`s.fire.${k}`, v[j]])) } }, now = l.map((x) => (x === pic ? n : x)), sim = l.find((x) => x.op === 'firesim')!, size = ['x', 'y', 'z'].map((k, j) => sim.v[`s.firesim.size.${k}`] ?? [1.6, 2.4, 1.6][j]) as [number, number, number], view = viewOf(cameraOf(now, pic.id), size), s = spaceOf(bodyOf(now, pic.id), size), foot = seen(view, s.out([0, 0, 0]), wide), up = seen(view, s.out([0, 0.1, 0]), wide), side = seen(view, s.out([0.1, 0, 0]), wide);
    expect(Math.abs(foot.x - path[i].at[0])).toBeLessThan(0.002); expect(Math.abs(foot.y - path[i].at[1])).toBeLessThan(0.002); const lean = (Math.atan2((up.x - foot.x) * wide, foot.y - up.y) * 180) / Math.PI; expect(Math.abs(lean - path[i].turn)).toBeLessThan(8); const w = Math.hypot((side.x - foot.x) * wide, side.y - foot.y) / path[i].wide; first ||= w; expect(Math.abs(w / first - 1)).toBeLessThan(0.1); });
});
