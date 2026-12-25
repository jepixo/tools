/**
 * A flat drawing of a stage moving head, hung from a rod or stood on one by its neck: a yoke that pans and a half-capsule housing that
 * tilts between the yoke's arms. The pose is worked out in 3D and drawn as plain shapes. Pan and tilt are separate springs
 * of different weight, so the two joints never move quite together. All lengths are in barrel radii.
 */
const LENGTH = 300; // px, the ray's own length before it is stretched to its target
const ARM = 1.28, ARM_THICK = 0.26, ARM_BROAD = 0.5, HANG = 1.6, BAR = 0.3;
const BACK = 0.35, FRONT = 1.3, LENS = 0.78; // BACK is the centre of the dome

export interface MovingHead {
  ray: HTMLElement; beam: HTMLElement; body: SVGSVGElement;
  x: number; y: number; r: number;
  /** How far in front of the lights the icons hang. The yoke turns to face you for near ones and side-on for far ones. */
  depth: number; neck: number;
  quick: number;
  pan: number; tilt: number; panV: number; tiltV: number;
  /** Where the light points on the page, in degrees, 0 being left; and how far it reaches. */
  turn: number; far: number;
  /** The last drawn height and mouth of the ray. They only change with the layout. */
  sized: string;
}

const f = (n: number) => n.toFixed(2);

export function createHead(ray: HTMLElement, body: SVGSVGElement, quick: number): MovingHead {
  body.innerHTML = '<g><rect/><path class="m-barrel"/><ellipse class="m-lens"/><rect/><rect/><rect/></g>';
  return { ray, body, beam: ray.firstElementChild as HTMLElement, x: 0, y: 0, r: 0, depth: 1, neck: 0, quick, pan: Math.PI / 2, tilt: 0.25, panV: 0, tiltV: 0, turn: -90, far: 0, sized: '' };
}

/** Hangs (or stands) the light from a point by a neck of the given length. */
export function hang(m: MovingHead, x: number, top: number, r: number, depth: number, neck: number, standing = false) {
  m.depth = depth; m.x = x; m.neck = neck / r;
  const drop = HANG + BAR / 2 + m.neck;
  m.y = standing ? top - drop * r : top + drop * r; m.r = r;
  // Only the mount turns over; the housing points wherever it is aimed.
  for (const el of m.body.querySelectorAll('rect')) el.setAttribute('transform', standing ? 'scale(1 -1)' : '');
  m.body.style.transform = `translate(${f(x)}px, ${f(m.y)}px)`;
}

/** Moves the joints one frame towards a point on the page, or towards given joint angles, and redraws. */
export function aim(m: MovingHead, to: { x: number; y: number } | { pan: number; tilt: number }, wide: number, dt: number, still: boolean) {
  let pan: number, tilt: number, far = m.far;
  if ('pan' in to) ({ pan, tilt } = to);
  else {
    const dx = to.x - m.x, dy = to.y - m.y; far = Math.hypot(dx, dy);
    pan = Math.atan2(m.depth, dx); tilt = Math.acos(dy / Math.hypot(far, m.depth));
  }
  if (still) { m.pan = pan; m.tilt = tilt; m.far = far; } else {
    const steps = Math.ceil(dt), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      // The yoke carries everything, so it is slower and heavier; the barrel is quick and overshoots a little.
      m.panV += ((pan - m.pan) * 0.022 * m.quick - m.panV * 0.19 * Math.sqrt(m.quick)) * h; m.pan += m.panV * h;
      m.tiltV += ((tilt - m.tilt) * 0.036 * m.quick - m.tiltV * 0.2 * Math.sqrt(m.quick)) * h; m.tilt += m.tiltV * h;
    }
    m.far = m.far ? m.far + (far - m.far) * Math.min(1, 0.12 * m.quick * dt) : far;
  }
  draw(m, wide);
}

function draw(m: MovingHead, wide: number) {
  const { r, body } = m, [back, barrel, lens, near, neck, bar] = body.firstElementChild!.children;
  const sp = Math.sin(m.pan), cp = Math.cos(m.pan), st = Math.sin(m.tilt);
  const dx = st * cp, dy = Math.cos(m.tilt), dz = Math.abs(st * sp), flat = Math.hypot(dx, dy), angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const rect = (el: Element, x: number, y: number, w: number, h: number, q: number) => { el.setAttribute('x', f(x * r)); el.setAttribute('y', f(y * r)); el.setAttribute('width', f(w * r)); el.setAttribute('height', f(h * r)); el.setAttribute('rx', f(q * r)); };

  const top = -HANG - BAR / 2;
  rect(neck, -0.18, top - m.neck - 0.1, 0.36, m.neck + 0.2, 0);
  // The arms swap apparent width and spacing as the yoke turns.
  const spread = ARM * Math.abs(sp), w = ARM_THICK * Math.abs(sp) + ARM_BROAD * Math.abs(cp), side = cp < 0 ? 1 : -1, q = Math.min(0.3, w / 2);
  rect(back, -side * spread - w / 2, -HANG, w, HANG + 0.35, q); rect(near, side * spread - w / 2, -HANG - BAR / 2, w, HANG + BAR / 2 + 0.35, q);
  rect(bar, -spread - w / 2, top, 2 * spread + w, BAR, 0.15);

  const x0 = -BACK * flat * r, x1 = FRONT * flat * r;
  // A dome looks round from every side, so only the front rim narrows into an ellipse.
  barrel.setAttribute('d', `M${f(x0)} ${f(-r)}L${f(x1)} ${f(-r)}A${f(r * dz)} ${f(r)} 0 0 1 ${f(x1)} ${f(r)}L${f(x0)} ${f(r)}A${f(r)} ${f(r)} 0 0 1 ${f(x0)} ${f(-r)}Z`);
  lens.setAttribute('cx', f(x1)); lens.setAttribute('rx', f(r * dz * LENS)); lens.setAttribute('ry', f(r * LENS));
  for (const el of [barrel, lens]) el.setAttribute('transform', `rotate(${f(angle)})`);

  m.turn = angle <= 0 ? angle + 180 : angle - 180;
  m.ray.style.transform = `translate(${f(m.x)}px, ${f(m.y)}px) rotate(${f(m.turn)}deg)`;
  // The ray leaves the lens at its width and reaches the icon at the icon's, faded out by the time it touches its edge.
  // It is stretched rather than resized, so the graphics chip can move it without laying out or painting anything.
  m.beam.style.transform = `translate(${f(-x1)}px, -50%) scaleX(${(Math.max(1, m.far - x1 - wide / 2) / LENGTH).toFixed(4)})`;
  const sized = `${f(wide)} ${f(r * LENS)}`;
  if (sized !== m.sized) { m.sized = sized; m.beam.style.width = `${LENGTH}px`; m.beam.style.height = `${f(wide)}px`; m.beam.style.setProperty('--mouth', `${f(r * LENS)}px`); }
}
