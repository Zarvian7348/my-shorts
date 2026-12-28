// Tapered, muscled limb outlines. Used for the 'muscular' body; other bodies keep simple capsules.
export type Pt = {x: number; y: number};

/** Point at fraction t along a→b, pushed `off` px along the +normal. */
export const along = (a: Pt, b: Pt, t: number, off = 0): Pt => {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  return {x: a.x + ux * len * t - uy * off, y: a.y + uy * len * t + ux * off};
};

const f = (p: Pt) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;

/**
 * Closed outline of a limb segment from a to b. ra/rb are the half-widths at each end, `plus`/`minus` are the
 * muscle bulges on the +normal / -normal side (peaking at fraction `at`). `cuff` ends it flat, like a sleeve.
 */
export const limbPath = (a: Pt, b: Pt, ra: number, rb: number, plus = 0, minus = 0, at = 0.45, cuff = false) => {
  const mid = (ra + rb) / 2;
  const end = cuff ? `L ${f(along(a, b, 1, -rb))}` : `A ${rb} ${rb} 0 0 0 ${f(along(a, b, 1, -rb))}`;
  return `M ${f(along(a, b, 0, ra))} Q ${f(along(a, b, at, mid + 2 * plus))} ${f(along(a, b, 1, rb))} ${end} Q ${f(
    along(a, b, at, -(mid + 2 * minus)),
  )} ${f(along(a, b, 0, -ra))} A ${ra} ${ra} 0 0 0 ${f(along(a, b, 0, ra))} Z`;
};

/** How folded the elbow is (0 straight .. 1 fully bent) and which side the forearm folds toward (the biceps side). */
export const elbowBend = (s: Pt, e: Pt, h: Pt) => {
  const l1 = Math.hypot(e.x - s.x, e.y - s.y) || 1;
  const l2 = Math.hypot(h.x - e.x, h.y - e.y) || 1;
  const ux = (e.x - s.x) / l1;
  const uy = (e.y - s.y) / l1;
  const vx = (h.x - e.x) / l2;
  const vy = (h.y - e.y) / l2;
  const bend = Math.acos(Math.min(1, Math.max(-1, ux * vx + uy * vy))) / Math.PI;
  return {bend, side: ux * vy - uy * vx >= 0 ? 1 : -1};
};
