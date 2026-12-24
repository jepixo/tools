import type { LampHandle } from './ToolLamp';

/**
 * Gives a tool's plain controls their weight. Sliders fill and lean as they are dragged, a button that starts work becomes
 * a running belt until it is done, and the lamp follows along. Works on whatever the tool draws, so tools need no changes.
 */
export function mechanics(root: HTMLElement, lamp: () => LampHandle | null): () => void {
  const timers = new Map<Element, number>(), last = new Map<Element, number>(); let pressed: HTMLButtonElement | null = null; const busy = new Set<HTMLButtonElement>();
  const share = (el: HTMLInputElement) => { const min = +(el.min || 0), max = +(el.max || 100); return max > min ? (Math.min(max, Math.max(min, +el.value)) - min) / (max - min) : 0; };
  const fill = (el: HTMLInputElement) => el.style.setProperty('--p', share(el).toFixed(4));
  const ranges = (n: ParentNode) => n.querySelectorAll<HTMLInputElement>('input[type=range]').forEach(fill);
  const settle = (b: HTMLButtonElement, done: boolean) => { busy.delete(b); delete b.dataset.busy; if (!busy.size) { lamp()?.busy(false); if (done) lamp()?.done(); } };

  const input = (e: Event) => {
    const el = e.target as HTMLInputElement; if (el.type !== 'range') return;
    const p = share(el), v = p - (last.get(el) ?? p); last.set(el, p); fill(el);
    el.style.setProperty('--lean', `${Math.max(-24, Math.min(24, -v * 420)).toFixed(1)}deg`);
    clearTimeout(timers.get(el)); timers.set(el, window.setTimeout(() => el.style.setProperty('--lean', '0deg'), 70));
  };
  const click = (e: Event) => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    pressed = b; setTimeout(() => { if (pressed === b) pressed = null; }, 400); lamp()?.nudge(0.05);
  };
  const change = (e: Event) => { if ((e.target as HTMLInputElement).type === 'checkbox') lamp()?.nudge(0.07); };
  const seen = new MutationObserver((all) => {
    for (const m of all) {
      const el = m.target as HTMLElement;
      if (m.type === 'childList') { m.addedNodes.forEach((n) => { if (n instanceof HTMLElement) { ranges(n); if (n instanceof HTMLInputElement && n.type === 'range') fill(n); } }); for (const b of busy) if (!b.isConnected) settle(b, false); }
      else if (el instanceof HTMLInputElement && el.type === 'range') fill(el);
      else if (el instanceof HTMLButtonElement && m.attributeName === 'disabled') {
        if (el.disabled && el === pressed && el.matches('.btn, .btn-ye')) { busy.add(el); el.dataset.busy = ''; lamp()?.busy(true); } else if (!el.disabled && busy.has(el)) settle(el, true);
      }
    }
  });
  ranges(root); seen.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['value', 'min', 'max', 'disabled'] });
  root.addEventListener('input', input, true); root.addEventListener('click', click, true); root.addEventListener('change', change, true);
  return () => { seen.disconnect(); timers.forEach((id) => clearTimeout(id)); root.removeEventListener('input', input, true); root.removeEventListener('click', click, true); root.removeEventListener('change', change, true); };
}
