/** Things that are changed by dragging them. The style sheet gives the same list `touch-action: pan-x pan-y`. */
const GRAB = '.au-knob > div, .au-slide, .au-mini, .au-close, .au-eq canvas, .ch-now, .ch-key, .st-key, .cg-disc, .cg-jog, .cg-num, .cg-curve, .nr-bar, .hz-map, .wp-map, .tint-field', HOLD = 170, FAR = 7;
const mine = new WeakSet<Event>();
const room = (el: Element) => { const s = getComputedStyle(el), on = /auto|scroll/; return { x: on.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1, y: on.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1, stop: s.touchAction === 'none' }; };

/** Keeps a finger that swipes through a panel from moving what it lands on. A knob, wheel or curve hears of a touch only once it is meant: moved across the way the panel scrolls, held for a moment, or tapped. */
export function guard(root: HTMLElement) {
  let id = -1, bar: HTMLInputElement | null = null, was = '', el: Element | null = null, first: PointerEvent | null = null, free = { x: false, y: false }, timer = 0, state: 'no' | 'wait' | 'took' | 'past' = 'no';
  const again = () => { const f = first, to = el; clearTimeout(timer); state = 'took'; if (!f || !to?.isConnected) return; const e = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, pointerId: f.pointerId, pointerType: 'touch', isPrimary: f.isPrimary, clientX: f.clientX, clientY: f.clientY, screenX: f.screenX, screenY: f.screenY, button: 0, buttons: 1, pressure: f.pressure, width: f.width, height: f.height }); mine.add(e); to.dispatchEvent(e); };
  const down = (e: PointerEvent) => {
    if (mine.has(e) || e.pointerType !== 'touch') return; if (state !== 'no') { if (state === 'wait') { clearTimeout(timer); state = 'past'; } return; }
    // The browser moves its own sliders by itself, so what it does is taken back until the finger goes sideways.
    if (e.target instanceof HTMLInputElement && e.target.type === 'range') { bar = e.target; was = bar.value; id = e.pointerId; first = e; el = bar; free = { x: false, y: true }; state = 'wait'; return; }
    bar = null; const on = (e.target as Element).closest?.(GRAB); if (!on || on.closest('[data-guard=off]')) return;
    let way: ReturnType<typeof room> | null = null; for (let up = on.parentElement; up && up !== root; up = up.parentElement) { const r = room(up); if (r.x || r.y) { way = r; break; } if (r.stop) break; }
    id = e.pointerId; el = e.target as Element; first = e; if (!way) { state = 'took'; return; }
    // Where both ways scroll, sideways is for the value.
    free = { x: way.x && !way.y, y: way.y }; state = 'wait'; timer = window.setTimeout(again, HOLD); e.stopPropagation();
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id || state === 'no' || state === 'took') return;
    if (state === 'wait') { const x = Math.abs(e.clientX - first!.clientX), y = Math.abs(e.clientY - first!.clientY); if (Math.hypot(x, y) >= FAR) { if (free.y ? x > y * 1.2 : y > x * 1.2) { if (bar) state = 'took'; else again(); return; } clearTimeout(timer); state = 'past'; } }
    e.stopPropagation();
  };
  const end = (e: PointerEvent) => { if (e.pointerId !== id || state === 'no') return; if (!e.isTrusted) return; clearTimeout(timer); if (bar) { if (state !== 'took') setTimeout(() => { if (state === 'no') bar = null; }, 60); else bar = null; } else if (state === 'wait' && e.type === 'pointerup') again(); else if (state !== 'took') e.stopPropagation(); state = 'no'; id = -1; el = null; first = null; };
  /** A touch that was taken must not scroll as well. */
  const still = (e: TouchEvent) => { if (state === 'took' && !bar && e.cancelable) e.preventDefault(); };
  const back = (e: Event) => { if (!bar || e.target !== bar || state === 'took') return; e.stopPropagation(); if (bar.value !== was) bar.value = was; };
  root.addEventListener('input', back, true); root.addEventListener('change', back, true); root.addEventListener('pointerdown', down, true); root.addEventListener('pointermove', move, true); root.addEventListener('pointerup', end, true); root.addEventListener('pointercancel', end, true); root.addEventListener('touchmove', still, { passive: false, capture: true });
  return () => { clearTimeout(timer); root.removeEventListener('input', back, true); root.removeEventListener('change', back, true); root.removeEventListener('pointerdown', down, true); root.removeEventListener('pointermove', move, true); root.removeEventListener('pointerup', end, true); root.removeEventListener('pointercancel', end, true); root.removeEventListener('touchmove', still, { capture: true }); };
}
