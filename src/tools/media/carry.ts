/** Phones have no drag and drop of their own that a page can rely on. Holding a card for a moment picks it up; the finger then sends the same events a mouse would, so every place that takes a card works without knowing about it. */
export function carryIn(root: HTMLElement): () => void {
  let from: HTMLElement | null = null, data: DataTransfer | null = null, ghost: HTMLElement | null = null, over: Element | null = null, takes = false, live = false, timer = 0, at = { x: 0, y: 0 }, off = { x: 0, y: 0 };
  const send = (el: Element, type: string, to?: Element | null) => { const e = new DragEvent(type, { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y, dataTransfer: data, relatedTarget: to ?? null }); el.dispatchEvent(e); return e.defaultPrevented; };
  const lift = () => {
    if (!from?.isConnected) return; data = new DataTransfer(); if (send(from, 'dragstart') || !data.types.length) { data = null; return; } live = true; navigator.vibrate?.(12);
    const r = from.getBoundingClientRect(), k = Math.min(1, 96 / r.width); ghost = from.cloneNode(true) as HTMLElement; const real = from.querySelectorAll('canvas'); ghost.querySelectorAll('canvas').forEach((c, i) => { if (real[i]?.width) c.getContext('2d')?.drawImage(real[i], 0, 0); });
    off = { x: (r.width * k) / 2, y: r.height * k + 14 }; ghost.className += ' is-ghost-card'; Object.assign(ghost.style, { width: `${r.width}px`, height: `${r.height}px`, transformOrigin: '0 0', scale: `${k}` }); ghost.removeAttribute('id'); root.append(ghost); root.classList.add('is-carrying'); place();
  };
  const place = () => { if (ghost) ghost.style.translate = `${at.x - off.x}px ${at.y - off.y}px`; };
  const move = () => { place(); const el = document.elementFromPoint(at.x, at.y); if (el !== over) { if (over?.isConnected) send(over, 'dragleave', el); over = el; if (el) send(el, 'dragenter'); } takes = !!el && send(el, 'dragover'); };
  const end = (drop: boolean) => {
    clearTimeout(timer); if (live && data) { if (over?.isConnected) { if (drop && takes) send(over, 'drop'); else send(over, 'dragleave'); } if (from?.isConnected) send(from, 'dragend'); else root.dispatchEvent(new DragEvent('dragend', { bubbles: true })); }
    ghost?.remove(); root.classList.remove('is-carrying'); from = ghost = over = data = null; live = takes = false;
  };
  const down = (e: TouchEvent) => { if (from) end(false); if (e.touches.length > 1) return; from = (e.target as Element).closest<HTMLElement>('[draggable="true"]'); if (!from) return; at = { x: e.touches[0].clientX, y: e.touches[0].clientY }; timer = window.setTimeout(lift, 280); };
  const go = (e: TouchEvent) => { if (!from) return; const t = e.touches[0]; if (!live) { if (Math.hypot(t.clientX - at.x, t.clientY - at.y) > 9) end(false); return; } if (e.cancelable) e.preventDefault(); at = { x: t.clientX, y: t.clientY }; move(); };
  const up = (e: TouchEvent) => { if (live && over) e.preventDefault(); end(true); }, no = () => end(false);
  /** The browser's own dragging would take the finger away, and its menu means the finger never moved. */
  const own = (e: DragEvent) => { if (e.isTrusted && from) e.preventDefault(); }, menu = () => { if (from && !over) end(false); };
  root.addEventListener('touchstart', down, { passive: true }); root.addEventListener('touchmove', go, { passive: false }); root.addEventListener('touchend', up, { passive: false }); root.addEventListener('touchcancel', no); root.addEventListener('dragstart', own, true); root.addEventListener('contextmenu', menu, true);
  return () => { end(false); root.removeEventListener('touchstart', down); root.removeEventListener('touchmove', go); root.removeEventListener('touchend', up); root.removeEventListener('touchcancel', no); root.removeEventListener('dragstart', own, true); root.removeEventListener('contextmenu', menu, true); };
}
