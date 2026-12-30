// Expression + pose libraries and the math that blends between them.
// Everything here is plain data / pure functions so the rig stays deterministic per frame.

export type ExpressionName =
  | 'neutral'
  | 'happy'
  | 'flirty'
  | 'smug'
  | 'panicked'
  | 'shocked'
  | 'tired'
  | 'sad'
  | 'angry'
  | 'grin';

/** Numeric face parameters: every expression is a point in this space, so any two blend smoothly. */
export type FaceParams = {
  browAngle: number; // deg, + = inner ends raised (worried), - = inner ends lowered (angry)
  browY: number; // px, - = raised
  eyeOpen: number; // 0 closed .. 1 normal .. 1.25 wide
  pupil: number; // pupil radius scale (shock = small)
  smile: number; // -1 frown .. 1 grin
  mouthW: number; // half-width of mouth in px
  mouthOpen: number; // resting open amount 0..1 (speech adds on top)
  sweat: number; // 0..1 sweat drops
  blush: number; // 0..1
  bags: number; // 0..1 eye bags
  lidTilt: number; // deg, + = sleepy/smug droop on outer side
};

export const EXPRESSIONS: Record<ExpressionName, FaceParams> = {
  neutral: {browAngle: 0, browY: 0, eyeOpen: 1, pupil: 1, smile: 0.15, mouthW: 30, mouthOpen: 0, sweat: 0, blush: 0, bags: 0, lidTilt: 0},
  happy: {browAngle: 6, browY: -8, eyeOpen: 0.9, pupil: 1.05, smile: 1, mouthW: 40, mouthOpen: 0.15, sweat: 0, blush: 0.35, bags: 0, lidTilt: 0},
  flirty: {browAngle: -4, browY: -4, eyeOpen: 0.72, pupil: 1.1, smile: 0.8, mouthW: 30, mouthOpen: 0, sweat: 0, blush: 0.8, bags: 0, lidTilt: 6},
  smug: {browAngle: -10, browY: 2, eyeOpen: 0.62, pupil: 1, smile: 0.6, mouthW: 34, mouthOpen: 0, sweat: 0, blush: 0, bags: 0, lidTilt: 10},
  panicked: {browAngle: 22, browY: -14, eyeOpen: 1.18, pupil: 0.7, smile: -0.7, mouthW: 34, mouthOpen: 0.35, sweat: 1, blush: 0, bags: 0.2, lidTilt: 0},
  shocked: {browAngle: 12, browY: -26, eyeOpen: 1.3, pupil: 0.55, smile: -0.2, mouthW: 20, mouthOpen: 0.85, sweat: 0.4, blush: 0, bags: 0, lidTilt: 0},
  tired: {browAngle: 8, browY: 6, eyeOpen: 0.45, pupil: 0.95, smile: -0.25, mouthW: 26, mouthOpen: 0.05, sweat: 0, blush: 0, bags: 1, lidTilt: 4},
  sad: {browAngle: 20, browY: -2, eyeOpen: 0.8, pupil: 1.15, smile: -0.8, mouthW: 26, mouthOpen: 0, sweat: 0, blush: 0, bags: 0.3, lidTilt: -4},
  grin: {browAngle: 4, browY: -10, eyeOpen: 0.85, pupil: 1.05, smile: 1, mouthW: 50, mouthOpen: 0.42, sweat: 0, blush: 0.2, bags: 0, lidTilt: 0},
  angry: {browAngle: -24, browY: 8, eyeOpen: 0.85, pupil: 0.85, smile: -0.6, mouthW: 32, mouthOpen: 0.2, sweat: 0, blush: 0.25, bags: 0, lidTilt: -6},
};

export type HandShape = 'open' | 'fist' | 'point' | 'phone' | 'thumbsUp' | 'dumbbell' | 'wrench' | 'spray' | 'shaker' | 'burger' | 'cash' | 'pizza' | 'steering' | 'steerSide' | 'pedal' | 'tablet' | 'tabletFlip' | 'tabletCracked' | 'hammer' | 'cutters' | 'rocket' | 'earpiece';

export type PoseName =
  | 'idle'
  | 'talk'
  | 'explain'
  | 'wave'
  | 'point'
  | 'shrug'
  | 'facepalm'
  | 'panicHead'
  | 'phone'
  | 'thinking'
  | 'armsUp'
  | 'clutchChest'
  | 'thumbsUp'
  | 'hips'
  | 'tantrum'
  | 'touchJaw'
  | 'lift'
  | 'flex'
  | 'wrenchWork'
  | 'spray'
  | 'drink'
  | 'holdBurger'
  | 'holdCash'
  | 'holdPizza'
  | 'holdWheel'
  | 'holdPedal'
  | 'drive'
  | 'present'
  | 'salute'
  | 'holdTablet'
  | 'holdBroken'
  | 'showOff'
  | 'cutWire'
  | 'zapped'
  | 'fistPump'
  | 'holdRocket'
  | 'holdEarpiece';

/** bend: which way the elbow goes. 1 = out to the side (default), -1 = tucked in at the waist. It blends, so poses can swap sides.
 *  upright: 1 = keep the hand level (for held objects) instead of following the forearm. */
type ArmTarget = {x: number; y: number; hand: HandShape; front?: boolean; handRot?: number; bend?: number; upright?: number};
/** L arm = screen-left side of a character facing the camera (x < 0); R = screen-right side (x > 0).
 *  When a character faces left the whole rig is mirrored, so R is always the arm on the side they face. */
export type Pose = {
  L: ArmTarget;
  R: ArmTarget;
  shoulderLift: number; // px, shrug raises shoulders
  headTilt: number; // deg
  lean: number; // deg body lean, + = toward facing side
  /** Oscillation applied while the pose is held: which arm, amplitude in px, speed in Hz. */
  wiggle?: {arm: 'L' | 'R' | 'both'; ax: number; ay: number; hz: number; whenTalking?: boolean};
};

export const POSES: Record<PoseName, Pose> = {
  idle: {L: {x: -150, y: -300, hand: 'open'}, R: {x: 150, y: -300, hand: 'open'}, shoulderLift: 0, headTilt: 0, lean: 0},
  hips: {L: {x: -150, y: -360, hand: 'fist', handRot: 40}, R: {x: 150, y: -360, hand: 'fist', handRot: -40}, shoulderLift: 0, headTilt: -3, lean: -2},
  talk: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 205, y: -490, hand: 'open', bend: -1},
    shoulderLift: 0, headTilt: 2, lean: 1,
    wiggle: {arm: 'R', ax: 14, ay: 18, hz: 1.6, whenTalking: true},
  },
  explain: {
    L: {x: -222, y: -470, hand: 'open', bend: -1},
    R: {x: 222, y: -470, hand: 'open', bend: -1},
    shoulderLift: 0, headTilt: 0, lean: 0,
    wiggle: {arm: 'both', ax: 12, ay: 16, hz: 1.8, whenTalking: true},
  },
  wave: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 250, y: -830, hand: 'open', handRot: 180},
    shoulderLift: 0, headTilt: 4, lean: -2,
    wiggle: {arm: 'R', ax: 40, ay: 6, hz: 2.6},
  },
  point: {L: {x: -150, y: -300, hand: 'open'}, R: {x: 360, y: -610, hand: 'point'}, shoulderLift: 0, headTilt: 3, lean: 4},
  shrug: {
    L: {x: -250, y: -515, hand: 'open', bend: -1},
    R: {x: 250, y: -515, hand: 'open', bend: -1},
    shoulderLift: 18, headTilt: 8, lean: 0,
  },
  facepalm: {L: {x: -150, y: -300, hand: 'open'}, R: {x: 15, y: -745, hand: 'open', front: true, handRot: -170}, shoulderLift: 6, headTilt: -8, lean: -3},
  panicHead: {
    L: {x: -120, y: -820, hand: 'open', front: true, handRot: 160},
    R: {x: 120, y: -820, hand: 'open', front: true, handRot: -160},
    shoulderLift: 14, headTilt: 0, lean: 0,
    wiggle: {arm: 'both', ax: 6, ay: 6, hz: 5},
  },
  phone: {L: {x: -150, y: -300, hand: 'open'}, R: {x: 205, y: -655, hand: 'phone', front: true}, shoulderLift: 0, headTilt: 6, lean: 1},
  thinking: {L: {x: 30, y: -430, hand: 'fist', front: true}, R: {x: 30, y: -655, hand: 'fist', front: true, handRot: -160}, shoulderLift: 0, headTilt: 6, lean: 0},
  armsUp: {
    L: {x: -210, y: -900, hand: 'open', handRot: 180},
    R: {x: 210, y: -900, hand: 'open', handRot: 180},
    shoulderLift: 20, headTilt: 0, lean: 0,
    wiggle: {arm: 'both', ax: 10, ay: 10, hz: 4},
  },
  clutchChest: {L: {x: -40, y: -470, hand: 'open', front: true}, R: {x: 30, y: -530, hand: 'open', front: true, handRot: -100}, shoulderLift: 10, headTilt: -6, lean: -5},
  tantrum: {
    L: {x: -230, y: -760, hand: 'fist'},
    R: {x: 230, y: -760, hand: 'fist'},
    shoulderLift: 16, headTilt: 0, lean: 0,
    wiggle: {arm: 'both', ax: 70, ay: 90, hz: 5.5},
  },
  lift: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 170, y: -470, hand: 'dumbbell'},
    shoulderLift: 4, headTilt: -4, lean: -2,
    wiggle: {arm: 'R', ax: 10, ay: 120, hz: 0.9},
  },
  drink: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 75, y: -650, hand: 'shaker', front: true},
    shoulderLift: 0, headTilt: -10, lean: -2,
    wiggle: {arm: 'R', ax: 4, ay: 8, hz: 2.2},
  },
  holdBurger: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 205, y: -520, hand: 'burger', bend: -1, upright: 1},
    shoulderLift: 0, headTilt: 3, lean: 0,
    wiggle: {arm: 'R', ax: 4, ay: 8, hz: 1.4},
  },
  holdCash: {
    L: {x: -150, y: -360, hand: 'fist'},
    R: {x: 232, y: -618, hand: 'cash', upright: 1},
    shoulderLift: 2, headTilt: 4, lean: 1,
    wiggle: {arm: 'R', ax: 10, ay: 7, hz: 1.5},
  },
  holdPizza: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 214, y: -606, hand: 'pizza', upright: 1},
    shoulderLift: 0, headTilt: 2, lean: 0,
    wiggle: {arm: 'R', ax: 3, ay: 5, hz: 0.7},
  },
  // both hands on a steering wheel that is no longer attached to anything
  holdWheel: {
    L: {x: -84, y: -462, hand: 'fist', front: true},
    R: {x: 84, y: -462, hand: 'steering', front: true, upright: 1},
    shoulderLift: 4, headTilt: 0, lean: 0,
    wiggle: {arm: 'both', ax: 0, ay: 5, hz: 3},
  },
  holdPedal: {
    L: {x: -205, y: -655, hand: 'phone', front: true},
    R: {x: 222, y: -612, hand: 'pedal', upright: 1},
    shoulderLift: 0, headTilt: -5, lean: 0,
    wiggle: {arm: 'R', ax: 5, ay: 9, hz: 1.6},
  },
  // seated, seen from the side
  drive: {
    L: {x: 150, y: -640, hand: 'fist', front: true},
    R: {x: 196, y: -664, hand: 'steerSide', front: true, upright: 1},
    shoulderLift: 2, headTilt: 2, lean: 0,
    wiggle: {arm: 'both', ax: 5, ay: 5, hz: 4},
  },
  present: {
    L: {x: -150, y: -360, hand: 'fist'},
    R: {x: 292, y: -520, hand: 'open', bend: -1},
    shoulderLift: 2, headTilt: 4, lean: 2,
    wiggle: {arm: 'R', ax: 10, ay: 12, hz: 1.4, whenTalking: true},
  },
  salute: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 128, y: -800, hand: 'open', front: true},
    shoulderLift: 6, headTilt: -2, lean: 0,
  },
  // tablet in one hand, hammer in the other: what could go wrong
  holdTablet: {
    L: {x: -238, y: -668, hand: 'hammer'},
    R: {x: 240, y: -500, hand: 'tablet', front: true, bend: -1, upright: 1},
    shoulderLift: 0, headTilt: 3, lean: 1,
    wiggle: {arm: 'both', ax: 4, ay: 6, hz: 1.2},
  },
  holdBroken: {
    L: {x: -238, y: -668, hand: 'hammer'},
    R: {x: 240, y: -500, hand: 'tabletCracked', front: true, bend: -1, upright: 1},
    shoulderLift: 0, headTilt: -3, lean: 0,
    wiggle: {arm: 'both', ax: 3, ay: 5, hz: 1},
  },
  // presenting his life's work (the tablet is upside down)
  showOff: {
    L: {x: -232, y: -842, hand: 'open', handRot: 180},
    R: {x: 240, y: -500, hand: 'tabletFlip', front: true, bend: -1, upright: 1},
    shoulderLift: 6, headTilt: 3, lean: -2,
    wiggle: {arm: 'L', ax: 10, ay: 8, hz: 1.6},
  },
  cutWire: {
    L: {x: -150, y: -360, hand: 'fist', handRot: 40},
    R: {x: 306, y: -610, hand: 'cutters'},
    shoulderLift: 2, headTilt: 4, lean: 3,
    wiggle: {arm: 'R', ax: 3, ay: 3, hz: 1.3},
  },
  zapped: {
    L: {x: -262, y: -742, hand: 'open'},
    R: {x: 306, y: -610, hand: 'cutters'},
    shoulderLift: 26, headTilt: -5, lean: 3, // same lean as cutWire, so the cutters stay on the wire
    wiggle: {arm: 'both', ax: 9, ay: 13, hz: 11},
  },
  fistPump: {
    L: {x: -150, y: -360, hand: 'fist', handRot: 40},
    R: {x: 196, y: -846, hand: 'fist'},
    shoulderLift: 8, headTilt: 2, lean: 0,
    wiggle: {arm: 'R', ax: 4, ay: 26, hz: 2.4},
  },
  holdRocket: {
    L: {x: -150, y: -360, hand: 'fist', handRot: 40},
    R: {x: 236, y: -500, hand: 'rocket', front: true, bend: -1, upright: 1},
    shoulderLift: 0, headTilt: -4, lean: -1,
    wiggle: {arm: 'R', ax: 2, ay: 6, hz: 0.9},
  },
  holdEarpiece: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 220, y: -622, hand: 'earpiece', upright: 1},
    shoulderLift: 0, headTilt: 5, lean: 2,
    wiggle: {arm: 'R', ax: 4, ay: 5, hz: 1.1},
  },
  spray: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 330, y: -720, hand: 'spray'},
    shoulderLift: 2, headTilt: 3, lean: 6,
    wiggle: {arm: 'R', ax: 10, ay: 6, hz: 3},
  },
  wrenchWork: {
    L: {x: -150, y: -300, hand: 'open'},
    R: {x: 300, y: -660, hand: 'wrench'},
    shoulderLift: 2, headTilt: 4, lean: 5,
    wiggle: {arm: 'R', ax: 36, ay: 14, hz: 4},
  },
  flex: {
    L: {x: -200, y: -760, hand: 'fist'},
    R: {x: 200, y: -760, hand: 'fist'},
    shoulderLift: 10, headTilt: 3, lean: 0,
  },
  touchJaw: {L: {x: -150, y: -300, hand: 'open'}, R: {x: 70, y: -640, hand: 'open', front: true}, shoulderLift: 0, headTilt: 8, lean: 1},
  thumbsUp: {L: {x: -150, y: -300, hand: 'open'}, R: {x: 218, y: -612, hand: 'thumbsUp', upright: 1}, shoulderLift: 0, headTilt: 5, lean: 3},
};

// ---------- math ----------
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutBack = (t: number, s = 1.7) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export const blendFace = (a: FaceParams, b: FaceParams, t: number): FaceParams => {
  const out = {} as FaceParams;
  (Object.keys(a) as (keyof FaceParams)[]).forEach((k) => (out[k] = lerp(a[k], b[k], t)));
  return out;
};

/** Hand rotation is blended along the shortest arc so hands never spin the long way round. */
export const lerpAngle = (a: number, b: number, t: number) => {
  let d = ((b - a + 540) % 360) - 180;
  return a + d * t;
};

const blendArm = (a: ArmTarget, b: ArmTarget, t: number): ArmTarget => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  // lift the hand along an arc while travelling, so moves read as gestures instead of slides
  hand: t < 0.5 ? a.hand : b.hand,
  front: t < 0.5 ? a.front : b.front,
  handRot: lerpAngle(a.handRot ?? 0, b.handRot ?? 0, t),
  bend: lerp(a.bend ?? 1, b.bend ?? 1, t),
  upright: lerp(a.upright ?? 0, b.upright ?? 0, t),
});

export const blendPose = (a: Pose, b: Pose, t: number): Pose => {
  const arc = Math.sin(Math.PI * t) * 40; // mid-move lift
  const L = blendArm(a.L, b.L, t);
  const R = blendArm(a.R, b.R, t);
  L.y -= arc;
  R.y -= arc;
  return {
    L,
    R,
    shoulderLift: lerp(a.shoulderLift, b.shoulderLift, t),
    headTilt: lerp(a.headTilt, b.headTilt, t),
    lean: lerp(a.lean, b.lean, t),
    wiggle: t < 0.5 ? a.wiggle : b.wiggle,
  };
};

/** Two-bone IK. Returns the elbow position for a shoulder→hand chain. `bend` 1 = elbow outward, -1 = tucked in;
 *  values between swing the elbow through the middle, which reads as foreshortening while a pose changes. */
export const solveIK = (
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  upper: number,
  lower: number,
  outward: -1 | 1,
  bend = 1,
) => {
  let dx = tx - sx;
  let dy = ty - sy;
  let d = Math.hypot(dx, dy);
  const maxD = upper + lower - 0.5;
  const minD = Math.abs(upper - lower) + 0.5;
  if (d > maxD) {
    dx *= maxD / d;
    dy *= maxD / d;
    d = maxD;
  }
  if (d < minD) {
    const k = minD / Math.max(d, 0.001);
    dx *= k;
    dy *= k;
    d = minD;
  }
  const base = Math.atan2(dy, dx);
  const a = Math.acos(Math.min(1, Math.max(-1, (upper * upper + d * d - lower * lower) / (2 * upper * d))));
  // two solutions; pick the one whose elbow sits further toward `outward` (and slightly down)
  const e1 = {x: sx + upper * Math.cos(base + a), y: sy + upper * Math.sin(base + a)};
  const e2 = {x: sx + upper * Math.cos(base - a), y: sy + upper * Math.sin(base - a)};
  const score = (e: {x: number; y: number}) => e.x * outward + e.y * 0.25;
  const [out, tucked] = score(e1) > score(e2) ? [e1, e2] : [e2, e1];
  const k = (bend + 1) / 2;
  const elbow = {x: lerp(tucked.x, out.x, k), y: lerp(tucked.y, out.y, k)};
  return {elbow, hand: {x: sx + dx, y: sy + dy}};
};

/** Deterministic hash → [0,1) */
export const hash01 = (n: number, seed = 0) => {
  const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Blink amount 0..1 at frame f: one 6-frame blink every 2–4.5 s, offset per character seed; occasional double blink. */
export const blinkAt = (f: number, fps: number, seed: number) => {
  let t = 0;
  let i = 0;
  while (t < f + 10) {
    const gap = Math.round(fps * (2 + 2.5 * hash01(i, seed)));
    const start = t + gap;
    const d = f - start;
    if (d >= 0 && d < 6) return [0.5, 1, 1, 0.7, 0.35, 0.1][d];
    if (hash01(i, seed + 9) > 0.8) {
      const d2 = f - (start + 8);
      if (d2 >= 0 && d2 < 6) return [0.5, 1, 1, 0.7, 0.35, 0.1][d2];
    }
    t = start;
    i++;
  }
  return 0;
};
