import React, { useEffect, useRef } from 'react';
import type { ToolDefinition } from '../types/tool';
import { CATEGORY_HUE, hueOf, iconMask } from './ToolIcon';
import { aim, createHead, hang, type MovingHead } from './movingHead';
import { createPace } from './pace';
import { similarity } from './similar';

const RAD = Math.PI / 180;
const SPEED = 0.6; // px per 60 Hz frame, as in Suite
const GROW = 0.18; // how much a lit icon swells
const TILT = 14; // how far icons lean on the slope
const NARROW = 760;

interface Point { x: number; y: number; lean: number }
interface Point2 { x: number; y: number }
interface Lane { dir: 1 | -1; length: number; at: (d: number) => Point }
interface Geometry { size: number; step: number; reach: number; hold: number; edge: number; rest: { x: number; y: number }; lanes: Lane[] }
interface Slot { el: HTMLElement; lane: number; i: number; d: number; x: number; y: number; lean: number; lit: number; tool?: ToolDefinition; set: Record<string, string> }

function slope(x0: number, y0: number, angle: number, end: number, dir: 1 | -1): Lane {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return { dir, length: end, at: (d) => ({ x: x0 + d * cos, y: y0 + d * sin, lean: 1 }) };
}

/** Drops from (x, top), rounds a corner at `elbow`, then runs down the slope: a slanted L. */
function bent(x: number, top: number, elbow: number, radius: number, angle: number, bottom: number, dir: 1 | -1): Lane {
  const turn = Math.PI / 2 - angle;
  const cut = radius * Math.tan(turn / 2);
  const straight = Math.max(0, elbow - cut - top), arc = radius * turn;
  const cx = x + radius, cy = top + straight;
  const ex = cx - radius * Math.cos(turn), ey = cy + radius * Math.sin(turn);
  return {
    dir, length: straight + arc + Math.max(0, bottom - ey) / Math.sin(angle),
    at: (d) => {
      if (d < straight) return { x, y: top + d, lean: 0 };
      if (d < straight + arc) { const a = (d - straight) / radius; return { x: cx - radius * Math.cos(a), y: cy + radius * Math.sin(a), lean: a / turn }; }
      const s = d - straight - arc; return { x: ex + s * Math.cos(angle), y: ey + s * Math.sin(angle), lean: 1 };
    },
  };
}

function measure(w: number, h: number): Geometry {
  if (w <= NARROW) {
    const angle = 37.5 * RAD, size = w * 0.115, y0 = w * 0.62 + Math.max(0, h - w * 1.78) * 0.4;
    const x0 = -size, len = (w + size * 2) / Math.cos(angle), up = size * Math.tan(angle);
    return { size, step: size * 1.26, reach: w * 0.4, hold: size * 2.4, edge: w, rest: { x: w * 0.44, y: y0 + w * 0.37 }, lanes: [slope(x0, y0 - up, angle, len, 1), slope(x0, y0 - up + w * 0.177, angle, len, -1)] };
  }
  const angle = 38.5 * RAD, tan = Math.tan(angle), size = Math.min(76, Math.max(36, w * 0.038)), gap = size * 1.75;
  const x = w * 0.031, elbow = Math.max(w * 0.1, h - (w * 0.42 - x) * tan), bottom = h + size;
  const left = -size, y1 = elbow - (x - left) * tan;
  const side = (k: number, dir: 1 | -1) => slope(left, y1 + gap * k, angle, Math.max(size, bottom - y1 - gap * k) / Math.sin(angle), dir);
  // The light rests on the belts. In a tall window they run far below the middle, and a light resting off them lost its tool at once.
  const on = elbow + (w * 0.2 - x) * tan, rest = { x: w * 0.2, y: Math.min(on + gap * 2, Math.max(on, h * 0.65 + w * 0.05)) };
  return { size, step: size * 1.26, reach: w * 0.17, hold: Math.max(150, size * 2.4), edge: w * 0.463, rest, lanes: [bent(x, 0, elbow, w * 0.07, angle, bottom, 1), side(1, -1), side(2, 1)] };
}

/** A small tile of film grain: light and dark specks of random strength. */
function grain(): string {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); if (!g) return 'none';
  const px = g.createImageData(128, 128);
  for (let i = 0; i < px.data.length; i += 4) { px.data.fill(Math.random() < 0.5 ? 0 : 255, i, i + 3); px.data[i + 3] = Math.random() ** 2 * 255; }
  g.putImageData(px, 0, 0); return `url(${c.toDataURL()})`;
}

/** Shuffled afresh on every visit, popular tools first. Neighbours differ in colour while another colour is left. */
function beltOrder(tools: ToolDefinition[]): ToolDefinition[] {
  const shuffled = (list: ToolDefinition[]) => list.map((tool) => ({ tool, at: Math.random() })).sort((a, b) => a.at - b.at).map((x) => x.tool);
  const left = [...shuffled(tools.filter((t) => t.popular)), ...shuffled(tools.filter((t) => !t.popular))], out: ToolDefinition[] = [];
  while (left.length) {
    const last = out.length ? CATEGORY_HUE[out[out.length - 1].category] : '';
    out.push(...left.splice(Math.max(0, left.findIndex((t) => CATEGORY_HUE[t.category] !== last)), 1));
  }
  return out;
}

/**
 * Conveyor belts of tools under three moving stage lights (two on phones). The main light follows the
 * pointer (or picks a passing tool, or holds on the best search match) and the others light tools like it.
 */
export const Belt: React.FC<{ tools: ToolDefinition[]; match?: ToolDefinition; away: boolean; onAim: (t: ToolDefinition) => void; onOpen: (t: ToolDefinition) => void }> = (props) => {
  const live = useRef(props); live.current = props;
  const root = useRef<HTMLDivElement>(null), belt = useRef<HTMLDivElement>(null), rig = useRef<HTMLDivElement>(null), rod = useRef<SVGSVGElement>(null), post = useRef<SVGSVGElement>(null);

  useEffect(() => {
    root.current!.style.setProperty('--grain', grain());
    const stage = root.current!, still = matchMedia('(prefers-reduced-motion: reduce)');
    const order = beltOrder(live.current.tools);
    let geo: Geometry, slots: Slot[] = [], offsets: number[] = [], next = 0, raf = 0, last = performance.now(), seen = last, speed = 0, on = false;
    let aimed: Slot | undefined, resting: Slot | undefined, shown = '', matchId = '', lent: Slot | undefined, lentId = '', before: Slot | undefined;
    const born = last, alike = similarity(order);
    const heads = [0, 1, 2].map((k) => createHead(rig.current!.querySelector<HTMLElement>(`.ray[data-k='${k}']`)!, rig.current!.querySelector<SVGSVGElement>(`.head[data-k='${k}']`)!, k === 1 ? 2 : 1));
    const [left, main, right] = heads;
    const pace = createPace((p) => { stage.dataset.pace = `${p}`; });
    // The colour goes only onto the lights and the lit icons. On the whole stage, every change repainted every icon.
    let beam = '#3FC8FF';
    const put = (s: Slot, name: string, value: string) => { if (s.set[name] !== value) { s.set[name] = value; s.el.style.setProperty(name, value); } };
    // The two companions of the tool in the main light: which slots, and which tool they were chosen for.
    let mates: { head: MovingHead; slot: Slot; tool: ToolDefinition }[] = [], matesOf = '', since = 0, looked = 0, wanted = '';
    // `away` sends the belts off the end and packs the lights up; clearing it brings everything back in.
    let out = live.current.away, turned = out ? -Infinity : born, shift = out ? 1 : -1;
    stage.classList.add(out ? 'is-gone' : 'is-in');
    const pointer = { x: -1e4, y: -1e4, until: 0 };

    const give = (s: Slot, t: ToolDefinition) => { s.tool = t; s.el.style.setProperty('--glyph', iconMask(t.id)); };
    const deal = (s: Slot) => give(s, order[next++ % order.length]);
    // A tool put on the belt as the best match goes again once the light moves on, or copies of it would pile up.
    const drop = () => { if (resting && resting === lent && resting.tool?.id === lentId) deal(resting); resting = lent = undefined; };
    const count = (l: Lane) => Math.ceil(l.length / geo.step) + 1;
    const place = (s: Slot) => {
      const lane = geo.lanes[s.lane], loop = count(lane) * geo.step;
      const d = (((s.i * geo.step + offsets[s.lane]) % loop) + loop) % loop;
      if (Math.abs(d - s.d) > loop / 2 && s.tool) { deal(s); if (resting === s) resting = undefined; }
      s.d = d; Object.assign(s, lane.at(d + shift * lane.length * 1.15 * lane.dir));
    };
    /** Mounts the lights in a triangle on a curved rod beside the search box, or on phones one on each of two rods. */
    const rigUp = (w: number, h: number) => {
      const box = stage.getBoundingClientRect(), q = (c: string) => stage.parentElement!.querySelector(c)!.getBoundingClientRect();
      if (w > NARROW) {
        const ask = q('.ask-box'), r = Math.min(26, Math.max(12, w * 0.0135)), thick = Math.max(4, r * 0.36), pole = w * 0.467;
        const top = Math.max(h * 0.28, ask.top - box.top - w * 0.165), neck = r * 1.2, last = pole - r * 3.6, first = last - r * 5.8;
        // One bent rod: up out of the left light's mount, along, and down off the bottom of the screen.
        const mid = top + thick / 2, side = pole - thick / 2, small = neck + thick / 2, big = r * 2;
        rod.current!.style.strokeWidth = `${thick}`;
        rod.current!.firstElementChild!.setAttribute('d', `M${first} ${mid + small + thick / 2}V${mid + small}A${small} ${small} 0 0 1 ${first + small} ${mid}H${side - big}A${big} ${big} 0 0 1 ${side} ${mid + big}V${h}`);
        hang(left, first, top + thick, r, w * 0.2, neck); left.neck = 0; // the rod itself is its neck
        hang(right, last, top + thick, r, w * 0.2, neck);
        // The main light stands on the rod between them, clear of it when it looks up.
        hang(main, (first + last) / 2, top, r, w * 0.2, r * 0.42, true);
        return;
      }
      // Two lights: one hangs from a rod that comes in from the left under the title, the main one stands on a pole.
      const r = w * 0.036, thick = r * 0.34, foot = q('.t-base').bottom - box.top, rest = q('.t-rest'), beside = rest.left - box.left - w * 0.03;
      // The rod runs beside "will handle the rest.", or under it where that line is long.
      const under = beside < w * 0.3, mid = under ? rest.bottom - box.top + w * 0.03 : foot + w * 0.05, links = q('.landing-links'), bend = w * 0.045;
      const x = Math.min(w * 0.47, under ? w : beside, links.left - box.left - r * 2.1); // clear of the links too
      const pole = w * 0.8, top = Math.max(geo.rest.y - w * 0.03, links.bottom - box.top + r * 3.6);
      rod.current!.style.strokeWidth = `${thick}`;
      rod.current!.firstElementChild!.setAttribute('d', `M0 ${mid}H${x - bend}A${bend} ${bend} 0 0 1 ${x} ${mid + bend}V${mid + bend + thick}`);
      post.current!.style.strokeWidth = `${thick}`; post.current!.firstElementChild!.setAttribute('d', `M${pole} ${top}V${h}`);
      hang(left, x, mid + bend + thick, r, w * 0.3, 0);
      hang(main, pole, top, r, w * 0.3, 0, true);
    };
    const build = () => {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      geo = measure(w, h); drop(); aimed = before = undefined; mates = []; matesOf = ''; offsets = geo.lanes.map((_, k) => offsets[k] ?? 0);
      stage.style.setProperty('--size', `${geo.size}px`);
      rigUp(w, h);
      const want = geo.lanes.flatMap((l, lane) => Array.from({ length: count(l) }, (_, i) => ({ lane, i })));
      while (slots.length > want.length) slots.pop()!.el.remove();
      want.forEach((at, k) => {
        let s = slots[k];
        if (!s) {
          const el = document.createElement('div');
          el.className = 'belt-item'; el.innerHTML = '<b class="halo"></b><b class="fringe is-warm"></b><b class="fringe is-cool"></b><span><i></i></span>'; belt.current!.append(el);
          s = slots[k] = { el, ...at, d: 0, x: 0, y: 0, lean: 1, lit: 0, set: {} };
          el.addEventListener('pointerdown', () => { before = aimed; });
          // A finger cannot hover, so the first tap aims the light and the second opens the tool.
          el.addEventListener('click', (e) => { if (s.tool && ((e as PointerEvent).pointerType !== 'touch' || before === s)) live.current.onOpen(s.tool); });
        }
        Object.assign(s, at); const lane = geo.lanes[s.lane]; s.d = (((s.i * geo.step + offsets[s.lane]) % (count(lane) * geo.step)) + count(lane) * geo.step) % (count(lane) * geo.step);
        if (!s.tool) deal(s); place(s);
      });
    };
    const angleTo = (b: MovingHead, p: { x: number; y: number }) => { const a = Math.atan2(p.y - b.y, p.x - b.x) / RAD - 180; return a <= -180 ? a + 360 : a; };
    const between = (a: number, b: number) => ((a - b) % 360 + 540) % 360 - 180;
    /** Is this slot in plain view, and not up beside the lights? */
    const inView = (s: Slot) => {
      const h = stage.clientHeight, m = geo.size * 0.6;
      return s.x > m && s.x < geo.edge - m && s.y > left.y + (geo.edge > stage.clientWidth * 0.9 ? geo.size * 1.2 : -left.r * 2.8) && s.y < (geo.edge > stage.clientWidth * 0.9 ? h * 0.8 : h) - m;
    };
    /** The part of the first belt that comes straight down, higher than the lights. Only looked at when nothing alike is below. */
    const above = (s: Slot) => stage.clientWidth > NARROW && !s.lane && !inView(s) && s.y > geo.size * 2.4 && s.y < left.y;
    const mateCount = () => (stage.clientWidth > NARROW ? 2 : 1);
    /** Would the hanging light's ray to this slot cut across the main ray? */
    const crosses = (s: Slot, to: Slot) => {
      const turn = (a: Point2, b: Point2, c: Point2) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
      return turn(left, s, main) !== turn(left, s, to) && turn(main, to, left) !== turn(main, to, s);
    };
    // Chance has a say among the alike; on phones it leads, and mostly picks from the other belt. Drawn once per tool in the main light, so looking again does not make the light jump.
    const luck = new Map<string, number>(); let luckOf = '', across = true;
    const draw = (id: string) => { if (!luck.has(id)) luck.set(id, Math.random()); return luck.get(id)!; };
    /** The most similar tools in view, one per companion light, preferably on other belts and well apart from the main ray. */
    const pair = (from: Slot) => {
      const tool = from.tool!, a0 = angleTo(main, from), picked: Slot[] = [];
      const most = mateCount();
      if (luckOf !== tool.id) { luckOf = tool.id; luck.clear(); across = Math.random() < 0.85; }
      while (picked.length < most) {
        let best: Slot | undefined, top = -Infinity;
        for (const where of [inView, above]) if (!best) for (const s of slots) {
          if (!s.tool || s.tool.id === tool.id || picked.some((p) => p.tool!.id === s.tool!.id) || !where(s)) continue;
          const like = alike(tool, s.tool); if (like < (most === 1 && s.lane !== from.lane ? 0.02 : 0.2)) continue; // on phones the other belt matters more than closeness
          const a = angleTo(main, s), side = Math.sign(between(a, a0)), crowd = Math.min(Math.abs(between(a, a0)), ...picked.map((p) => Math.abs(between(a, angleTo(main, p)))));
          const score = most === 1 ? draw(s.tool.id) * 0.6 + like + ((s.lane !== from.lane) === across ? 2 : 0) - (crowd < 9 ? 0.2 : 0) - (crosses(s, from) ? 4 : 0) : like + draw(s.tool.id) * 0.3 + (s.lane !== from.lane ? 0.12 : 0) + (picked.every((p) => p.lane !== s.lane) ? 0.06 : 0) + (picked.some((p) => Math.sign(between(angleTo(main, p), a0)) !== side) ? 0.1 : 0) - (crowd < 9 ? 0.2 : 0);
          if (score > top) { top = score; best = s; }
        }
        if (!best) break; picked.push(best);
      }
      // The higher target goes to the left light, so the rays do not cross.
      picked.sort((p, q) => angleTo(main, q) - angleTo(main, p));
      const ends = most > 1 && picked.length === 1 && angleTo(main, picked[0]) < a0 ? [right] : [left, right];
      mates = picked.map((slot, k) => ({ head: ends[k], slot, tool: slot.tool! })); matesOf = tool.id;
    };
    const near = (x: number, y: number) => slots.reduce<{ s?: Slot; d: number }>((a, s) => { const d = Math.hypot(s.x - x, s.y - y); return d < a.d ? { s, d } : a; }, { d: Infinity });

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame); if (!geo && live.current.away) return;
      if (now - seen > 0) { const gap = now - seen; seen = now; if (!pace.due(now, gap, on && !out && now - turned > 2000)) return; }
      const dt = Math.min(50, now - last) / 16.6; last = now;
      if (out !== live.current.away) {
        out = live.current.away; turned = now; on = false; pointer.x = pointer.y = -1e4;
        stage.classList.toggle('is-in', !out); stage.classList.toggle('is-out', out); stage.classList.remove('is-gone');
        if (!out) { shift = -1; build(); }
      }
      if (!geo) return;
      // Leaving, the belts brake, roll back a touch and rush off. Arriving, they rush in and slow to their pace.
      const p = still.matches ? 1 : Math.min(1, (now - turned) / (out ? 760 : 1100));
      shift = out ? p * p * (1.3 * p - 0.3) : -((1 - p) ** 3);
      if (out && (still.matches || now - turned > 800)) { stage.classList.add('is-gone'); return; }
      // Nothing is lit until the lights are on.
      if (!on && !out) on = Number(getComputedStyle(main.beam.firstElementChild!).opacity) > 0.05;
      const quiet = still.matches, { match } = live.current;
      if (pointer.until && now > pointer.until) { pointer.x = pointer.y = -1e4; pointer.until = 0; }
      const hover = near(pointer.x, pointer.y);

      // Belts ease to a stop under the pointer.
      const slow = Math.max(0, Math.min(1, (hover.d - geo.size * 0.9) / (geo.size * 1.7)));
      speed += ((quiet || out ? 0 : SPEED * slow) - speed) * Math.min(1, 0.1 * dt);
      geo.lanes.forEach((l, k) => { offsets[k] += speed * dt * l.dir; });
      slots.forEach(place);

      // Where should the main light look?
      const { rest, reach } = geo, wide = geo.size * (1 + GROW);
      const follow = !match && pointer.x > -1e3 && (hover.d < geo.size * 1.6 || (pointer.x < geo.edge && pointer.y > rest.y - reach));
      if (matchId !== (match?.id ?? '')) { matchId = match?.id ?? ''; drop(); }
      if (resting && Math.hypot(resting.x - rest.x, resting.y - rest.y) > geo.hold) drop();
      if (!resting && p === 1) { resting = near(rest.x, rest.y).s; if (match && resting && resting.tool?.id !== match.id) { give(resting, match); lent = resting; lentId = match.id; } }
      const onIcon = hover.d < geo.size * 0.95 ? hover.s : undefined;
      const look = follow ? onIcon ?? pointer : resting ?? rest;
      aim(main, look, wide, dt, quiet);

      // Once the main light settles on a tool, the other two lights find its companions, and find new ones when those leave.
      const best = follow ? onIcon : resting;
      if (best) aimed = best;
      if (aimed?.tool && aimed.tool.id !== wanted) { wanted = aimed.tool.id; since = now; }
      if (on && aimed?.tool && now - since > 140 && (matesOf !== aimed.tool.id || (now - looked > 600 && (mates.length < mateCount() || mates.some((m) => m.slot.tool !== m.tool || !(inView(m.slot) || above(m.slot)) || (mateCount() === 1 && crosses(m.slot, aimed!))))))) { looked = now; pair(aimed); }
      for (const b of [left, right]) {
        // With nothing alike in view a light switches off and idly sweeps, rather than point at something unrelated.
        const mate = mates.find((m) => m.head === b);
        b.ray.classList.toggle('is-off', !mate); b.body.classList.toggle('is-off', !mate);
        const t = now / 1400 + (b === left ? 0 : 2);
        aim(b, mate?.slot ?? { pan: Math.PI / 2 + 0.8 * Math.sin(t), tilt: 0.7 + 0.3 * Math.cos(t * 1.3) }, wide, dt, quiet);
      }

      if (aimed?.tool && aimed.tool.id !== shown) {
        shown = aimed.tool.id; const hue = hueOf(aimed.tool);
        if (hue !== beam) { beam = hue; for (const m of heads) { m.ray.style.setProperty('--beam', hue); m.body.style.setProperty('--beam', hue); } }
        live.current.onAim(aimed.tool);
      }
      for (const s of slots) {
        // Companions light up as their ray swings onto them.
        const mate = s === best ? undefined : mates.find((m) => m.slot === s), a = angleTo(mate?.head ?? main, s);
        const goal = !on ? 0 : s === best ? 1 : mate ? 0.85 * Math.max(0, 1 - Math.abs(between(a, mate.head.turn)) / 8) : 0;
        s.lit += (goal - s.lit) * (quiet ? 1 : Math.min(1, 0.16 * dt));
        // The gradient runs away from the light, so undo the icon's own lean to keep it true.
        const lean = TILT * s.lean * (1 - s.lit);
        // The extra light layers only exist (display) on the few icons that are lit.
        s.el.classList.toggle('is-lit', s.lit > 0.02);
        if (s.lit > 0.02) {
          const to = (a - lean) * RAD;
          // An icon the light has left keeps its colour while it fades. Coarse steps, so a steady icon is not painted again.
          if (s === best || (mate && matesOf === shown) || !s.set['--beam']) put(s, '--beam', beam);
          put(s, '--lit', s.lit > 0.99 ? '1' : s.lit.toFixed(2)); put(s, '--ray', `${Math.round((a - 90 - lean) / 3) * 3}deg`);
          put(s, '--dx', Math.cos(to).toFixed(1)); put(s, '--dy', Math.sin(to).toFixed(1));
        }
        s.el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${lean.toFixed(1)}deg) scale(${(1 + GROW * s.lit).toFixed(3)})`;
      }
    };

    const move = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.until = e.pointerType === 'touch' ? performance.now() + 5000 : 0; };
    const gone = () => { if (!pointer.until) pointer.x = pointer.y = -1e4; };
    const ro = new ResizeObserver(build); ro.observe(stage); for (const c of ['.landing-title', '.ask-box']) ro.observe(stage.parentElement!.querySelector(c)!); build();
    window.addEventListener('pointermove', move, { passive: true }); window.addEventListener('pointerdown', move, { passive: true }); document.documentElement.addEventListener('pointerleave', gone);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); slots.forEach((s) => s.el.remove());
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', move); document.documentElement.removeEventListener('pointerleave', gone);
    };
  }, []);

  const ray = (k: number) => <div key={`ray${k}`} data-k={k} className={k === 1 ? 'ray' : 'ray is-side'}><div className="lamp-beam"><i /></div></div>;
  return (
    <div ref={root} className="belt-stage" aria-hidden>
      <div ref={rig} className="rig">
        {[0, 2].map((k) => ray(k))}
        <svg ref={rod} className="rod"><path pathLength={1} /></svg>
        {[0, 2].map((k) => <svg key={k} data-k={k} className="head" />)}
        {/* The main light is nearest, so its ray falls across the other two. */}
        {ray(1)}
        <svg data-k={1} className="head" />
      </div>
      <div ref={belt} className="belt" />
      {/* The straight pole on phones stands in front of the belts. */}
      <svg ref={post} className="rod is-post"><path pathLength={1} /></svg>
    </div>
  );
};
