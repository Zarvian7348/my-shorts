import React from 'react';
import {BODY, CharacterDesign, OUTLINE} from './designs';
import {FaceParams, HandShape, Pose, hash01, solveIK} from './library';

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
  bob: number; // px vertical offset (jumps, talk bob)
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

const Hand: React.FC<{shape: HandShape; skin: string; shade: string; side: 1 | -1}> = ({shape, skin, shade, side}) => {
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
        {palm}
        {finger(side * 22, 22, side * 26, 74, 14, 'th')}
        <path d="M -14 18 L 10 18 M -14 30 L 10 30" stroke={shade} strokeWidth={3} />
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

// ---------- the rig ----------
export const Character: React.FC<{design: CharacterDesign; state: RigState; uid: string}> = ({design: D, state: S, uid}) => {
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
    const {elbow, hand} = solveIK(s.x, s.y, tgt.x + w.x, tgt.y + w.y + breathY, UPPER, LOWER, side === 'L' ? -1 : 1);
    const ang = (Math.atan2(hand.y - elbow.y, hand.x - elbow.x) * 180) / Math.PI - 90;
    const upper = `M ${s.x} ${s.y} L ${elbow.x} ${elbow.y}`;
    const fore = `M ${elbow.x} ${elbow.y} L ${hand.x} ${hand.y}`;
    const sleeveEnd = {x: s.x + (elbow.x - s.x) * 0.62, y: s.y + (elbow.y - s.y) * 0.62};
    return (
      <g key={side}>
        {longSleeve ? (
          <>
            <Capsule d={`${upper} L ${hand.x} ${hand.y}`} w={50} color={D.top.color} />
            <path d={fore} stroke={D.top.shade} strokeWidth={10} strokeLinecap="round" opacity={0.35} />
            {/* cuff */}
            <circle
              cx={elbow.x + (hand.x - elbow.x) * 0.86}
              cy={elbow.y + (hand.y - elbow.y) * 0.86}
              r={24}
              fill={D.top.accent ?? D.top.shade}
              stroke={OUTLINE}
              strokeWidth={5}
            />
          </>
        ) : (
          <>
            <Capsule d={`${upper} L ${hand.x} ${hand.y}`} w={D.body === 'muscular' ? 52 : 40} color={D.skin} />
            {D.body === 'muscular' && (
              <>
                <circle cx={s.x + (elbow.x - s.x) * 0.55} cy={s.y + (elbow.y - s.y) * 0.55} r={38} fill={D.skin} stroke={OUTLINE} strokeWidth={5} />
                <path
                  d={`M ${s.x + (elbow.x - s.x) * 0.35} ${s.y + (elbow.y - s.y) * 0.35} Q ${s.x + (elbow.x - s.x) * 0.55 + 14} ${s.y + (elbow.y - s.y) * 0.55} ${s.x + (elbow.x - s.x) * 0.75} ${s.y + (elbow.y - s.y) * 0.75}`}
                  stroke={D.skinShade}
                  strokeWidth={5}
                  fill="none"
                />
              </>
            )}
            {D.top.style !== 'tank' && <Capsule d={`M ${s.x} ${s.y} L ${sleeveEnd.x} ${sleeveEnd.y}`} w={56} color={D.top.color} />}
            {D.top.style === 'stripes' && (
              <path d={`M ${s.x} ${s.y} L ${sleeveEnd.x} ${sleeveEnd.y}`} stroke={D.top.accent} strokeWidth={56} strokeDasharray="10 14" opacity={0.85} />
            )}
          </>
        )}
        <g transform={`translate(${hand.x} ${hand.y}) rotate(${ang})`}>
          <Hand shape={tgt.hand} skin={D.skin} shade={D.skinShade} side={side === 'L' ? 1 : -1} />
        </g>
      </g>
    );
  };
  const backArms = (['L', 'R'] as const).filter((s) => !P[s].front).map(arm);
  const frontArms = (['L', 'R'] as const).filter((s) => P[s].front).map(arm);

  // ----- torso -----
  const sw = B.sw;
  const ww = B.ww;
  const hw = B.hw;
  const torso = `M ${-sw} ${top + 34} Q ${-sw} ${top} ${-sw + 44} ${top} L ${sw - 44} ${top} Q ${sw} ${top} ${sw} ${top + 34}
    C ${sw + (ww - sw) * 1.4} -480 ${ww + 4} -370 ${hw} -292 L ${-hw} -292 C ${-ww - 4} -370 ${-sw - (ww - sw) * 1.4} -480 ${-sw} ${top + 34} Z`;

  // ----- head geometry -----
  const hx = 0;
  const hy = -752;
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
      <g transform={`rotate(${-side * F.browAngle} ${bx} ${by})`}>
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
        <clipPath id={g('torso')}>
          <path d={torso} />
        </clipPath>
        <clipPath id={g('mouth')}>
          <path d={mouthPath} transform={`translate(${hx + fx} ${mouthY})`} />
        </clipPath>
      </defs>

      {/* ground shadow */}
      <ellipse cx={0} cy={-6} rx={150 - S.bob * 0.6} ry={22} fill="#000" opacity={0.18} />

      <g transform={`rotate(${P.lean + S.sway} 0 0)`}>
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
        </g>

        <g transform={`translate(0 ${S.bob}) scale(1 ${S.squash})`} style={{transformOrigin: '0px 0px'}}>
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
              {D.extras?.abs && (
                <g stroke={D.top.shade} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.95}>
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
            {D.top.style !== 'hoodie' && D.top.style !== 'blazer' && (
              <path d={`M -44 ${top + 2} Q 0 ${top + 36} 44 ${top + 2}`} stroke={OUTLINE} strokeWidth={5} fill={D.skin} />
            )}
            {D.top.style === 'tank' && (
              <>
                <path d={`M -58 ${top + 2} Q 0 ${top + 80} 58 ${top + 2} Z`} fill={D.skin} stroke={OUTLINE} strokeWidth={5} />
                {[-1, 1].map((sd) => (
                  <path key={sd} d={`M ${sd * (sw - 6)} ${top + 30} Q ${sd * (sw - 40)} ${top + 90} ${sd * (sw - 10)} ${top + 150}`} stroke={D.top.shade} strokeWidth={8} fill="none" />
                ))}
              </>
            )}
            {D.extras?.whistle && (
              <g>
                <path d={`M -34 ${top + 4} L 0 ${top + 110} L 34 ${top + 4}`} stroke="#222" strokeWidth={4} fill="none" />
                <rect x={-20} y={top + 104} width={40} height={24} rx={10} fill="#c9ced6" stroke={OUTLINE} strokeWidth={4} />
              </g>
            )}
            {D.extras?.chain && <path d={`M -40 ${top + 6} Q 0 ${top + 70} 40 ${top + 6}`} stroke="#e8c14a" strokeWidth={7} fill="none" />}
          </g>

          {backArms}

          {/* neck + head */}
          <g transform={`rotate(${headTilt} 0 -600)`}>
            <rect x={-30} y={-650} width={60} height={70} fill={D.skinShade} stroke={OUTLINE} strokeWidth={5} />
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
            {/* nose */}
            <path
              d={`M ${hx + fx * 1.3 - 4} ${hy + 14} Q ${hx + fx * 1.3 + 16} ${hy + 40} ${hx + fx * 1.3 - 6} ${hy + 46}`}
              stroke={D.skinShade}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
            />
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
                  <line key={dx} x1={hx + fx + dx} y1={mouthY + topC - 10} x2={hx + fx + dx} y2={mouthY + topC + 12 + mOpen * 4} stroke={D.teeth ? '#b39a2c' : '#d8d8d8'} strokeWidth={2.5} />
                ))}
                <ellipse cx={hx + fx} cy={mouthY + botC * 0.78} rx={mW * 0.65} ry={18} fill="#e46b7c" />
              </g>
            )}

            {D.extras?.teethGlow && mOpen >= 0.06 && (
              <g>
                <ellipse cx={hx + fx} cy={mouthY + 6} rx={mW + 60} ry={46 + mOpen * 30} fill="#fffbe0" opacity={0.35 + 0.2 * Math.sin(S.t * 9)} />
                {[-1, 1].map((sd, i) => (
                  <g key={sd} transform={`translate(${hx + fx + sd * (mW + 22)} ${mouthY - 22 + i * 30}) scale(${0.5 + 0.4 * Math.abs(Math.sin(S.t * 5 + i))}) rotate(${S.t * 90})`}>
                    <path d="M 0 -26 L 6 -6 L 26 0 L 6 6 L 0 26 L -6 6 L -26 0 L -6 -6 Z" fill="#ffffff" stroke={OUTLINE} strokeWidth={3} />
                  </g>
                ))}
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

            <g transform={`rotate(${S.hairLag} ${hx} ${hy - 100})`}>{hairFront()}</g>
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
