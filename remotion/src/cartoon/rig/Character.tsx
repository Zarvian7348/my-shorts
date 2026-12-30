import React from 'react';
import {BODY, CharacterDesign, OUTLINE} from './designs';
import {FaceParams, HandShape, Pose, clamp01, hash01, lerpAngle, solveIK} from './library';
import {along, elbowBend, limbPath} from './limbs';

/** Everything the rig needs for one frame. <Actor> computes this from the episode timeline. */
export type RigState = {
  face: FaceParams;
  pose: Pose;
  talk: number; // 0..1 extra mouth opening from speech
  viseme: number; // 0 narrow "O" .. 1 wide "E"
  blink: number; // 0 open .. 1 closed
  look: {x: number; y: number}; // pupil direction -1..1
  turn: number; // -1..1, slides face features toward facing side (3/4 view)
  t: number; // seconds, for idle loops
  hop: number; // px the whole body is off the ground (jumps; negative = up)
  bob: number; // px offset of the upper body only (talking)
  squash: number; // 1 = none
  breath: number; // -1..1
  sway: number; // deg
  nod: number; // deg extra head pitch from talking
  hairLag: number; // deg follow-through for hair
  armWiggle: {L: {x: number; y: number}; R: {x: number; y: number}};
};

const UPPER = 150;
const LOWER = 138;

// ---------- small drawing helpers ----------
const Capsule: React.FC<{d: string; w: number; color: string; outline?: number}> = ({d, w, color, outline = 9}) => (
  <>
    <path d={d} stroke={OUTLINE} strokeWidth={w + outline} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d={d} stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </>
);

const Hand: React.FC<{shape: HandShape; skin: string; shade: string; side: 1 | -1; t: number; facing: 1 | -1}> = ({shape, skin, shade, side, t, facing}) => {
  const finger = (x1: number, y1: number, x2: number, y2: number, w = 13, k?: string) => (
    <g key={k}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={OUTLINE} strokeWidth={w + 8} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={skin} strokeWidth={w} strokeLinecap="round" />
    </g>
  );
  const palm = <ellipse cx={0} cy={24} rx={25} ry={23} fill={skin} stroke={OUTLINE} strokeWidth={5} />;
  if (shape === 'open')
    return (
      <g>
        {[-15, -5, 5, 15].map((x, i) => finger(x * 1.05, 30, x * 1.35, 62 - Math.abs(x) * 0.6, 12, `f${i}`))}
        {finger(side * 19, 16, side * 36, 34, 13, 'th')}
        {palm}
        <path d="M -12 30 Q 0 36 12 30" stroke={shade} strokeWidth={3} fill="none" />
      </g>
    );
  if (shape === 'point')
    return (
      <g>
        {finger(0, 30, 0, 86, 13, 'idx')}
        {palm}
        {finger(side * 16, 22, side * 4, 38, 12, 'th')}
      </g>
    );
  if (shape === 'thumbsUp')
    return (
      <g>
        {/* drawn upright (the pose keeps the hand level), so the thumb always points up */}
        {finger(0, 12, side * -4, -40, 17, 'th')}
        {palm}
        <path d={`M ${side * -20} 14 h ${side * 24} M ${side * -22} 24 h ${side * 26} M ${side * -20} 34 h ${side * 24}`} stroke={shade} strokeWidth={4} strokeLinecap="round" />
      </g>
    );
  if (shape === 'phone')
    return (
      <g>
        <rect x={-34} y={6} width={68} height={118} rx={12} fill="#15151c" stroke={OUTLINE} strokeWidth={5} />
        <rect x={-27} y={14} width={54} height={100} rx={7} fill="#6fb7ff" opacity={0.9} />
        <rect x={-27} y={14} width={54} height={30} rx={7} fill="#ffffff" opacity={0.35} />
        {palm}
        {finger(side * -30, 40, side * -30, 70, 12, 'w1')}
        {finger(side * 30, 30, side * 30, 52, 12, 'w2')}
      </g>
    );
  if (shape === 'burger') {
    // a burger mid-crush: it pulses flatter as he "gently" holds it
    const q = 0.9 - 0.12 * Math.abs(Math.sin(t * 5));
    return (
      <g>
        <g transform={`translate(0 20) scale(${2 - q} ${q}) translate(0 -20)`}>
          <path d="M -66 14 Q -70 38 -50 40 L 50 40 Q 70 38 66 14 Z" fill="#e0a052" stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
          <path d="M -80 0 Q -84 18 -66 18 L 66 18 Q 84 18 80 0 Q 76 -10 60 -8 L -60 -8 Q -76 -10 -80 0 Z" fill="#6b3a22" stroke={OUTLINE} strokeWidth={5} />
          <path d="M -74 -8 L 74 -8 L 52 8 L 36 -6 L 14 14 L -8 -6 L -34 10 L -50 -6 Z" fill="#ffc93c" />
          <path d="M -84 -12 q 14 14 28 0 q 14 14 28 0 q 14 14 28 0 q 14 14 28 0 q 14 14 28 0 q 14 14 28 0 L 78 -24 L -78 -24 Z" fill="#79c24a" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
          <path d="M -72 -22 Q -74 -62 0 -64 Q 74 -62 72 -22 Z" fill="#eab063" stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
          {[[-34, -44], [-8, -52], [22, -46], [44, -36], [4, -36]].map(([x, y]) => <ellipse key={`${x}`} cx={x} cy={y} rx={5} ry={3} fill="#fff3d6" />)}
        </g>
        {/* ketchup squirting out of both sides */}
        <path d="M 76 -4 q 26 -14 40 4 q 10 14 -4 20 q 2 22 -10 20 q -10 -4 -6 -22 q -16 0 -20 -22 Z" fill="#d6282f" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
        <path d="M -78 -2 q -22 -10 -32 6 q -6 12 8 16 q 14 2 24 -22 Z" fill="#d6282f" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
        {[-30, -10, 10, 30].map((x, i) => finger(x, 44, x * 0.94, 6 + Math.abs(x) * 0.12, 15, `g${i}`))}
        <ellipse cx={0} cy={46} rx={40} ry={17} fill={skin} stroke={OUTLINE} strokeWidth={5} />
      </g>
    );
  }
  if (shape === 'cash')
    return (
      <g>
        {[-44, -22, 0, 22, 44].map((r) => (
          <g key={r} transform={`translate(0 26) rotate(${r})`}>
            <rect x={-25} y={-132} width={50} height={112} rx={5} fill="#8fd694" stroke={OUTLINE} strokeWidth={4.5} />
            <rect x={-18} y={-125} width={36} height={98} rx={3} fill="none" stroke="#3f9a57" strokeWidth={3} />
            <circle cx={0} cy={-78} r={13} fill="#c9f0cb" stroke="#3f9a57" strokeWidth={3} />
            <text x={0} y={-71} textAnchor="middle" fontFamily="Anton" fontSize={19} fill="#2f7d4a">$</text>
          </g>
        ))}
        {palm}
        <path d="M -14 22 Q -8 16 -2 22 M 2 22 Q 8 16 14 22" stroke={shade} strokeWidth={3} fill="none" />
        {finger(side * 18, 14, side * 4, 26, 13, 'th')}
      </g>
    );
  if (shape === 'pizza')
    return (
      <g>
        <g transform="translate(-6 8) rotate(-14)">
          {/* slice, drooping toward his mouth, cheese and all */}
          <path d="M 44 -54 Q 58 -4 40 40 L -88 6 Q -108 0 -100 -16 Z" fill="#ffd05a" stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
          <path d="M 42 -58 Q 70 -8 42 44 Q 62 52 72 34 Q 92 -8 70 -52 Q 58 -70 42 -58 Z" fill="#d98f45" stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
          {[[10, -20, 13], [8, 16, 12], [-34, -6, 11], [-66, -4, 7]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#d6382f" stroke="#9c1f1f" strokeWidth={3} />)}
          <path d="M -84 4 q -3 24 2 34 q 8 2 9 -10 q 1 -10 -1 -19 M -40 16 q 0 18 4 24 q 8 0 8 -18" fill="#ffd05a" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
        </g>
        <ellipse cx={26} cy={26} rx={24} ry={22} fill={skin} stroke={OUTLINE} strokeWidth={5} />
        {finger(10, 10, 34, 2, 13, 'p1')}
        {finger(8, 26, 38, 18, 13, 'p2')}
      </g>
    );
  if (shape === 'steering' || shape === 'steerSide') {
    const side3d = shape === 'steerSide';
    const cx = side3d ? 0 : -84;
    return (
      <g>
        <g transform={side3d ? 'rotate(16)' : ''}>
          <ellipse cx={cx} cy={side3d ? 4 : 22} rx={side3d ? 22 : 92} ry={side3d ? 74 : 92} fill="none" stroke={OUTLINE} strokeWidth={31} />
          <ellipse cx={cx} cy={side3d ? 4 : 22} rx={side3d ? 22 : 92} ry={side3d ? 74 : 92} fill="none" stroke="#7a4bff" strokeWidth={20} />
          {!side3d && (
            <>
              <path d="M -164 22 H -4 M -84 22 V 104" stroke={OUTLINE} strokeWidth={26} />
              <path d="M -164 22 H -4 M -84 22 V 104" stroke="#f3cf57" strokeWidth={15} />
              <circle cx={-84} cy={22} r={29} fill="#d6282f" stroke={OUTLINE} strokeWidth={5} />
              <text x={-84} y={33} textAnchor="middle" fontFamily="Anton" fontSize={29} fill="#fff">M</text>
              {/* torn wires where the car used to be */}
              <path d="M -100 50 q -22 60 8 92 M -74 52 q 24 50 0 104 M -88 52 q -4 60 -34 84" stroke="#2b2f3a" strokeWidth={7} fill="none" strokeLinecap="round" />
              <path d="M -92 142 l -10 12 M -74 156 l 8 12 M -122 136 l -14 6" stroke="#e8a24a" strokeWidth={6} strokeLinecap="round" />
              <circle cx={-168} cy={24} r={24} fill={skin} stroke={OUTLINE} strokeWidth={5} />
              <path d="M -178 14 h 20 M -180 24 h 22 M -178 34 h 20" stroke={shade} strokeWidth={4} strokeLinecap="round" />
            </>
          )}
        </g>
        <circle cx={0} cy={side3d ? 10 : 24} r={24} fill={skin} stroke={OUTLINE} strokeWidth={5} />
        <path d={side3d ? 'M -10 0 h 20 M -12 10 h 22 M -10 20 h 20' : 'M -10 14 h 20 M -12 24 h 22 M -10 34 h 20'} stroke={shade} strokeWidth={4} strokeLinecap="round" />
      </g>
    );
  }
  if (shape === 'pedal')
    return (
      <g>
        <path d="M 4 40 L -6 -66" stroke={OUTLINE} strokeWidth={27} strokeLinecap="round" />
        <path d="M 4 40 L -6 -66" stroke="#aab1bb" strokeWidth={16} strokeLinecap="round" />
        <g transform="rotate(-7 -6 -112)">
          <rect x={-72} y={-150} width={132} height={78} rx={12} fill="#2b2f3a" stroke={OUTLINE} strokeWidth={6} />
          <rect x={-62} y={-140} width={112} height={58} rx={7} fill="none" stroke="#59606f" strokeWidth={4} />
          <text x={-6} y={-95} textAnchor="middle" fontFamily="Anton" fontSize={42} letterSpacing={2} fill="#ff5468">BRAKE</text>
        </g>
        {palm}
        <path d="M -14 22 Q -8 16 -2 22 M 2 22 Q 8 16 14 22" stroke={shade} strokeWidth={3} fill="none" />
        {finger(side * 18, 14, side * 4, 26, 13, 'th')}
      </g>
    );
  if (shape === 'tablet' || shape === 'tabletFlip' || shape === 'tabletCracked')
    return (
      <g>
        <g transform={`translate(-34 -66) rotate(${shape === 'tabletFlip' ? 186 : 6})`} strokeLinejoin="round">
          <rect x={-104} y={-138} width={208} height={276} rx={22} fill="#17181f" stroke={OUTLINE} strokeWidth={6} />
          <rect x={-90} y={-120} width={180} height={232} rx={6} fill="#ffffff" />
          {/* Handy Hank, pocket edition */}
          <rect x={-90} y={-104} width={180} height={106} fill="#dba860" />
          <path d="M -46 2 Q -44 -34 0 -36 Q 44 -34 46 2 Z" fill="#e2483d" />
          <circle cx={0} cy={-62} r={26} fill="#f3bd98" />
          <path d="M -27 -66 Q -28 -96 0 -94 Q 28 -96 27 -66 Q 14 -80 0 -80 Q -14 -80 -27 -66 Z M -27 -62 Q -26 -22 0 -20 Q 26 -22 27 -62 Q 12 -48 0 -50 Q -12 -48 -27 -62 Z" fill="#cf6a2e" />
          <circle cx={-9} cy={-66} r={3.5} fill="#1d1b24" />
          <circle cx={9} cy={-66} r={3.5} fill="#1d1b24" />
          <rect x={-90} y={2} width={180} height={7} fill="#c9ccd4" />
          <rect x={-90} y={2} width={84} height={7} fill="#f03030" />
          <rect x={-78} y={22} width={140} height={13} rx={6} fill="#3a3d47" />
          <rect x={-78} y={43} width={92} height={11} rx={5} fill="#a9adb8" />
          <rect x={-78} y={66} width={66} height={28} rx={14} fill="#2f7cf6" />
          <rect x={-2} y={66} width={50} height={28} rx={14} fill="#e3e6ec" />
          <circle cx={0} cy={125} r={6} fill="#5a5e6b" />
          {shape === 'tabletCracked' && (
            <g fill="none" strokeLinecap="round">
              <circle cx={-46} cy={80} r={17} fill="#17181f" stroke={OUTLINE} strokeWidth={4} />
              <path d="M -46 80 L -92 20 M -46 80 L -20 -20 L -60 -110 M -46 80 L 44 10 L 88 -64 M -46 80 L 60 78 L 92 110 M -46 80 L -30 112 M -46 80 L -92 104 M -20 -20 L 44 10 M -92 20 L -20 -20 M 44 10 L 60 78" stroke="#1d1b24" strokeWidth={5} />
              <path d="M -46 80 L -92 20 M -46 80 L -20 -20 L -60 -110 M -46 80 L 44 10 L 88 -64 M -46 80 L 60 78 L 92 110" stroke="#ffffff" strokeWidth={1.8} />
            </g>
          )}
        </g>
        <ellipse cx={8} cy={30} rx={25} ry={23} fill={skin} stroke={OUTLINE} strokeWidth={5} />
        {finger(0, 18, -20, -2, 14, 'th')}
        {finger(12, 14, 14, -6, 13, 'f2')}
      </g>
    );
  if (shape === 'hammer')
    return (
      <g strokeLinejoin="round">
        <path d="M 0 -6 L 0 158" stroke={OUTLINE} strokeWidth={28} strokeLinecap="round" />
        <path d="M 0 -6 L 0 158" stroke="#d1914f" strokeWidth={17} strokeLinecap="round" />
        <path d="M -4 40 L -4 130" stroke="#f0bd80" strokeWidth={5} strokeLinecap="round" />
        <path d="M 26 134 Q 72 128 88 164 Q 60 152 26 172 Z" fill="#8d96a3" stroke={OUTLINE} strokeWidth={6} />
        <path d="M -28 130 L 32 130 L 32 176 L -28 176 L -44 182 L -72 182 L -72 124 L -44 124 Z" fill="#b9c1cc" stroke={OUTLINE} strokeWidth={6} />
        <path d="M -62 134 h 18 M -22 140 h 44" stroke="#eef2f7" strokeWidth={6} strokeLinecap="round" />
        {palm}
        <path d="M -16 14 h 30 M -18 24 h 32 M -16 34 h 30" stroke={shade} strokeWidth={4} strokeLinecap="round" />
        {finger(side * 18, 14, side * 2, 24, 13, 'th')}
      </g>
    );
  if (shape === 'cutters')
    return (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M -10 -14 Q -30 42 -7 92 M 10 -14 Q 30 42 7 92" stroke={OUTLINE} strokeWidth={24} fill="none" />
        <path d="M -10 -14 Q -30 42 -7 92 M 10 -14 Q 30 42 7 92" stroke="#e2483d" strokeWidth={14} fill="none" />
        <path d="M -8 92 Q -36 118 -14 160 L -3 158 L -1 116 Z M 8 92 Q 36 118 14 160 L 3 158 L 1 116 Z" fill="#c3cad4" stroke={OUTLINE} strokeWidth={5} />
        <circle cx={0} cy={98} r={13} fill="#8d96a3" stroke={OUTLINE} strokeWidth={5} />
        {palm}
        <path d="M -16 14 h 30 M -18 24 h 32 M -16 34 h 30" stroke={shade} strokeWidth={4} />
        {finger(side * 20, 12, side * 6, 24, 13, 'th')}
      </g>
    );
  if (shape === 'rocket')
    return (
      <g strokeLinejoin="round">
        <g transform="translate(-4 -92) rotate(5)">
          <path d="M -44 92 L -92 176 L -40 152 Z M 44 92 L 92 176 L 40 152 Z" fill="#d6282f" stroke={OUTLINE} strokeWidth={6} />
          <path d="M -26 150 L -36 184 L 36 184 L 26 150 Z" fill="#5a606c" stroke={OUTLINE} strokeWidth={6} />
          <rect x={-47} y={-128} width={94} height={284} rx={12} fill="#f4f1ea" stroke={OUTLINE} strokeWidth={6} />
          <path d="M -47 -124 Q -40 -216 0 -244 Q 40 -216 47 -124 Z" fill="#d6282f" stroke={OUTLINE} strokeWidth={6} />
          <path d="M -28 -140 Q -24 -192 -8 -212" stroke="#ff8a84" strokeWidth={8} fill="none" strokeLinecap="round" />
          <g transform={`scale(${facing} 1)`}>
            <text transform="translate(21 -4) rotate(-90)" textAnchor="middle" fontFamily="Anton" fontSize={58} letterSpacing={5} fill="#d6282f">YEET</text>
          </g>
          {[-112, 104].map((y) => <rect key={y} x={-53} y={y} width={106} height={22} rx={5} fill="#2b2f3a" stroke={OUTLINE} strokeWidth={4} />)}
        </g>
        {/* gripped like a surfboard */}
        {[2, 17, 32, 47].map((y) => finger(-26, y, 34, y - 2, 15, `r${y}`))}
        <path d="M -30 4 v 42" stroke={shade} strokeWidth={4} strokeLinecap="round" />
      </g>
    );
  if (shape === 'earpiece') {
    const on = Math.sin(t * 9) > -0.2;
    return (
      <g strokeLinejoin="round" strokeLinecap="round">
        {/* one wireless earbud, extremely subtle */}
        <g transform="translate(-2 -14) rotate(-8)">
          <rect x={2} y={-62} width={34} height={104} rx={16} fill="#ffffff" stroke={OUTLINE} strokeWidth={6} />
          <path d="M -30 -98 Q -62 -104 -68 -72 Q -66 -44 -30 -48 Z" fill="#c9d0db" stroke={OUTLINE} strokeWidth={6} />
          <ellipse cx={-57} cy={-73} rx={6} ry={13} fill="#8d96a6" />
          <path d="M -34 -74 Q -34 -112 4 -112 Q 40 -110 39 -72 Q 38 -46 34 -40 L 6 -40 Q -34 -38 -34 -74 Z" fill="#ffffff" stroke={OUTLINE} strokeWidth={6} />
          <path d="M 8 -44 H 30" stroke="#ffffff" strokeWidth={12} />
          <path d="M 10 -96 Q 24 -92 26 -78" stroke="#2b2f3a" strokeWidth={9} fill="none" />
          <path d="M -20 -78 Q -18 -96 -4 -98" stroke="#dfe5ee" strokeWidth={8} fill="none" />
          <path d="M 29 -30 V 14" stroke="#d3dae5" strokeWidth={6} fill="none" />
          <circle cx={16} cy={-22} r={6} fill={on ? '#ff3b4e' : '#8f3a45'} />
        </g>
        {on && (
          <g stroke="#ff3b4e" strokeWidth={8} fill="none">
            <path d="M -86 -116 q -20 20 -14 46 M -110 -132 q -32 32 -22 76" />
          </g>
        )}
        {finger(-22, 28, -8, 6, 14, 'e1')}
        {finger(24, 26, 26, 4, 14, 'e2')}
        {palm}
        <path d="M -12 30 Q 0 36 12 30" stroke={shade} strokeWidth={3} fill="none" />
      </g>
    );
  }
  if (shape === 'shaker')
    return (
      <g>
        <rect x={-30} y={4} width={60} height={130} rx={14} fill="#f4f1ea" stroke={OUTLINE} strokeWidth={4} />
        <rect x={-30} y={60} width={60} height={74} rx={10} fill="#c9a27a" opacity={0.85} />
        <rect x={-24} y={-14} width={48} height={22} rx={6} fill="#2b2d36" stroke={OUTLINE} strokeWidth={4} />
        <text x={0} y={52} textAnchor="middle" fontFamily="Anton" fontSize={20} fill="#e2483d">WHEY</text>
        {palm}
      </g>
    );
  if (shape === 'spray')
    return (
      <g>
        <rect x={-28} y={18} width={56} height={110} rx={12} fill="#2b2d36" stroke={OUTLINE} strokeWidth={4} />
        <rect x={-22} y={50} width={44} height={50} rx={6} fill="#ffd400" />
        <rect x={-14} y={-6} width={28} height={26} rx={4} fill="#e2483d" stroke={OUTLINE} strokeWidth={4} />
        <rect x={-30} y={-2} width={18} height={10} rx={3} fill="#e2483d" stroke={OUTLINE} strokeWidth={3} />
        {palm}
      </g>
    );
  if (shape === 'wrench')
    return (
      <g>
        <rect x={-9} y={20} width={18} height={110} rx={6} fill="#a9b0b8" stroke={OUTLINE} strokeWidth={4} />
        <path d="M -26 128 a 26 26 0 1 0 52 0 l -10 0 l 0 14 l -32 0 l 0 -14 Z" fill="#a9b0b8" stroke={OUTLINE} strokeWidth={4} />
        {palm}
        <path d="M -14 22 Q -8 16 -2 22 M 2 22 Q 8 16 14 22" stroke={shade} strokeWidth={3} fill="none" />
      </g>
    );
  if (shape === 'dumbbell')
    return (
      <g>
        <rect x={-62} y={14} width={124} height={16} rx={6} fill="#8a8f96" stroke={OUTLINE} strokeWidth={4} />
        <rect x={-74} y={-8} width={26} height={60} rx={6} fill="#2b2d36" stroke={OUTLINE} strokeWidth={4} />
        <rect x={48} y={-8} width={26} height={60} rx={6} fill="#2b2d36" stroke={OUTLINE} strokeWidth={4} />
        {palm}
        <path d="M -14 22 Q -8 16 -2 22 M 2 22 Q 8 16 14 22" stroke={shade} strokeWidth={3} fill="none" />
      </g>
    );
  // fist
  return (
    <g>
      {palm}
      <path d="M -14 22 Q -8 16 -2 22 M 2 22 Q 8 16 14 22" stroke={shade} strokeWidth={3} fill="none" />
      {finger(side * 16, 16, side * 6, 30, 12, 'th')}
    </g>
  );
};

// ---------- electrocution: the character's own skeleton, posed like the rig ----------
const INK = '#12152c';
const BONE = '#f4fbff';
/** The same person as a dark silhouette. Metal (and safety equipment) still shows up on an x-ray. */
const silhouette = (d: CharacterDesign): CharacterDesign => ({
  ...d,
  skin: INK,
  skinShade: INK,
  hair: {...d.hair, color: INK, shade: INK},
  top: {...d.top, color: INK, shade: INK, accent: INK},
  bottom: {...d.bottom, color: INK, shade: INK},
  shoes: INK,
  extras: {hardHat: d.extras?.hardHat, chain: d.extras?.chain, watch: d.extras?.watch, toolBelt: d.extras?.toolBelt},
});
type XY = {x: number; y: number};
const Bone: React.FC<{a: XY; b: XY; w?: number}> = ({a, b, w = 15}) => {
  const p = along(a, b, 0.1);
  const q = along(a, b, 0.9);
  return (
    <g fill={BONE}>
      <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={BONE} strokeWidth={w} />
      {[along(a, b, 0.07, -w * 0.5), along(a, b, 0.07, w * 0.5), along(a, b, 0.93, -w * 0.5), along(a, b, 0.93, w * 0.5)].map((k, i) => <circle key={i} cx={k.x} cy={k.y} r={w * 0.66} />)}
    </g>
  );
};
const HandBones: React.FC = () => (
  <g stroke={BONE} strokeWidth={6} strokeLinecap="round">
    {[-15, -5, 5, 15].map((x) => <path key={x} d={`M ${x * 0.7} 12 L ${x} 34 M ${x * 1.1} 42 L ${x * 1.35} ${62 - Math.abs(x) * 0.6}`} fill="none" />)}
  </g>
);
const LegBones: React.FC<{gap: number}> = ({gap}) => (
  <g>
    {[-1, 1].map((sd) => (
      <g key={sd}>
        <Bone a={{x: sd * gap, y: -286}} b={{x: sd * (gap + 2), y: -168}} w={18} />
        <Bone a={{x: sd * (gap + 2), y: -162}} b={{x: sd * (gap + 4), y: -44}} />
        <path d={`M ${sd * (gap - 6)} -26 Q ${sd * (gap + 20)} -44 ${sd * (gap + 58)} -20`} stroke={BONE} strokeWidth={11} fill="none" strokeLinecap="round" />
      </g>
    ))}
  </g>
);
const TorsoBones: React.FC<{sw: number; shY: number}> = ({sw, shY}) => (
  <g fill="none" stroke={BONE} strokeLinecap="round">
    {Array.from({length: 10}).map((_, i) => <rect key={i} x={-9} y={-606 + i * 29} width={18} height={20} rx={6} fill={BONE} stroke="none" />)}
    <path d={`M -8 -586 Q ${-sw * 0.5} -604 ${-sw + 16} ${shY} M 8 -586 Q ${sw * 0.5} -604 ${sw - 16} ${shY}`} strokeWidth={11} />
    {[0, 1, 2, 3].map((i) => {
      const w = 84 - i * 9;
      const y = -556 + i * 33;
      return <path key={i} d={`M -9 ${y} C ${-w * 0.8} ${y - 14} ${-w * 1.05} ${y + 8} ${-w * 0.86} ${y + 26} M 9 ${y} C ${w * 0.8} ${y - 14} ${w * 1.05} ${y + 8} ${w * 0.86} ${y + 26}`} strokeWidth={10} />;
    })}
    <path d="M -12 -322 Q -66 -366 -82 -324 Q -78 -286 -34 -284 Q -8 -292 0 -304 Q 8 -292 34 -284 Q 78 -286 82 -324 Q 66 -366 12 -322 Z" fill={BONE} stroke="none" />
  </g>
);
const Skull: React.FC<{x: number; y: number; fx: number}> = ({x, y, fx}) => (
  <g transform={`translate(${x + fx * 0.6} ${y})`} fill={BONE}>
    <path d="M -92 -14 C -94 -122 94 -122 92 -14 Q 92 26 66 42 L 62 80 Q 58 132 0 134 Q -58 132 -62 80 L -66 42 Q -92 26 -92 -14 Z" />
    <g fill={INK}>
      <ellipse cx={-40} cy={-10} rx={27} ry={31} />
      <ellipse cx={40} cy={-10} rx={27} ry={31} />
      <path d="M 0 22 L -13 48 Q 0 54 13 48 Z" />
      <path d="M -48 70 Q 0 58 48 70 Q 50 106 0 112 Q -50 106 -48 70 Z" />
    </g>
    <path d="M -44 74 Q 0 63 44 74 L 42 86 Q 0 77 -42 86 Z M -40 97 Q 0 90 40 97 Q 30 106 0 108 Q -30 106 -40 97 Z" />
    {[-28, -14, 0, 14, 28].map((d) => <path key={d} d={`M ${d} 64 V 108`} stroke={INK} strokeWidth={3} />)}
  </g>
);

// ---------- the rig ----------
export const Character: React.FC<{design: CharacterDesign; state: RigState; uid: string; facing?: 1 | -1}> = ({design, state: S, uid, facing = 1}) => {
  // about three slow flashes a second: enough to read, and well clear of strobing
  const xr = !!design.extras?.xray && Math.floor(S.t * 30 + 0.01) % 10 < 6;
  const D = xr ? silhouette(design) : design;
  const B = BODY[D.body];
  const P = S.pose;
  const F = S.face;
  const lift = P.shoulderLift;
  const top = -600 - lift * 0.4;
  const breathY = S.breath * 3;
  const shY = -582 - lift + breathY;
  const shoulders = {L: {x: -(B.sw - 10), y: shY}, R: {x: B.sw - 10, y: shY}};
  const longSleeve = D.top.style === 'hoodie' || D.top.style === 'blazer' || D.top.style === 'labcoat';
  const g = (n: string) => `${uid}-${n}`;
  const fx = S.turn * 20;

  // ----- arms (IK) -----
  const arm = (side: 'L' | 'R') => {
    const s = shoulders[side];
    const tgt = P[side];
    const w = S.armWiggle[side];
    // hands aimed at the face follow the head up on bodies that show a neck
    const ty = tgt.y - B.headLift * clamp01((-600 - tgt.y) / 100);
    const {elbow, hand} = solveIK(s.x, s.y, tgt.x + w.x, ty + w.y + breathY, UPPER, LOWER, side === 'L' ? -1 : 1, tgt.bend ?? 1);
    const ang = (Math.atan2(hand.y - elbow.y, hand.x - elbow.x) * 180) / Math.PI - 90;
    const rot = lerpAngle(ang, 0, tgt.upright ?? 0);
    const upper = `M ${s.x} ${s.y} L ${elbow.x} ${elbow.y}`;
    const fore = `M ${elbow.x} ${elbow.y} L ${hand.x} ${hand.y}`;
    const sleeveEnd = {x: s.x + (elbow.x - s.x) * 0.62, y: s.y + (elbow.y - s.y) * 0.62};

    // muscular arms: tapered limbs whose biceps swell as the elbow folds
    const {bend: fold, side: bi} = elbowBend(s, elbow, hand);
    const biceps = 7 + 17 * fold;
    const plus = bi > 0 ? biceps : 6;
    const minus = bi > 0 ? 6 : biceps;
    const pad = longSleeve ? 5 : 0;
    const segs = [
      limbPath(s, elbow, 36 + pad, 25 + pad, plus, minus, 0.5),
      limbPath(elbow, hand, 26 + pad, 17 + pad, 6, 6, 0.28),
    ];
    const pt = (q: {x: number; y: number}) => `${q.x} ${q.y}`;
    const muscleArm = () => {
      const color = longSleeve ? D.top.color : D.skin;
      const shade = longSleeve ? D.top.shade : D.skinShade;
      const cuffAt = along(s, elbow, 0.47);
      return (
        <>
          {segs.map((d, i) => <path key={`o${i}`} d={d} fill={OUTLINE} stroke={OUTLINE} strokeWidth={10} strokeLinejoin="round" />)}
          {segs.map((d, i) => <path key={`f${i}`} d={d} fill={color} />)}
          <g stroke={shade} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.85}>
            <path d={`M ${pt(along(s, elbow, 0.5, bi * 1))} Q ${pt(along(s, elbow, 0.68, bi * -7))} ${pt(along(s, elbow, 0.86, bi * 5))}`} />
            <path d={`M ${pt(along(elbow, hand, 0.14, -bi * 9))} Q ${pt(along(elbow, hand, 0.34, -bi * 12))} ${pt(along(elbow, hand, 0.54, -bi * 6))}`} />
            {D.top.style === 'tank' && (
              <path d={`M ${pt(along(s, elbow, 0.2, -24))} Q ${pt(along(s, elbow, 0.42, 0))} ${pt(along(s, elbow, 0.2, 24))}`} />
            )}
          </g>
          {!longSleeve && D.top.style !== 'tank' && (
            <>
              <path d={limbPath(s, cuffAt, 42, 40 + biceps * 0.35, plus * 0.3, minus * 0.3, 0.6, true)} fill={D.top.color} stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />
              <path
                d={`M ${pt(along(s, elbow, 0.41, -(35 + biceps * 0.35)))} L ${pt(along(s, elbow, 0.41, 35 + biceps * 0.35))}`}
                stroke={D.top.shade}
                strokeWidth={5}
                strokeLinecap="round"
              />
            </>
          )}
        </>
      );
    };
    return (
      <g key={side}>
        {D.body === 'muscular' ? (
          muscleArm()
        ) : longSleeve ? (
          <>
            <Capsule d={`${upper} L ${hand.x} ${hand.y}`} w={50} color={D.top.color} />
            <path d={fore} stroke={D.top.shade} strokeWidth={10} strokeLinecap="round" opacity={0.35} />
          </>
        ) : (
          <>
            <Capsule d={`${upper} L ${hand.x} ${hand.y}`} w={40} color={D.skin} />
            {D.top.style !== 'tank' && <Capsule d={`M ${s.x} ${s.y} L ${sleeveEnd.x} ${sleeveEnd.y}`} w={56} color={D.top.color} />}
            {D.top.style === 'stripes' && (
              <path d={`M ${s.x} ${s.y} L ${sleeveEnd.x} ${sleeveEnd.y}`} stroke={D.top.accent} strokeWidth={56} strokeDasharray="10 14" opacity={0.85} />
            )}
          </>
        )}
        {longSleeve && (
          <circle
            cx={elbow.x + (hand.x - elbow.x) * 0.86}
            cy={elbow.y + (hand.y - elbow.y) * 0.86}
            r={24}
            fill={D.top.accent ?? D.top.shade}
            stroke={OUTLINE}
            strokeWidth={5}
          />
        )}
        {D.extras?.watch && side === 'L' && (
          <g>
            <path d={`M ${pt(along(elbow, hand, 0.8, -21))} L ${pt(along(elbow, hand, 0.8, 21))}`} stroke={OUTLINE} strokeWidth={23} />
            <path d={`M ${pt(along(elbow, hand, 0.8, -20))} L ${pt(along(elbow, hand, 0.8, 20))}`} stroke={D.extras.watch} strokeWidth={14} />
            <circle cx={along(elbow, hand, 0.8).x} cy={along(elbow, hand, 0.8).y} r={13} fill="#fdfbf2" stroke={OUTLINE} strokeWidth={4.5} />
          </g>
        )}
        <g transform={`translate(${hand.x} ${hand.y}) rotate(${rot})`}>
          <Hand shape={tgt.hand} skin={D.skin} shade={D.skinShade} side={side === 'L' ? 1 : -1} t={S.t} facing={facing} />
          {xr && tgt.hand === 'open' && <HandBones />}
        </g>
        {xr && (
          <>
            <Bone a={s} b={elbow} w={18} />
            <Bone a={elbow} b={hand} />
          </>
        )}
      </g>
    );
  };
  const backArms = (['L', 'R'] as const).filter((s) => !P[s].front).map(arm);
  const frontArms = (['L', 'R'] as const).filter((s) => P[s].front).map(arm);

  // ----- torso -----
  const sw = B.sw;
  const ww = B.ww;
  const hw = B.hw;
  const buff = D.body === 'muscular';
  const torso = buff
    ? `M ${-sw} ${top + 46} Q ${-sw + 4} ${top + 8} ${-sw + 48} ${top + 3} Q -74 ${top - 2} -48 ${top - 14} L 48 ${top - 14} Q 74 ${top - 2} ${sw - 48} ${top + 3}
    Q ${sw - 4} ${top + 8} ${sw} ${top + 46} C ${sw - 2} -505 ${ww + 8} -430 ${ww} -372 Q ${ww - 2} -330 ${hw} -292 L ${-hw} -292 Q ${-ww + 2} -330 ${-ww} -372
    C ${-ww - 8} -430 ${-sw + 2} -505 ${-sw} ${top + 46} Z`
    : `M ${-sw} ${top + 34} Q ${-sw} ${top} ${-sw + 44} ${top} L ${sw - 44} ${top} Q ${sw} ${top} ${sw} ${top + 34}
    C ${sw + (ww - sw) * 1.4} -480 ${ww + 4} -370 ${hw} -292 L ${-hw} -292 C ${-ww - 4} -370 ${-sw - (ww - sw) * 1.4} -480 ${-sw} ${top + 34} Z`;

  // ----- head geometry -----
  const hx = 0;
  const hy = -752 - B.headLift;
  const headTilt = P.headTilt + S.nod;
  const eyeY = hy - 8;
  const eyeDX = 46;
  const open = Math.max(0, F.eyeOpen * (1 - S.blink));
  const mouthY = hy + 76;

  // ----- mouth -----
  const mOpen = Math.min(1, F.mouthOpen + S.talk * 0.95);
  const mW = F.mouthW * (0.78 + 0.5 * S.viseme * (S.talk > 0.05 ? 1 : 0.4)) * (1 - mOpen * 0.12);
  const corner = -F.smile * 9;
  const lipColor = D.extras?.lipstick ?? OUTLINE;
  const topC = corner - mOpen * 10 + F.smile * 12;
  const botC = corner + 8 + mOpen * 66 + Math.max(0, F.smile) * 16;
  const mouthPath = `M ${-mW} ${corner} Q 0 ${topC} ${mW} ${corner} Q 0 ${botC} ${-mW} ${corner} Z`;

  const glow = D.extras?.teethGlow ? clamp01((mOpen - 0.12) / 0.25) * clamp01((F.smile - 0.35) / 0.4) : 0;
  const whiteTeeth = !D.teeth || D.teeth.toLowerCase() === '#ffffff';

  const Eye: React.FC<{side: -1 | 1}> = ({side}) => {
    const ex = hx + fx + side * eyeDX;
    const ry = 30 * Math.max(1, Math.min(1.3, F.eyeOpen));
    const rx = 24 * (F.eyeOpen > 1 ? 1 + (F.eyeOpen - 1) * 0.5 : 1);
    const lidOpen = Math.min(1, open); // 1 = fully open
    const lidBottom = eyeY - ry + (1 - lidOpen) * ry * 2.05;
    const cid = g(`eye${side}`);
    const pX = ex + S.look.x * 9 + fx * 0.2;
    const pY = eyeY + S.look.y * 7 + 3;
    return (
      <g>
        <clipPath id={cid}>
          <ellipse cx={ex} cy={eyeY} rx={rx} ry={ry} />
        </clipPath>
        <ellipse cx={ex} cy={eyeY} rx={rx} ry={ry} fill="#fff" />
        <g clipPath={`url(#${cid})`}>
          <circle cx={pX} cy={pY} r={15 * F.pupil} fill={D.eye} />
          <circle cx={pX} cy={pY} r={8 * F.pupil} fill="#111" />
          <circle cx={pX - 5} cy={pY - 6} r={4.5} fill="#fff" />
          <g transform={`rotate(${side * F.lidTilt} ${ex} ${eyeY})`}>
            <rect x={ex - rx - 6} y={eyeY - ry - 40} width={rx * 2 + 12} height={lidBottom - (eyeY - ry - 40)} fill={D.skin} />
            <line x1={ex - rx - 6} y1={lidBottom} x2={ex + rx + 6} y2={lidBottom} stroke={OUTLINE} strokeWidth={6} />
          </g>
        </g>
        <ellipse cx={ex} cy={eyeY} rx={rx} ry={ry} fill="none" stroke={OUTLINE} strokeWidth={5} />
        {D.extras?.lashes && (
          <path
            d={`M ${ex + side * rx * 0.75} ${eyeY - ry * 0.7} l ${side * 14} -10 M ${ex + side * rx * 0.95} ${eyeY - ry * 0.35} l ${side * 15} -4`}
            stroke={OUTLINE}
            strokeWidth={5}
            strokeLinecap="round"
          />
        )}
        {Math.max(F.bags, D.extras?.eyeBags ? 0.95 : 0) > 0.02 && (
          <path
            d={`M ${ex - rx * 0.8} ${eyeY + ry + 6} Q ${ex} ${eyeY + ry + 18} ${ex + rx * 0.8} ${eyeY + ry + 6}`}
            stroke="#8b5e83"
            strokeWidth={5}
            fill="none"
            opacity={Math.max(F.bags, D.extras?.eyeBags ? 0.95 : 0) * 0.8}
            strokeLinecap="round"
          />
        )}
      </g>
    );
  };

  const Brow: React.FC<{side: -1 | 1}> = ({side}) => {
    const bx = hx + fx + side * eyeDX;
    const by = eyeY - 48 + F.browY;
    return (
      <g transform={`rotate(${side * F.browAngle} ${bx} ${by})`}>
        <line x1={bx - 24} y1={by} x2={bx + 24} y2={by} stroke={D.hair.shade} strokeWidth={13} strokeLinecap="round" />
      </g>
    );
  };

  // ----- hair -----
  const hairBack = () => {
    const c = D.hair.color;
    if (D.hair.style === 'long')
      return (
        <path
          d={`M ${hx - 130} ${hy - 40} Q ${hx - 160} ${hy + 140} ${hx - 150} ${hy + 230} Q ${hx} ${hy + 270} ${hx + 150} ${hy + 230} Q ${hx + 160} ${hy + 140} ${hx + 130} ${hy - 40} Z`}
          fill={c}
          stroke={OUTLINE}
          strokeWidth={5}
        />
      );
    if (D.hair.style === 'bob')
      return (
        <path
          d={`M ${hx - 132} ${hy - 30} Q ${hx - 150} ${hy + 90} ${hx - 120} ${hy + 110} L ${hx + 120} ${hy + 110} Q ${hx + 150} ${hy + 90} ${hx + 132} ${hy - 30} Z`}
          fill={c}
          stroke={OUTLINE}
          strokeWidth={5}
        />
      );
    return null;
  };
  const hairFront = () => {
    const {color: c, shade} = D.hair;
    const rx = B.headRx;
    if (D.hair.style === 'messy') {
      const spikes = [
        [-rx - 6, hy - 10],
        [-rx + 10, hy - 85],
        [-rx + 20, hy - 120],
        [-60, hy - 108],
        [-50, hy - 150],
        [-5, hy - 118],
        [15, hy - 162],
        [45, hy - 116],
        [85, hy - 148],
        [92, hy - 98],
        [rx + 18, hy - 110],
        [rx - 2, hy - 60],
        [rx + 6, hy - 6],
      ];
      const d =
        `M ${spikes[0][0]} ${spikes[0][1]} ` +
        spikes
          .slice(1)
          .map(([x, y], i) => (i % 2 === 0 ? `Q ${x} ${y} ` : `${x} ${y} `))
          .join('') +
        `Q ${hx + 40} ${hy - 70} ${hx - 20} ${hy - 78} Q ${hx - 90} ${hy - 70} ${spikes[0][0]} ${spikes[0][1]} Z`;
      return (
        <g>
          <path d={d} fill={c} stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
          {/* stray strands */}
          <path d={`M ${hx - 30} ${hy - 80} q 20 30 -6 52 M ${hx + 30} ${hy - 82} q -14 26 4 44`} stroke={c} strokeWidth={9} fill="none" strokeLinecap="round" />
          {D.hair.greasy && (
            <path d={`M ${hx - 70} ${hy - 110} q 30 -18 60 -8 M ${hx + 30} ${hy - 120} q 26 -6 46 6`} stroke="#fff" strokeOpacity={0.45} strokeWidth={6} fill="none" strokeLinecap="round" />
          )}
          <path d={`M ${hx - 80} ${hy - 96} q 30 -12 70 -6`} stroke={shade} strokeWidth={5} fill="none" />
        </g>
      );
    }
    if (D.hair.style === 'long' || D.hair.style === 'bob')
      return (
        <g>
          <path
            d={`M ${hx - rx - 14} ${hy + 20} Q ${hx - rx - 20} ${hy - 150} ${hx + 10} ${hy - 138} Q ${hx + rx + 30} ${hy - 130} ${hx + rx + 14} ${hy + 30}
                Q ${hx + rx - 10} ${hy - 50} ${hx + 40} ${hy - 78} Q ${hx - 30} ${hy - 50} ${hx - rx + 18} ${hy - 30} Q ${hx - rx + 6} ${hy} ${hx - rx - 14} ${hy + 20} Z`}
            fill={c}
            stroke={OUTLINE}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <path d={`M ${hx - 40} ${hy - 118} q 50 -14 90 10`} stroke="#fff" strokeOpacity={0.35} strokeWidth={7} fill="none" strokeLinecap="round" />
          <path d={`M ${hx + 50} ${hy - 90} q 40 20 50 80`} stroke={shade} strokeWidth={5} fill="none" />
        </g>
      );
    if (D.hair.style === 'fade')
      return (
        <g>
          {[-1, 1].map((sd) => (
            <path
              key={sd}
              d={`M ${hx + sd * (rx - 3)} ${hy + 2} Q ${hx + sd * (rx - 2)} ${hy - 60} ${hx + sd * (rx - 20)} ${hy - 96} L ${hx + sd * (rx - 44)} ${hy - 84} Q ${hx + sd * (rx - 20)} ${hy - 52} ${hx + sd * (rx - 17)} ${hy + 2} Z`}
              fill={`url(#${g('fade')})`}
            />
          ))}
          <path
            d={`M ${hx - 96} ${hy - 72} Q ${hx - 128} ${hy - 128} ${hx - 84} ${hy - 150} Q ${hx - 78} ${hy - 178} ${hx - 34} ${hy - 172} Q ${hx - 10} ${hy - 202} ${hx + 34} ${hy - 186}
                Q ${hx + 84} ${hy - 196} ${hx + 96} ${hy - 158} Q ${hx + 128} ${hy - 126} ${hx + 98} ${hy - 72} Q ${hx + 84} ${hy - 96} ${hx + 52} ${hy - 98} Q ${hx + 8} ${hy - 84} ${hx - 34} ${hy - 100} Q ${hx - 74} ${hy - 104} ${hx - 96} ${hy - 72} Z`}
            fill={c}
            stroke={OUTLINE}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <path d={`M ${hx - 62} ${hy - 156} q -8 22 6 44 M ${hx - 16} ${hy - 176} q -10 30 4 58 M ${hx + 36} ${hy - 176} q -8 30 6 62 M ${hx + 78} ${hy - 160} q -2 24 8 46`} stroke={shade} strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d={`M ${hx - 44} ${hy - 152} q 8 -12 24 -8 M ${hx + 6} ${hy - 170} q 14 -10 24 -2 M ${hx + 54} ${hy - 166} q 12 -4 18 6`} stroke="#fff" strokeOpacity={0.32} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      );
    if (D.hair.style === 'frizz') {
      // every hair standing on its own
      const n = 27;
      const pts = Array.from({length: n}).map((_, i) => {
        const a = Math.PI * (1.08 - (1.16 * i) / (n - 1));
        const r = i % 2 ? 214 + 40 * hash01(i, 8) + 5 * Math.sin(S.t * 9 + i) : 150 + 10 * hash01(i, 4);
        return `${(hx + Math.cos(a) * r * 0.95).toFixed(1)} ${(hy - 20 - Math.sin(a) * r).toFixed(1)}`;
      });
      return (
        <g strokeLinejoin="round">
          <path d={`M ${hx - rx - 2} ${hy + 6} L ${pts.join(' L ')} L ${hx + rx + 2} ${hy + 6} Q ${hx + rx - 8} ${hy - 62} ${hx + 44} ${hy - 76} L ${hx + 26} ${hy - 58} L ${hx + 8} ${hy - 80} L ${hx - 14} ${hy - 60} L ${hx - 30} ${hy - 80} Q ${hx - rx + 6} ${hy - 62} ${hx - rx - 2} ${hy + 6} Z`} fill={c} stroke={OUTLINE} strokeWidth={5} />
          <path d={Array.from({length: 9}).map((_, i) => { const a = Math.PI * (0.92 - 0.105 * i); return `M ${hx + Math.cos(a) * 122} ${hy - 20 - Math.sin(a) * 122} L ${hx + Math.cos(a) * 186} ${hy - 20 - Math.sin(a) * 190}`; }).join(' ')} stroke={shade} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      );
    }
    if (D.hair.style === 'slick')
      return (
        <g>
          <path
            d={`M ${hx - rx - 2} ${hy - 20} Q ${hx - rx - 4} ${hy - 150} ${hx + 10} ${hy - 140} Q ${hx + rx + 8} ${hy - 134} ${hx + rx + 2} ${hy - 20}
                Q ${hx + rx - 20} ${hy - 96} ${hx} ${hy - 100} Q ${hx - rx + 20} ${hy - 96} ${hx - rx - 2} ${hy - 20} Z`}
            fill={c}
            stroke={OUTLINE}
            strokeWidth={5}
          />
          {[-50, -10, 30, 70].map((x) => (
            <path key={x} d={`M ${hx + x} ${hy - 104} q -16 -20 -50 -26`} stroke="#fff" strokeOpacity={0.3} strokeWidth={4} fill="none" strokeLinecap="round" />
          ))}
        </g>
      );
    if (D.hair.style === 'short' || D.hair.style === 'bun')
      return (
        <g>
          {D.hair.style === 'bun' && <circle cx={hx + 10} cy={hy - 150} r={46} fill={c} stroke={OUTLINE} strokeWidth={5} />}
          <path
            d={`M ${hx - rx - 4} ${hy - 6} Q ${hx - rx - 6} ${hy - 140} ${hx} ${hy - 136} Q ${hx + rx + 8} ${hy - 136} ${hx + rx + 4} ${hy - 6}
                Q ${hx + rx - 12} ${hy - 70} ${hx + 30} ${hy - 82} Q ${hx - 40} ${hy - 96} ${hx - rx + 10} ${hy - 50} Z`}
            fill={c}
            stroke={OUTLINE}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <path d={`M ${hx - 30} ${hy - 118} q 40 -10 80 4`} stroke="#fff" strokeOpacity={0.25} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      );
    return null;
  };

  // ----- stubble dots (deterministic) -----
  const stubble = React.useMemo(() => {
    const pts: {x: number; y: number}[] = [];
    for (let i = 0; i < 70; i++) {
      const a = Math.PI * (0.12 + 0.76 * hash01(i, 3));
      const r = 0.62 + 0.36 * hash01(i, 5);
      pts.push({x: Math.cos(a) * B.headRx * r, y: Math.sin(a) * B.headRy * r * 0.95});
    }
    return pts;
  }, [B.headRx, B.headRy]);

  // ----- overlays -----
  const sweatT = (S.t * 0.9) % 1;
  const stinkT = S.t * 0.8;

  return (
    <g>
      <defs>
        <linearGradient id={g('top')} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={D.top.color} />
          <stop offset="0.62" stopColor={D.top.color} />
          <stop offset="1" stopColor={D.top.shade} />
        </linearGradient>
        <linearGradient id={g('skin')} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0.55" stopColor={D.skin} />
          <stop offset="1" stopColor={D.skinShade} />
        </linearGradient>
        <linearGradient id={g('fade')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={D.hair.color} stopOpacity="0.95" />
          <stop offset="1" stopColor={D.hair.color} stopOpacity="0.12" />
        </linearGradient>
        <radialGradient id={g('bloom')}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#fffbe6" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fffbe6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g('beam')} gradientUnits="userSpaceOnUse" x1="0" x2="1500" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.25" stopColor="#fff9d0" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff3a8" stopOpacity="0" />
        </linearGradient>
        <clipPath id={g('torso')}>
          <path d={torso} />
        </clipPath>
        <clipPath id={g('mouth')}>
          <path d={mouthPath} transform={`translate(${hx + fx} ${mouthY})`} />
        </clipPath>
      </defs>

      {/* ground shadow */}
      <ellipse cx={0} cy={-6} rx={150 + S.hop * 0.9} ry={22 + S.hop * 0.12} fill="#000" opacity={0.18} />

      {/* legs and body leave the ground together */}
      <g transform={`translate(0 ${S.hop}) scale(1 ${S.squash}) rotate(${P.lean + S.sway} 0 0)`}>
        {/* legs */}
        <g>
          {[-1, 1].map((sd) => (
            <g key={sd}>
              {D.bottom.style === 'shorts' ? (
                <>
                  <Capsule d={`M ${sd * B.legGap} -300 L ${sd * (B.legGap + 4)} -40`} w={56} color={D.skin} />
                  <Capsule d={`M ${sd * B.legGap} -300 L ${sd * (B.legGap + 2)} -175`} w={84} color={D.bottom.color} />
                  <rect x={sd * (B.legGap + 4) - 30} y={-78} width={60} height={26} rx={8} fill="#f4f4f4" stroke={OUTLINE} strokeWidth={4} />
                </>
              ) : (
                <Capsule d={`M ${sd * B.legGap} -300 L ${sd * (B.legGap + 4)} -40`} w={sd < 0 ? 78 : 76} color={D.bottom.color} />
              )}
              <ellipse cx={sd * (B.legGap + 14)} cy={-22} rx={58} ry={26} fill={D.shoes} stroke={OUTLINE} strokeWidth={5} />
            </g>
          ))}
          {D.bottom.style !== 'shorts' && <path d={`M ${B.legGap + 30} -290 L ${B.legGap + 34} -60`} stroke={D.bottom.shade} strokeWidth={14} opacity={0.6} />}
          {xr && <LegBones gap={B.legGap} />}
        </g>

        <g transform={`translate(0 ${S.bob})`}>
          {/* long hair behind everything above the waist */}
          <g transform={`rotate(${headTilt} 0 -600) rotate(${S.hairLag} ${hx} ${hy - 100})`}>{hairBack()}</g>

          {/* torso */}
          <g transform={`translate(0 ${breathY * 0.5})`}>
            {D.top.style === 'hoodie' && (
              <ellipse cx={0} cy={top + 10} rx={sw * 0.62} ry={44} fill={D.top.shade} stroke={OUTLINE} strokeWidth={5} />
            )}
            <path d={torso} fill={`url(#${g('top')})`} stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />
            <g clipPath={`url(#${g('torso')})`}>
              {D.top.style === 'stripes' &&
                Array.from({length: 9}).map((_, i) => (
                  <rect key={i} x={-300} y={top + 20 + i * 38} width={600} height={16} fill={D.top.accent} opacity={0.9} />
                ))}
              {D.extras?.plaid && (
                <g stroke={D.extras.plaid} fill="none">
                  <path d={Array.from({length: 9}).map((_, i) => `M ${-168 + i * 42} ${top - 20} V -280`).join(' ')} strokeWidth={13} opacity={0.6} />
                  <path d={Array.from({length: 9}).map((_, i) => `M -240 ${top + 26 + i * 40} H 240`).join(' ')} strokeWidth={13} opacity={0.6} />
                  <path d={Array.from({length: 9}).map((_, i) => `M ${-147 + i * 42} ${top - 20} V -280`).join(' ')} strokeWidth={3} opacity={0.9} />
                  <path d={`M 0 ${top} V -280`} stroke={D.top.shade} strokeWidth={22} />
                  {[-520, -466, -412, -358].map((y) => <circle key={y} cx={0} cy={y} r={6} fill="#f4f1ea" stroke={OUTLINE} strokeWidth={3} />)}
                </g>
              )}
              {D.top.style === 'hoodie' && (
                <>
                  <path d={`M ${-ww * 0.55} -330 Q ${-ww * 0.5} -410 ${-ww * 0.3} -410 L ${ww * 0.3} -410 Q ${ww * 0.5} -410 ${ww * 0.55} -330 Z`} fill={D.top.shade} stroke={OUTLINE} strokeWidth={4} />
                  <line x1={-22} y1={top + 30} x2={-26} y2={top + 120} stroke={D.top.accent} strokeWidth={6} strokeLinecap="round" />
                  <line x1={22} y1={top + 30} x2={26} y2={top + 112} stroke={D.top.accent} strokeWidth={6} strokeLinecap="round" />
                </>
              )}
              {D.top.style === 'blazer' && (
                <>
                  <path d={`M -46 ${top} L 0 -420 L 46 ${top} Z`} fill={D.top.accent} />
                  <path d={`M -46 ${top} L -6 -420 L -70 -470 Z M 46 ${top} L 6 -420 L 70 -470 Z`} fill={D.top.shade} stroke={OUTLINE} strokeWidth={4} />
                  <circle cx={0} cy={-380} r={7} fill="#c9a24a" />
                </>
              )}
              {/* armholes: clipped to the shirt, so they can't dangle outside it */}
              {D.top.style === 'tank' &&
                [-1, 1].map((sd) => (
                  <path key={sd} d={`M ${sd * (sw - 30)} ${top - 4} Q ${sd * (sw - 52)} ${top + 70} ${sd * (sw - 8)} ${top + 128}`} stroke={D.top.shade} strokeWidth={8} fill="none" />
                ))}
              {D.extras?.abs && (
                <g stroke={D.top.shade} strokeWidth={6} fill="none" strokeLinecap="round" opacity={D.top.style === 'tank' ? 0.95 : 0.7}>
                  <path d={`M -96 ${top + 96} Q -48 ${top + 140} -6 ${top + 104}`} />
                  <path d={`M 96 ${top + 96} Q 48 ${top + 140} 6 ${top + 104}`} />
                  <line x1={0} y1={top + 110} x2={0} y2={-300} />
                  {[-450, -398, -346].map((y) => (
                    <g key={y}>
                      <path d={`M -54 ${y} Q -28 ${y + 10} -6 ${y}`} />
                      <path d={`M 54 ${y} Q 28 ${y + 10} 6 ${y}`} />
                    </g>
                  ))}
                  <path d={`M -70 -330 Q -40 -290 -10 -300 M 70 -330 Q 40 -290 10 -300`} />
                </g>
              )}
              {D.extras?.goldButtons &&
                [-1, 1].map((sd) => [-442, -396, -350].map((y) => <circle key={`${sd}${y}`} cx={sd * 44} cy={y} r={10} fill="#e8c14a" stroke={OUTLINE} strokeWidth={3.5} />))}
              {D.extras?.overalls && (
                <>
                  <rect x={-ww * 0.62} y={-470} width={ww * 1.24} height={200} fill={D.extras.overalls} stroke={OUTLINE} strokeWidth={4} />
                  <rect x={-62} y={top + 70} width={124} height={140} rx={8} fill={D.extras.overalls} stroke={OUTLINE} strokeWidth={4} />
                  <line x1={-50} y1={top + 76} x2={-sw + 30} y2={top + 4} stroke={D.extras.overalls} strokeWidth={22} />
                  <line x1={50} y1={top + 76} x2={sw - 30} y2={top + 4} stroke={D.extras.overalls} strokeWidth={22} />
                  {[-50, 50].map((x) => <circle key={x} cx={x} cy={top + 80} r={9} fill="#e8c14a" stroke={OUTLINE} strokeWidth={3} />)}
                  <rect x={-34} y={top + 110} width={68} height={50} rx={6} fill="none" stroke="#1f3f60" strokeWidth={4} />
                  <path d="M 20 -420 q 30 10 50 -6" stroke="#3a3a3a" strokeWidth={10} opacity={0.5} fill="none" strokeLinecap="round" />
                </>
              )}
              {D.top.style === 'labcoat' && (
                <>
                  <path d={`M -40 ${top} L 0 -470 L 40 ${top} Z`} fill={D.top.accent} />
                  <path d={`M -40 ${top} L -4 -470 L -64 -520 Z M 40 ${top} L 4 -470 L 64 -520 Z`} fill={D.top.shade} stroke={OUTLINE} strokeWidth={4} />
                  <line x1={0} y1={-470} x2={0} y2={-292} stroke={OUTLINE} strokeWidth={4} />
                  {[-430, -370, -320].map((y) => <circle key={y} cx={-12} cy={y} r={6} fill="#bdb8aa" />)}
                  <rect x={30} y={-480} width={56} height={60} rx={6} fill={D.top.shade} stroke={OUTLINE} strokeWidth={4} />
                  <line x1={44} y1={-500} x2={44} y2={-470} stroke="#2f7cf6" strokeWidth={7} strokeLinecap="round" />
                  <line x1={58} y1={-504} x2={58} y2={-470} stroke="#e0473f" strokeWidth={7} strokeLinecap="round" />
                </>
              )}
              {D.extras?.stain && (
                <path d="M 30 -470 q 22 -12 34 6 q 14 10 -2 24 q -10 16 -30 4 q -18 -14 -2 -34 Z" fill="#a07a3c" opacity={0.75} />
              )}
              {D.extras?.stain && <circle cx={-46} cy={-520} r={9} fill="#a07a3c" opacity={0.6} />}
            </g>
            {D.top.style !== 'hoodie' && D.top.style !== 'blazer' && !buff && (
              <path d={`M -44 ${top + 2} Q 0 ${top + 36} 44 ${top + 2}`} stroke={OUTLINE} strokeWidth={5} fill={D.skin} />
            )}
            {buff && D.top.style === 'tee' && (
              <>
                <path d={`M -62 ${top - 9} Q 0 ${top + 72} 62 ${top - 9}`} stroke={D.top.shade} strokeWidth={9} fill="none" strokeLinecap="round" />
                <path d={`M -54 ${top - 11} Q 0 ${top + 54} 54 ${top - 11} Z`} fill={D.skin} stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
              </>
            )}
            {D.extras?.apron && (
              <g strokeLinejoin="round">
                <path d={`M -52 ${top + 92} Q -66 ${top + 34} -50 ${top - 4} M 52 ${top + 92} Q 66 ${top + 34} 50 ${top - 4}`} stroke={OUTLINE} strokeWidth={19} fill="none" />
                <path d={`M -52 ${top + 92} Q -66 ${top + 34} -50 ${top - 4} M 52 ${top + 92} Q 66 ${top + 34} 50 ${top - 4}`} stroke={D.extras.apron} strokeWidth={11} fill="none" />
                <path d={`M -60 ${top + 84} L 60 ${top + 84} Q 64 -440 ${ww * 0.86} -420 L ${ww * 0.92} -246 Q 0 -232 ${-ww * 0.92} -246 L ${-ww * 0.86} -420 Q -64 -440 -60 ${top + 84} Z`} fill={D.extras.apron} stroke={OUTLINE} strokeWidth={5} />
                <path d="M -42 -372 L 42 -372 L 38 -312 Q 0 -300 -38 -312 Z" fill="none" stroke={D.top.color} strokeWidth={5} />
                <path d={`M -34 ${top + 146} q 14 -10 20 4 q 12 8 -2 16 q -10 10 -18 0 q -12 -10 0 -20 Z M 34 -286 q 10 -8 16 4 q 8 8 -4 12 q -12 4 -14 -6 Z`} fill="#d6282f" />
              </g>
            )}
            {D.extras?.nameTag && (
              <g transform={`translate(26 ${top + 112}) scale(${facing} 1)`}>
                <rect x={-37} y={-17} width={74} height={34} rx={6} fill="#ffffff" stroke={OUTLINE} strokeWidth={4} />
                <text x={0} y={10} textAnchor="middle" fontFamily="Anton" fontSize={27} letterSpacing={1} fill="#1d1b24">{D.extras.nameTag}</text>
              </g>
            )}
            {D.top.style === 'tank' && (
              <>
                <path d={`M -58 ${top + 2} Q 0 ${top + 80} 58 ${top + 2} Z`} fill={D.skin} stroke={OUTLINE} strokeWidth={5} />
              </>
            )}
            {D.extras?.whistle && (
              <g>
                <path d={`M -34 ${top + 4} L 0 ${top + 110} L 34 ${top + 4}`} stroke="#222" strokeWidth={4} fill="none" />
                <rect x={-20} y={top + 104} width={40} height={24} rx={10} fill="#c9ced6" stroke={OUTLINE} strokeWidth={4} />
              </g>
            )}
            {D.extras?.chain && !buff && <path d={`M -40 ${top + 6} Q 0 ${top + 70} 40 ${top + 6}`} stroke="#e8c14a" strokeWidth={7} fill="none" />}
            {D.extras?.chain && buff && (
              <g>
                <path d={`M -56 ${top - 8} Q -6 ${top + 158} 56 ${top - 8}`} stroke={OUTLINE} strokeWidth={14} fill="none" />
                <path d={`M -56 ${top - 8} Q -6 ${top + 158} 56 ${top - 8}`} stroke="#f0c94a" strokeWidth={8} fill="none" strokeDasharray="9 3" />
                <circle cx={-3} cy={top + 84} r={17} fill="#f0c94a" stroke={OUTLINE} strokeWidth={5} />
                <path d={`M -10 ${top + 91} l 0 -13 l 7 8 l 7 -8 l 0 13`} stroke="#8a6414" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
            {D.extras?.toolBelt && (
              <g strokeLinejoin="round" strokeLinecap="round">
                <path d="M -86 -306 L -80 -196" stroke={OUTLINE} strokeWidth={20} />
                <path d="M -86 -306 L -80 -196" stroke="#d1914f" strokeWidth={11} />
                <path d={`M ${-hw - 3} -322 Q 0 -306 ${hw + 3} -322 L ${hw + 5} -288 Q 0 -272 ${-hw - 5} -288 Z`} fill="#8a5528" stroke={OUTLINE} strokeWidth={5} />
                <rect x={-22} y={-316} width={44} height={36} rx={6} fill="#e8c14a" stroke={OUTLINE} strokeWidth={5} />
                <rect x={-10} y={-306} width={20} height={16} rx={3} fill="#8a5528" />
                <path d="M 56 -330 L 50 -350 L 62 -372 L 72 -350 L 68 -330 Z" fill="#ffc21a" stroke={OUTLINE} strokeWidth={4} />
                <path d="M 86 -332 V -368" stroke={OUTLINE} strokeWidth={16} />
                <path d="M 86 -332 V -366" stroke="#2f7cf6" strokeWidth={8} />
                <path d="M 40 -306 H 106 L 100 -236 Q 72 -222 46 -236 Z" fill="#a8692f" stroke={OUTLINE} strokeWidth={5} />
                <path d="M 42 -288 H 104" stroke="#6f4218" strokeWidth={5} />
                <path d="M -112 -300 H -56 L -60 -262 Q -84 -252 -106 -262 Z" fill="#a8692f" stroke={OUTLINE} strokeWidth={5} />
              </g>
            )}
            {xr && <TorsoBones sw={sw} shY={shY} />}
          </g>

          {backArms}

          {/* neck + head */}
          <g transform={`rotate(${headTilt} 0 -600)`}>
            {buff ? (
              <>
                <path d={`M -42 ${hy + 100} L -48 ${top - 8} Q 0 ${top + 16} 48 ${top - 8} L 42 ${hy + 100} Z`} fill={D.skinShade} />
                <path d={`M -42 ${hy + 100} L -48 ${top - 8} M 42 ${hy + 100} L 48 ${top - 8}`} stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
              </>
            ) : (
              <rect x={-30} y={-650} width={60} height={70} fill={D.skinShade} stroke={OUTLINE} strokeWidth={5} />
            )}
            {/* ears */}
            {[-1, 1].map((sd) => (
              <g key={sd}>
                <ellipse cx={hx + sd * (B.headRx - 2) - fx * 0.3} cy={hy + 6} rx={20} ry={30} fill={D.skin} stroke={OUTLINE} strokeWidth={5} />
                {D.extras?.earrings && <circle cx={hx + sd * (B.headRx - 2) - fx * 0.3} cy={hy + 42} r={8} fill={D.extras.earrings} stroke={OUTLINE} strokeWidth={3} />}
              </g>
            ))}
            {/* head */}
            {D.jaw === 'chiseled' ? (
              <path
                d={`M ${hx - B.headRx} ${hy - 6} C ${hx - B.headRx} ${hy - 170} ${hx + B.headRx} ${hy - 170} ${hx + B.headRx} ${hy - 6}
                    L ${hx + B.headRx - 4} ${hy + 70} L ${hx + 62} ${hy + 150} L ${hx + 16} ${hy + 172} L ${hx - 16} ${hy + 172} L ${hx - 62} ${hy + 150} L ${hx - B.headRx + 4} ${hy + 70} Z`}
                fill={`url(#${g('skin')})`}
                stroke={OUTLINE}
                strokeWidth={6}
                strokeLinejoin="round"
              />
            ) : B.chin ? (
              <path
                d={`M ${hx - B.headRx} ${hy} C ${hx - B.headRx} ${hy - 170} ${hx + B.headRx} ${hy - 170} ${hx + B.headRx} ${hy}
                    C ${hx + B.headRx + 6} ${hy + 120} ${hx + 70} ${hy + 150} ${hx} ${hy + 150} C ${hx - 70} ${hy + 150} ${hx - B.headRx - 6} ${hy + 120} ${hx - B.headRx} ${hy} Z`}
                fill={`url(#${g('skin')})`}
                stroke={OUTLINE}
                strokeWidth={6}
              />
            ) : (
              <ellipse cx={hx} cy={hy} rx={B.headRx} ry={B.headRy} fill={`url(#${g('skin')})`} stroke={OUTLINE} strokeWidth={6} />
            )}
            {D.jaw === 'chiseled' && (
              <g>
                <path d={`M ${hx - B.headRx + 14} ${hy + 72} L ${hx - 58} ${hy + 140}`} stroke={D.skinShade} strokeWidth={7} strokeLinecap="round" />
                <path d={`M ${hx + B.headRx - 14} ${hy + 72} L ${hx + 58} ${hy + 140}`} stroke={D.skinShade} strokeWidth={7} strokeLinecap="round" />
                <path d={`M ${hx + fx * 0.5} ${hy + 150} l 0 18`} stroke={D.skinShade} strokeWidth={5} strokeLinecap="round" />
              </g>
            )}
            {B.chin && D.jaw !== 'chiseled' ? <path d={`M ${hx - 52 + fx} ${hy + 128} Q ${hx + fx} ${hy + 146} ${hx + 52 + fx} ${hy + 128}`} stroke={D.skinShade} strokeWidth={5} fill="none" /> : null}
            {D.extras?.stubble &&
              stubble.map((p, i) => <circle key={i} cx={hx + p.x + fx * 0.5} cy={hy + p.y} r={2.6} fill={D.hair.shade} opacity={0.45} />)}
            {D.extras?.freckles &&
              [-1, 1].map((sd) => [0, 1, 2].map((k) => <circle key={`${sd}${k}`} cx={hx + fx + sd * (58 + k * 9)} cy={hy + 34 + (k % 2) * 7} r={2.5} fill={D.skinShade} />))}
            {D.extras?.shinyFace && (
              <g fill="#ffffff">
                <ellipse cx={hx + fx - 30} cy={hy - 90} rx={34} ry={12} opacity={0.75} transform={`rotate(-12 ${hx + fx - 30} ${hy - 90})`} />
                <ellipse cx={hx + fx + 28} cy={hy - 84} rx={14} ry={7} opacity={0.6} />
                <ellipse cx={hx + fx - 70} cy={hy + 34} rx={20} ry={10} opacity={0.6} />
                <ellipse cx={hx + fx + 72} cy={hy + 34} rx={16} ry={8} opacity={0.5} />
                <circle cx={hx + fx * 1.3 + 4} cy={hy + 30} r={6} opacity={0.8} />
                <g transform={`translate(${hx + fx + 90} ${hy - 60}) scale(${0.4 + 0.4 * Math.abs(Math.sin(S.t * 4))}) rotate(${S.t * 60})`}>
                  <path d="M 0 -26 L 6 -6 L 26 0 L 6 6 L 0 26 L -6 6 L -26 0 L -6 -6 Z" stroke={OUTLINE} strokeWidth={3} />
                </g>
              </g>
            )}
            {D.extras?.soot && (
              <g fill="#3d3a40" opacity={0.5}>
                <path d={`M ${hx + fx - 96} ${hy + 20} q 26 -16 44 2 q 6 18 -14 22 q -30 6 -30 -24 Z M ${hx + fx + 50} ${hy + 58} q 24 -12 38 4 q 2 18 -18 18 q -24 0 -20 -22 Z M ${hx + fx + 20} ${hy - 78} q 30 -10 44 6 q -2 16 -22 14 q -22 0 -22 -20 Z`} />
                <path d={`M ${hx + fx - 20} ${hy + 120} q 20 -8 34 4 q -4 14 -18 12 q -16 0 -16 -16 Z`} />
              </g>
            )}
            {D.extras?.grease && (
              <g fill="#3a3a3a" opacity={0.55}>
                <ellipse cx={hx + fx - 72} cy={hy + 30} rx={20} ry={9} transform={`rotate(-20 ${hx + fx - 72} ${hy + 30})`} />
                <ellipse cx={hx + fx + 40} cy={hy - 60} rx={16} ry={7} />
              </g>
            )}
            {/* blush */}
            {F.blush > 0.02 &&
              [-1, 1].map((sd) => <ellipse key={sd} cx={hx + fx + sd * 70} cy={hy + 42} rx={22} ry={12} fill="#ff6b8a" opacity={F.blush * 0.55} />)}

            <Eye side={-1} />
            <Eye side={1} />
            <Brow side={-1} />
            <Brow side={1} />
            {D.extras?.glasses && (
              <g fill="none" stroke={OUTLINE} strokeWidth={6}>
                <rect x={hx + fx - eyeDX - 36} y={eyeY - 34} width={72} height={64} rx={18} />
                <rect x={hx + fx + eyeDX - 36} y={eyeY - 34} width={72} height={64} rx={18} />
                <line x1={hx + fx - 10} y1={eyeY - 6} x2={hx + fx + 10} y2={eyeY - 6} />
              </g>
            )}
            {D.extras?.sunglasses && (
              <g strokeLinejoin="round">
                <path d={`M ${hx - B.headRx + 6} ${eyeY - 22} L ${hx + fx - eyeDX - 30} ${eyeY - 14} M ${hx + B.headRx - 6} ${eyeY - 22} L ${hx + fx + eyeDX + 30} ${eyeY - 14}`} stroke={OUTLINE} strokeWidth={9} />
                <path d={`M ${hx + fx - 14} ${eyeY - 14} Q ${hx + fx} ${eyeY - 24} ${hx + fx + 14} ${eyeY - 14}`} stroke={OUTLINE} strokeWidth={9} fill="none" />
                {[-1, 1].map((sd) => {
                  const cx = hx + fx + sd * eyeDX;
                  return (
                    <g key={sd}>
                      <path d={`M ${cx - 40} ${eyeY - 28} L ${cx + 40} ${eyeY - 28} Q ${cx + 44} ${eyeY + 16} ${cx + 18} ${eyeY + 28} Q ${cx} ${eyeY + 34} ${cx - 18} ${eyeY + 28} Q ${cx - 44} ${eyeY + 16} ${cx - 40} ${eyeY - 28} Z`} fill="#14151c" stroke={OUTLINE} strokeWidth={6} />
                      <path d={`M ${cx - 22} ${eyeY + 8} L ${cx - 2} ${eyeY - 20} M ${cx - 8} ${eyeY + 14} L ${cx + 14} ${eyeY - 18}`} stroke="#8fb7ff" strokeWidth={7} strokeLinecap="round" opacity={0.75} />
                    </g>
                  );
                })}
                <g transform={`translate(${hx + fx + eyeDX + 34} ${eyeY - 26}) scale(${0.3 + 0.8 * Math.pow(Math.abs(Math.sin(S.t * 2.2)), 6)}) rotate(${S.t * 50})`}>
                  <path d="M 0 -30 L 6 -6 L 30 0 L 6 6 L 0 30 L -6 6 L -30 0 L -6 -6 Z" fill="#fff" stroke="#9cc9ff" strokeWidth={3} />
                </g>
              </g>
            )}
            {/* nose */}
            <path
              d={`M ${hx + fx * 1.3 - 4} ${hy + 14} Q ${hx + fx * 1.3 + 16} ${hy + 40} ${hx + fx * 1.3 - 6} ${hy + 46}`}
              stroke={D.skinShade}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
            />
            {/* soft bloom behind the mouth */}
            {glow > 0.02 && <ellipse cx={hx + fx} cy={mouthY + 14} rx={mW + 62} ry={78} fill={`url(#${g('bloom')})`} opacity={glow * (0.85 + 0.15 * Math.sin(S.t * 7))} />}
            {/* full beard: sits behind the mouth so lip sync stays visible */}
            {D.extras?.beard && (
              <g transform={`translate(${hx + fx * 0.5} ${hy})`}>
                <path
                  d={`M ${-B.headRx + 3} -4 Q ${-B.headRx - 14} 96 -78 152 Q -66 176 -40 180 Q -22 206 0 200 Q 22 206 40 180 Q 66 176 78 152 Q ${B.headRx + 14} 96 ${B.headRx - 3} -4
                      Q ${B.headRx - 24} 46 62 46 Q 34 26 0 38 Q -34 26 -62 46 Q ${-B.headRx + 24} 46 ${-B.headRx + 3} -4 Z`}
                  fill={D.extras.beard}
                  stroke={OUTLINE}
                  strokeWidth={5}
                  strokeLinejoin="round"
                />
                <path d="M -70 96 q 10 34 26 48 M -26 132 q 8 26 14 36 M 30 130 q -4 24 -10 36 M 74 92 q -8 34 -24 50" stroke={D.hair.shade} strokeWidth={5} fill="none" strokeLinecap="round" />
              </g>
            )}
            {/* mouth */}
            <g transform={`translate(${hx + fx} ${mouthY})`}>
              {mOpen < 0.06 ? (
                <path d={`M ${-mW} ${corner} Q 0 ${corner + F.smile * 26} ${mW} ${corner}`} stroke={lipColor} strokeWidth={7} fill="none" strokeLinecap="round" />
              ) : (
                <path d={mouthPath} fill="#5b1f2b" stroke={lipColor} strokeWidth={6} strokeLinejoin="round" />
              )}
            </g>
            {mOpen >= 0.06 && (
              <g clipPath={`url(#${g('mouth')})`}>
                <rect x={hx + fx - 60} y={mouthY + topC - 30} width={120} height={30 + 12 + mOpen * 4} fill={D.teeth ?? '#fff'} />
                {[-30, -15, 0, 15, 30].map((dx) => (
                  <line key={dx} x1={hx + fx + dx} y1={mouthY + topC - 10} x2={hx + fx + dx} y2={mouthY + topC + 12 + mOpen * 4} stroke={whiteTeeth ? '#cfd8e2' : '#b39a2c'} strokeWidth={2.5} />
                ))}
                <ellipse cx={hx + fx} cy={mouthY + botC * 0.78} rx={mW * 0.65} ry={18} fill="#e46b7c" />
              </g>
            )}

            {/* one clean twinkle on the teeth, and the lighthouse beam */}
            {glow > 0.05 && (
              <g transform={`translate(${hx + fx + mW * 0.62} ${mouthY + corner + 2}) scale(${glow * (0.35 + 0.65 * Math.abs(Math.sin(S.t * 3.4)))}) rotate(${S.t * 45})`}>
                <path d="M 0 -34 L 6 -6 L 34 0 L 6 6 L 0 34 L -6 6 L -34 0 L -6 -6 Z" fill="#ffffff" stroke="#9cc9ff" strokeWidth={3} strokeLinejoin="round" />
              </g>
            )}
            {D.extras?.teethBeam && glow > 0.05 && (
              <g transform={`translate(${hx + fx + 6} ${mouthY + 8}) rotate(${-24 + 9 * Math.sin(S.t * 1.9) - headTilt})`} opacity={glow}>
                <path d="M 0 -20 L 1900 -300 L 1900 300 L 0 20 Z" fill={`url(#${g('beam')})`} opacity={0.55} />
                <path d="M 0 -13 L 1900 -150 L 1900 150 L 0 13 Z" fill={`url(#${g('beam')})`} />
              </g>
            )}
            {D.extras?.mustache && (
              <path
                d={`M ${hx + fx - 52} ${mouthY - 4} Q ${hx + fx - 30} ${mouthY - 34} ${hx + fx} ${mouthY - 20} Q ${hx + fx + 30} ${mouthY - 34} ${hx + fx + 52} ${mouthY - 4} Q ${hx + fx + 26} ${mouthY - 14} ${hx + fx} ${mouthY - 10} Q ${hx + fx - 26} ${mouthY - 14} ${hx + fx - 52} ${mouthY - 4} Z`}
                fill={D.extras.mustache}
                stroke={OUTLINE}
                strokeWidth={3}
              />
            )}
            {D.extras?.bandage && (
              <g transform={`rotate(-25 ${hx + fx - 78} ${hy + 60})`}>
                <rect x={hx + fx - 104} y={hy + 50} width={52} height={20} rx={6} fill="#f3d7b0" stroke={OUTLINE} strokeWidth={3} />
                <line x1={hx + fx - 84} y1={hy + 53} x2={hx + fx - 84} y2={hy + 67} stroke="#c9a57a" strokeWidth={3} />
                <line x1={hx + fx - 72} y1={hy + 53} x2={hx + fx - 72} y2={hy + 67} stroke="#c9a57a" strokeWidth={3} />
              </g>
            )}
            {D.extras?.sparkleJaw && (
              <g transform={`translate(${hx + B.headRx - 10} ${hy + 96}) scale(${0.6 + 0.5 * Math.abs(Math.sin(S.t * 3.2))}) rotate(${S.t * 40})`}>
                <path d="M 0 -26 L 6 -6 L 26 0 L 6 6 L 0 26 L -6 6 L -26 0 L -6 -6 Z" fill="#fff8c4" stroke={OUTLINE} strokeWidth={3} />
              </g>
            )}

            {xr && (
              <>
                <path d={`M ${hx - B.headRx + 4} ${hy - 20} C ${hx - B.headRx + 4} ${hy - 150} ${hx + B.headRx - 4} ${hy - 150} ${hx + B.headRx - 4} ${hy - 20} L ${hx + B.headRx - 8} ${hy + 72} L ${hx + 58} ${hy + 156} H ${hx - 58} L ${hx - B.headRx + 8} ${hy + 72} Z`} fill={INK} />
                <Skull x={hx} y={hy + 14} fx={fx} />
              </>
            )}
            <g transform={`rotate(${S.hairLag} ${hx} ${hy - 100})`}>{hairFront()}</g>
            {D.extras?.hardHat && (
              // sits on normal hair; perches on top of electrocuted hair
              <g strokeLinejoin="round" transform={D.hair.style === 'frizz' ? `translate(34 -150) rotate(${15 + 2.5 * Math.sin(S.t * 5)} ${hx} ${hy - 90})` : ''}>
                <path d={`M ${hx - B.headRx - 6} ${hy - 76} C ${hx - B.headRx - 10} ${hy - 258} ${hx + B.headRx + 10} ${hy - 258} ${hx + B.headRx + 6} ${hy - 76} Z`} fill={D.extras.hardHat} stroke={OUTLINE} strokeWidth={6} />
                <path d={`M ${hx + fx * 0.6 - 25} ${hy - 206} Q ${hx + fx * 0.6} ${hy - 224} ${hx + fx * 0.6 + 25} ${hy - 206} L ${hx + fx + 30} ${hy - 92} H ${hx + fx - 30} Z`} fill="#ffd95e" stroke={OUTLINE} strokeWidth={5} />
                <path d={`M ${hx - 92} ${hy - 110} Q ${hx - 86} ${hy - 164} ${hx - 58} ${hy - 186}`} stroke="#fff3c4" strokeWidth={10} fill="none" strokeLinecap="round" />
                <path d={`M ${hx - B.headRx - 22} ${hy - 78} Q ${hx} ${hy - 122} ${hx + B.headRx + 34} ${hy - 78} Q ${hx + B.headRx + 44} ${hy - 54} ${hx + B.headRx + 14} ${hy - 55} Q ${hx} ${hy - 96} ${hx - B.headRx - 6} ${hy - 55} Q ${hx - B.headRx - 34} ${hy - 56} ${hx - B.headRx - 22} ${hy - 78} Z`} fill={D.extras.hardHat} stroke={OUTLINE} strokeWidth={6} />
                <g transform={`translate(${hx + fx} ${hy - 140}) scale(${facing} 1)`}>
                  <text textAnchor="middle" fontFamily="Anton" fontSize={21} fill="#1d1b24">
                    <tspan x={0} y={-10}>SAFETY</tspan>
                    <tspan x={0} y={15}>THIRD</tspan>
                  </text>
                </g>
              </g>
            )}
            {D.extras?.smoke &&
              [0, 1, 2, 3, 4].map((i) => {
                const p = (S.t * 0.62 + i * 0.2) % 1;
                const x = hx + (i - 2) * 68 + Math.sin(p * 7 + i * 2) * 20;
                return <circle key={i} cx={x} cy={hy - 236 - p * 190} r={15 + 34 * p} fill="#aeb3bd" stroke="#7d828d" strokeWidth={4} opacity={0.85 * Math.sin(Math.PI * Math.min(1, p * 1.05))} />;
              })}
            {D.extras?.cap && (
              <g>
                <path d={`M ${hx - B.headRx - 4} ${hy - 52} Q ${hx - B.headRx} ${hy - 168} ${hx} ${hy - 166} Q ${hx + B.headRx} ${hy - 168} ${hx + B.headRx + 4} ${hy - 52} Z`} fill={D.extras.cap} stroke={OUTLINE} strokeWidth={5} />
                <path d={`M ${hx - B.headRx - 4} ${hy - 70} q -60 6 -76 34 q 40 4 80 -6 Z`} fill={D.extras.cap} stroke={OUTLINE} strokeWidth={5} />
                <circle cx={hx} cy={hy - 166} r={9} fill={D.extras.cap} stroke={OUTLINE} strokeWidth={4} />
                <path d={`M ${hx - 40} ${hy - 150} q 40 -14 80 0`} stroke="#fff" strokeOpacity={0.3} strokeWidth={6} fill="none" strokeLinecap="round" />
              </g>
            )}
            {D.extras?.sweatband && (
              <path
                d={`M ${hx - B.headRx + 8} ${hy - 92} Q ${hx} ${hy - 126} ${hx + B.headRx - 8} ${hy - 92} L ${hx + B.headRx - 2} ${hy - 66} Q ${hx} ${hy - 100} ${hx - B.headRx + 2} ${hy - 66} Z`}
                fill={D.extras.sweatband}
                stroke={OUTLINE}
                strokeWidth={5}
              />
            )}
            {D.extras?.visor && (
              <g strokeLinejoin="round">
                <path d={`M ${hx - B.headRx + 4} ${hy - 88} Q ${hx} ${hy - 126} ${hx + B.headRx - 4} ${hy - 88} L ${hx + B.headRx} ${hy - 66} Q ${hx} ${hy - 104} ${hx - B.headRx} ${hy - 66} Z`} fill={D.extras.visor} stroke={OUTLINE} strokeWidth={5} />
                <path d={`M ${hx - 74} ${hy - 90} Q ${hx + 30} ${hy - 122} ${hx + 128} ${hy - 80} Q ${hx + 142} ${hy - 62} ${hx + 112} ${hy - 62} Q ${hx + 20} ${hy - 90} ${hx - 74} ${hy - 90} Z`} fill={D.extras.visor} stroke={OUTLINE} strokeWidth={5} />
              </g>
            )}
            {D.extras?.captainHat && (
              <g strokeLinejoin="round" transform="translate(0 -16)">
                <path d={`M ${hx - B.headRx - 10} ${hy - 100} Q ${hx - B.headRx - 40} ${hy - 168} ${hx - 36} ${hy - 182} Q ${hx} ${hy - 200} ${hx + 36} ${hy - 182} Q ${hx + B.headRx + 40} ${hy - 168} ${hx + B.headRx + 10} ${hy - 100} Z`} fill="#fbf9f3" stroke={OUTLINE} strokeWidth={5} />
                <path d={`M ${hx - 96} ${hy - 148} Q ${hx - 10} ${hy - 176} ${hx + 70} ${hy - 164}`} stroke="#d9d5ca" strokeWidth={6} fill="none" strokeLinecap="round" />
                <path d={`M ${hx - B.headRx - 4} ${hy - 104} Q ${hx} ${hy - 138} ${hx + B.headRx + 4} ${hy - 104} L ${hx + B.headRx + 2} ${hy - 72} Q ${hx} ${hy - 106} ${hx - B.headRx - 2} ${hy - 72} Z`} fill="#1b2236" stroke={OUTLINE} strokeWidth={5} />
                <path d={`M ${hx - B.headRx + 2} ${hy - 78} Q ${hx} ${hy - 112} ${hx + B.headRx - 2} ${hy - 78}`} stroke="#e8c14a" strokeWidth={6} fill="none" />
                <path d={`M ${hx - 92 + fx} ${hy - 86} Q ${hx + fx} ${hy - 46} ${hx + 92 + fx} ${hy - 86} Q ${hx + fx} ${hy - 104} ${hx - 92 + fx} ${hy - 86} Z`} fill="#0f1320" stroke={OUTLINE} strokeWidth={5} />
                <circle cx={hx + fx} cy={hy - 128} r={24} fill="#e8c14a" stroke={OUTLINE} strokeWidth={5} />
                <path d={`M ${hx + fx} ${hy - 142} l 0 27 M ${hx + fx - 8} ${hy - 135} l 16 0 M ${hx + fx - 12} ${hy - 124} q 2 11 12 11 q 10 0 12 -11`} stroke="#7a5a12" strokeWidth={4.5} fill="none" strokeLinecap="round" />
              </g>
            )}
            {D.extras?.headMirror && (
              <g>
                <path d={`M ${hx - B.headRx + 4} ${hy - 70} Q ${hx} ${hy - 104} ${hx + B.headRx - 4} ${hy - 70}`} stroke="#2b2d36" strokeWidth={12} fill="none" />
                <circle cx={hx + fx + 10} cy={hy - 96} r={34} fill="#d7e3ea" stroke={OUTLINE} strokeWidth={5} />
                <circle cx={hx + fx + 10} cy={hy - 96} r={10} fill="#2b2d36" />
                <path d={`M ${hx + fx - 8} ${hy - 114} q 10 -8 22 -4`} stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" />
              </g>
            )}
            {D.extras?.beret && (
              <g transform={`rotate(-12 ${hx} ${hy - 120})`}>
                <ellipse cx={hx + 10} cy={hy - 128} rx={128} ry={40} fill={D.extras.beret} stroke={OUTLINE} strokeWidth={5} />
                <rect x={hx + 4} y={hy - 182} width={10} height={20} rx={4} fill={D.extras.beret} stroke={OUTLINE} strokeWidth={4} />
              </g>
            )}

            {D.extras?.dizzy &&
              [0, 1, 2, 3].map((k) => {
                const a = S.t * 4.6 + (k * Math.PI) / 2;
                const near = Math.sin(a) > 0;
                return (
                  <g key={k} transform={`translate(${hx + Math.cos(a) * 128} ${hy - 196 + Math.sin(a) * 26}) scale(${near ? 0.95 : 0.66}) rotate(${S.t * 120 + k * 30})`} opacity={near ? 1 : 0.75}>
                    <path d="M 0 -28 L 8 -9 L 28 -8 L 12 5 L 18 25 L 0 13 L -18 25 L -12 5 L -28 -8 L -8 -9 Z" fill="#ffd400" stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
                  </g>
                );
              })}

            {/* sweat drops */}
            {F.sweat > 0.02 &&
              [0, 0.5].map((off, i) => {
                const tt = (sweatT + off) % 1;
                const x = hx + (i ? -1 : 1) * (B.headRx - 18);
                const y = hy - 70 + tt * 110;
                return (
                  <path
                    key={i}
                    d={`M ${x} ${y - 20} Q ${x + 14} ${y} ${x} ${y + 8} Q ${x - 14} ${y} ${x} ${y - 20} Z`}
                    fill="#8fd3ff"
                    stroke={OUTLINE}
                    strokeWidth={3}
                    opacity={F.sweat * (1 - tt * 0.6)}
                  />
                );
              })}
          </g>

          {frontArms}

          {/* stink lines: wavy, rising, looping */}
          {D.extras?.stink &&
            [-1, 0, 1].map((k) => {
              const ph = (stinkT + k * 0.33) % 1;
              const x = k * 120 + (k === 0 ? 150 : 0);
              const y = -560 - ph * 260;
              return (
                <path
                  key={k}
                  d={`M ${x} ${y} q 18 -20 0 -40 q -18 -20 0 -40 q 18 -20 0 -40`}
                  stroke="#8fbf4a"
                  strokeWidth={8}
                  fill="none"
                  strokeLinecap="round"
                  opacity={0.75 * Math.sin(Math.PI * ph)}
                />
              );
            })}
        </g>
      </g>
    </g>
  );
};
