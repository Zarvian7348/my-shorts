import React from 'react';
import {OUTLINE} from '../rig/designs';
import {clamp01, easeInOut, easeOutBack, hash01} from '../rig/library';
import {CarSide, CarState, Rocket, Since} from './Car';

// Mike's house, from "there's a car in it" to a mansion (that he built upside down, then flipped with rockets).
// Origin of every prop here: on the ground, in the middle.
export type HouseState = {
  upside?: boolean; // built with the tablet the wrong way round: it stands on its roof
  flip?: boolean; // the rockets light: up, over, and down the right way up (lands FLIP_LAND seconds later)
  lit?: boolean; // lights on, room by room
  // shared with the car: `rockets` (2 = strapped to the sides), `door` (false = falls off)
};
type State = HouseState & Pick<CarState, 'rockets' | 'door'>;

const O = {stroke: OUTLINE, strokeWidth: 6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
const STAR = 'M 0 -26 L 6 -6 L 26 0 L 6 6 L 0 26 L -6 6 L -26 0 L -6 -6 Z';
const none: Since = () => 999;

// ---------- the flip ----------
const LIFT = 0.55; // the rockets strain...
const AIR = 1.6; // ...then one and a half turns
export const FLIP_LAND = LIFT + AIR;
const flipAt = (s: number) => {
  if (s < LIFT) return {y: -52 * easeInOut(s / LIFT), rot: 180 + Math.sin(s * 70) * 1.3 * (s / LIFT), sy: 1};
  if (s < FLIP_LAND) {
    const p = (s - LIFT) / AIR;
    return {y: -52 * (1 - p) - 1240 * p * (1 - p), rot: 180 + 540 * (0.5 - 0.5 * Math.cos(Math.PI * p)), sy: 1};
  }
  const d = s - FLIP_LAND;
  return {y: 0, rot: 0, sy: 1 - 0.17 * Math.exp(-d * 8) * Math.cos(d * 21)};
};

// ---------- mansion parts ----------
const Falling: React.FC<{kind: number; h: number; s: number}> = ({kind, h, s}) => {
  // whatever wasn't nailed down goes past the window
  const y = -40 + 640 * s * s;
  if (s < 0 || y > h + 50) return null;
  return (
    <g transform={`translate(31 ${y}) rotate(${s * 260 * (kind % 2 ? 1 : -1) + kind * 40})`} fill="#7a4a35" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round">
      {kind % 3 === 0 && <path d="M -26 -4 Q -26 -18 -14 -18 H 14 Q 26 -18 26 -4 V 14 H -26 Z M -16 14 v 8 M 16 14 v 8" fill="#d6282f" />}
      {kind % 3 === 1 && <path d="M -16 -24 H 16 L 10 -2 H -10 Z M 0 -2 V 24 M -12 24 H 12" fill="#ffd400" />}
      {kind % 3 === 2 && <path d="M -14 -26 H 10 V -8 H 18 Q 18 14 0 16 L 4 26 H -12 L -10 12 Q -16 0 -14 -26 Z" fill="#ffffff" />}
    </g>
  );
};

const Win: React.FC<{x: number; y: number; h?: number; k: number; lit: number; box?: boolean; crashS: number; uid: string}> = ({x, y, h = 108, k, lit, box, crashS, uid}) => {
  const id = `${uid}-w${k}`;
  return (
    <g transform={`translate(${x - 31} ${y})`}>
      {lit > 0 && <ellipse cx={31} cy={h / 2} rx={74} ry={92} fill="#ffe08a" opacity={0.34 * lit} />}
      <clipPath id={id}><rect width={62} height={h} rx={5} /></clipPath>
      {/* shutters */}
      {[-24, 64].map((sx) => (
        <g key={sx}>
          <rect x={sx} y={-3} width={22} height={h + 6} rx={3} fill="#1fa7a0" {...O} strokeWidth={5} />
          <path d={Array.from({length: 5}).map((_, i) => `M ${sx + 5} ${14 + i * ((h - 24) / 4)} h 12`).join(' ')} stroke="#15756f" strokeWidth={4} strokeLinecap="round" />
        </g>
      ))}
      <rect width={62} height={h} rx={5} fill="#8fd0ff" />
      <rect width={62} height={h} rx={5} fill="#ffdf7e" opacity={lit} />
      <g clipPath={`url(#${id})`}>
        <path d={`M -4 ${h * 0.62} L 40 -6 M 14 ${h * 0.8} L 66 ${h * 0.1}`} stroke="#ffffff" strokeWidth={9} opacity={0.5 * (1 - 0.6 * lit)} />
        <Falling kind={k} h={h} s={crashS - hash01(k, 6) * 0.5} />
      </g>
      <path d={`M 31 0 V ${h} M 0 ${h / 2} H 62`} stroke="#ffffff" strokeWidth={6} />
      <rect width={62} height={h} rx={5} fill="none" stroke="#ffffff" strokeWidth={9} />
      <rect x={-5} y={-5} width={72} height={h + 10} rx={6} fill="none" {...O} strokeWidth={5} />
      {box && (
        <g>
          {[-2, 12, 26, 40, 54, 66].map((fx, i) => <circle key={fx} cx={fx} cy={h + 3 - (i % 2) * 7} r={10} fill={['#ff5a7a', '#ffd400', '#ff8a3c'][i % 3]} {...O} strokeWidth={3.5} />)}
          <rect x={-12} y={h + 6} width={86} height={20} rx={5} fill="#a8692f" {...O} strokeWidth={5} />
        </g>
      )}
      {!box && <rect x={-12} y={h + 2} width={86} height={13} rx={4} fill="#ffffff" {...O} strokeWidth={5} />}
    </g>
  );
};

const Column: React.FC<{x: number}> = ({x}) => (
  <g>
    <rect x={x - 16} y={-430} width={32} height={392} fill="#ffffff" {...O} strokeWidth={5} />
    <path d={`M ${x + 8} -424 V -44`} stroke="#d5dbe6" strokeWidth={11} />
    <path d={`M ${x - 7} -424 V -44`} stroke="#eef1f6" strokeWidth={4} />
    <rect x={x - 23} y={-446} width={46} height={24} rx={5} fill="#f3cf57" {...O} strokeWidth={5} />
    <rect x={x - 23} y={-56} width={46} height={24} rx={5} fill="#f3cf57" {...O} strokeWidth={5} />
  </g>
);

/** The house itself, drawn the right way up: 864 wide, ridge at y=-622, flagpole to -800. */
const MansionBody: React.FC<{S: State; since: Since; t: number; uid: string; landed: number}> = ({S, since, t, uid, landed}) => {
  const id = (n: string) => `${uid}-${n}`;
  const on = (k: number) => (S.lit ? clamp01((since('lit') - k * 0.055) / 0.06) : 0);
  const crashS = S.flip ? landed - 0.12 : -1;
  const open = S.door === false;
  const ds = since('door');
  const tip = open ? (ds > 3 ? 1 : clamp01(ds / 0.32)) : 0;
  const doorRot = 88 * tip * tip - (open && ds > 0.32 && ds < 0.62 ? 13 * Math.sin(((ds - 0.32) / 0.3) * Math.PI) : 0);
  const wave = (k: number) => Math.sin(t * 5 + k) * 7;
  return (
    <g>
      <defs>
        <linearGradient id={id('wall')} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff6e2" />
          <stop offset="0.6" stopColor="#ffeecb" />
          <stop offset="1" stopColor="#ecd2a0" />
        </linearGradient>
        <linearGradient id={id('roof')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#e9694a" />
          <stop offset="1" stopColor="#c2452f" />
        </linearGradient>
        <clipPath id={id('tiles')}><path d="M -432 -440 L -322 -610 L 322 -610 L 432 -440 Z" /></clipPath>
      </defs>
      {/* flag */}
      <path d="M 0 -606 V -796" stroke={OUTLINE} strokeWidth={15} strokeLinecap="round" />
      <path d="M 0 -606 V -796" stroke="#f3cf57" strokeWidth={7} strokeLinecap="round" />
      <path d={`M 5 -792 Q 48 ${-806 + wave(0)} 84 ${-790 + wave(1)} T 158 ${-786 + wave(2)} L 158 ${-712 + wave(2)} Q 122 ${-700 + wave(1.4)} 84 ${-714 + wave(1)} T 5 -712 Z`} fill="#7a4bff" {...O} />
      <text x={78} y={-732 + wave(1) * 0.8} textAnchor="middle" fontFamily="Anton" fontSize={54} fill="#ffd400">M</text>
      {/* chimneys */}
      {[-262, 262].map((x) => (
        <g key={x}>
          <rect x={x - 32} y={-704} width={64} height={160} fill="#c4664a" {...O} />
          <path d={`M ${x - 30} -664 h 60 M ${x - 30} -628 h 60 M ${x - 30} -592 h 60 M ${x} -700 v 36 M ${x - 14} -664 v 36 M ${x + 14} -628 v 36`} stroke="#8f4330" strokeWidth={4} />
          <rect x={x - 41} y={-722} width={82} height={26} rx={5} fill="#e9ded0" {...O} />
        </g>
      ))}
      {/* walls */}
      <rect x={-390} y={-444} width={780} height={412} fill={`url(#${id('wall')})`} {...O} strokeWidth={7} />
      {[-1, 1].map((sd) => (
        <g key={sd} fill="#ffffff" stroke={OUTLINE} strokeWidth={4}>
          {Array.from({length: 9}).map((_, i) => <rect key={i} x={sd * 390 - (sd > 0 ? (i % 2 ? 24 : 34) : 0)} y={-438 + i * 44} width={i % 2 ? 24 : 34} height={40} rx={3} />)}
        </g>
      ))}
      <rect x={-396} y={-250} width={792} height={18} fill="#ffffff" {...O} strokeWidth={5} />
      {/* roof */}
      <path d="M -432 -440 L -322 -610 L 322 -610 L 432 -440 Z" fill={`url(#${id('roof')})`} {...O} strokeWidth={7} />
      <g clipPath={`url(#${id('tiles')})`} stroke="#a53723" strokeWidth={5} fill="none" opacity={0.8}>
        {[0, 1, 2, 3].map((r) => (
          <path key={r} d={Array.from({length: 24}).map((_, i) => `M ${-456 + i * 40 + (r % 2) * 20} ${-604 + r * 42} q 20 26 40 0`).join(' ')} />
        ))}
      </g>
      <rect x={-336} y={-624} width={672} height={24} rx={11} fill="#ffb199" {...O} />
      {/* dormers */}
      {[-262, 262].map((x, i) => (
        <g key={x}>
          <path d={`M ${x - 62} -486 L ${x} -566 L ${x + 62} -486 Z`} fill="#c2452f" {...O} />
          <rect x={x - 44} y={-502} width={88} height={62} fill="#fff6e2" {...O} strokeWidth={5} />
          <circle cx={x} cy={-474} r={22} fill="#8fd0ff" stroke="#ffffff" strokeWidth={8} />
          <circle cx={x} cy={-474} r={22} fill="#ffdf7e" opacity={on(9 + i)} />
          <path d={`M ${x} -496 v 44 M ${x - 22} -474 h 44`} stroke="#ffffff" strokeWidth={5} />
          <circle cx={x} cy={-474} r={27} fill="none" {...O} strokeWidth={4} />
        </g>
      ))}
      <rect x={-416} y={-458} width={832} height={26} rx={6} fill="#ffffff" {...O} />
      {/* windows */}
      {[-326, -224, 224, 326].map((x, i) => (
        <g key={x}>
          <Win x={x} y={-396} h={112} k={i} lit={on(i)} crashS={crashS} uid={uid} />
          <Win x={x} y={-206} h={108} k={i + 4} lit={on(i + 4)} box crashS={crashS} uid={uid} />
        </g>
      ))}
      {/* foundation */}
      <rect x={-408} y={-42} width={816} height={42} rx={6} fill="#c9ced8" {...O} strokeWidth={7} />
      <path d="M -300 -40 V -2 M -200 -40 V -2 M 200 -40 V -2 M 300 -40 V -2 M -400 -21 H 400" stroke="#9aa1ae" strokeWidth={4} />
      {/* grand entrance */}
      <rect x={-164} y={-446} width={328} height={410} fill="#fffaf0" {...O} strokeWidth={5} />
      <path d="M -46 -262 V -372 Q -46 -416 0 -416 Q 46 -416 46 -372 V -262 Z" fill="#8fd0ff" {...O} />
      <path d="M -46 -262 V -372 Q -46 -416 0 -416 Q 46 -416 46 -372 V -262 Z" fill="#ffdf7e" opacity={on(8)} />
      <path d="M 0 -414 V -262 M -46 -340 H 46" stroke="#ffffff" strokeWidth={6} />
      {/* doorway, and the doors */}
      <path d="M -60 -40 V -196 Q -60 -240 0 -240 Q 60 -240 60 -196 V -40 Z" fill={open ? '#2a1f3f' : '#7a4bff'} {...O} strokeWidth={7} />
      {open && <path d="M -54 -44 V -194 Q -54 -234 0 -234 Q 54 -234 54 -194 V -44 Z" fill="#ffd36b" opacity={0.25 + 0.6 * on(8)} />}
      {open && (
        <g>
          <path d="M -54 -88 H 54 V -44 H -54 Z" fill="#8a5528" opacity={0.75} />
          <path d="M -16 -88 H 16 L 30 -44 H -30 Z" fill="#d6282f" stroke="#f3cf57" strokeWidth={4} />
          <path d="M 0 -234 V -196 M -24 -190 Q 0 -168 24 -190" stroke="#8a6414" strokeWidth={5} fill="none" strokeLinecap="round" />
          {[-24, 0, 24].map((x) => <circle key={x} cx={x} cy={x ? -196 : -186} r={7} fill="#fffbe0" />)}
        </g>
      )}
      {/* left leaf stays on */}
      <path d={open ? 'M -58 -42 V -194 Q -56 -222 -38 -230 L -34 -206 V -52 Z' : 'M -57 -42 V -196 Q -57 -236 -3 -237 V -42 Z'} fill="#6a31ee" {...O} strokeWidth={5} />
      {!open && <path d="M -46 -60 V -122 H -16 V -60 Z M -46 -140 V -192 Q -44 -214 -16 -218 V -140 Z" fill="none" stroke="#a98bff" strokeWidth={5} />}
      {/* the other one is a door that Mike hung */}
      <g transform={`translate(57 -40) rotate(${doorRot}) translate(-57 40)`}>
        <path d="M 57 -42 V -196 Q 57 -236 3 -237 V -42 Z" fill="#6a31ee" {...O} strokeWidth={5} />
        <path d="M 46 -60 V -122 H 16 V -60 Z M 46 -140 V -192 Q 44 -214 16 -218 V -140 Z" fill="none" stroke="#a98bff" strokeWidth={5} />
        <circle cx={13} cy={-130} r={8} fill="#f3cf57" {...O} strokeWidth={4} />
      </g>
      {!open && <circle cx={-13} cy={-130} r={8} fill="#f3cf57" {...O} strokeWidth={4} />}
      {open && ds > 0.3 && ds < 0.85 && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={80 + i * 40} cy={-34 - 26 * (ds - 0.3)} r={20 + 46 * (ds - 0.3)} fill="#e3dccf" opacity={0.9 * (1 - (ds - 0.3) / 0.55)} />)}
      {[-138, -84, 84, 138].map((x) => <Column key={x} x={x} />)}
      {/* balcony */}
      <rect x={-112} y={-266} width={224} height={22} rx={5} fill="#ffffff" {...O} />
      <path d={Array.from({length: 9}).map((_, i) => `M ${-96 + i * 24} -266 V -306`).join(' ')} stroke={OUTLINE} strokeWidth={13} />
      <path d={Array.from({length: 9}).map((_, i) => `M ${-96 + i * 24} -266 V -306`).join(' ')} stroke="#f3cf57" strokeWidth={6} />
      <rect x={-114} y={-318} width={228} height={16} rx={7} fill="#f3cf57" {...O} strokeWidth={5} />
      {/* pediment with the family crest: M for Mike */}
      <path d="M -206 -442 L 0 -582 L 206 -442 Z" fill="#ffffff" {...O} strokeWidth={7} />
      <path d="M -146 -456 L 0 -554 L 146 -456 Z" fill="#ffeecb" stroke="#d9c39a" strokeWidth={5} strokeLinejoin="round" />
      <circle cx={0} cy={-490} r={35} fill="#f3cf57" {...O} strokeWidth={6} />
      <text x={0} y={-473} textAnchor="middle" fontFamily="Anton" fontSize={46} fill="#6a31ee">M</text>
      {/* steps */}
      <path d="M -122 0 H 122 V -14 H 104 V -28 H 86 V -40 H -86 V -28 H -104 V -14 H -122 Z" fill="#e7ebf2" {...O} />
      <path d="M -104 -14 H 104 M -86 -28 H 86" stroke="#aab1be" strokeWidth={4} />
      {/* door lamps */}
      {[-106, 106].map((x) => (
        <g key={x}>
          {S.lit && <circle cx={x} cy={-176} r={48} fill="#ffe08a" opacity={0.4 * on(8)} />}
          <rect x={x - 9} y={-194} width={18} height={34} rx={5} fill={S.lit ? '#fff3b8' : '#dfe6ee'} {...O} strokeWidth={4} />
          <path d={`M ${x - 13} -194 L ${x} -210 L ${x + 13} -194 Z`} fill="#2b2f3a" {...O} strokeWidth={4} />
        </g>
      ))}
    </g>
  );
};

/** Two of Tony's rockets and some straps. Noses toward the foundations, because that's "up" right now. */
const Boosters: React.FC<{burn: boolean; t: number; off: number}> = ({burn, t, off}) => (
  <g>
    {off <= 0 &&
      [-352, -148].map((y) => (
        <g key={y}>
          <path d={`M -452 ${y} H 452`} stroke={OUTLINE} strokeWidth={26} />
          <path d={`M -452 ${y} H 452`} stroke="#ffb01f" strokeWidth={15} />
          <path d={`M -452 ${y} H 452`} stroke="#2b2f3a" strokeWidth={15} strokeDasharray="18 30" />
        </g>
      ))}
    {[-1, 1].map((sd, k) => (
      <g key={sd} opacity={1 - clamp01((off - 0.45) / 0.25)} transform={off > 0 ? `translate(${sd * 330 * off} ${-420 * off + 1500 * off * off}) rotate(${sd * 300 * off} ${sd * 446} -260)` : ''}>
        <g transform={`translate(${sd * 446} -268) rotate(90) translate(66 0) scale(1.04)`}>
          <Rocket y={0} burn={burn} t={t} k={k} />
        </g>
      </g>
    ))}
  </g>
);

const Dust: React.FC<{s: number; w?: number}> = ({s, w = 430}) =>
  s < 0 || s > 1.1 ? null : (
    <g>
      {Array.from({length: 22}).map((_, i) => {
        const p = clamp01(s / (0.65 + 0.45 * hash01(i, 21)));
        const sd = i % 2 ? 1 : -1;
        const x = sd * (w * (0.35 + 0.65 * hash01(i, 23)) + 190 * (1 - Math.pow(1 - p, 3)));
        return <circle key={i} cx={x} cy={-10 - p * (60 + 110 * hash01(i, 25))} r={44 + 78 * p} fill={i % 3 ? '#e6dccb' : '#d3c6b0'} opacity={0.95 * Math.pow(1 - p, 1.2)} />;
      })}
    </g>
  );

export const Mansion: React.FC<{state: State; since?: Since; t: number; uid: string}> = ({state: S, since = none, t, uid}) => {
  const s = S.flip ? since('flip') : -1;
  const landed = S.flip ? s - FLIP_LAND : -1;
  const m = S.flip ? flipAt(s) : {y: 0, rot: S.upside ? 180 : 0, sy: 1};
  // the chimneys and the flag come up out of the lawn as it rises, instead of appearing all at once
  const buried = S.flip ? s < LIFT + 0.15 * AIR : !!S.upside;
  const c = -311; // turns about its own middle
  const falling = S.flip ? clamp01(s / 0.55) : 0;
  return (
    <g>
      <ellipse cx={0} cy={4} rx={440 + m.y * 0.25} ry={30 + m.y * 0.02} fill="#1d3b22" opacity={0.28} />
      {/* on its roof, the chimneys and the flag are somewhere under the lawn */}
      {buried && <clipPath id={`${uid}-ground`}><rect x={-700} y={-1200} width={1400} height={1204} /></clipPath>}
      <g clipPath={buried ? `url(#${uid}-ground)` : undefined}>
        <g transform={`translate(0 ${m.y}) scale(${2 - m.sy} ${m.sy}) rotate(${m.rot} 0 ${c})`}>
          <MansionBody S={S} since={since} t={t} uid={uid} landed={landed} />
          {(S.rockets ?? 0) > 0 && landed < 0.7 && <Boosters burn={!!S.flip && landed < 0} t={t} off={S.flip ? landed : 0} />}
        </g>
      </g>
      {S.upside && (
        <g opacity={S.flip ? 1 - clamp01((s - 0.4) / 0.4) : 1}>
          {/* dirt it ploughed up */}
          <path d="M -378 14 Q -360 -24 -318 -10 Q -292 -40 -250 -14 Q -196 -30 -160 -4 Q -90 -26 -30 -6 Q 40 -30 96 -4 Q 150 -34 204 -10 Q 250 -40 300 -12 Q 350 -28 378 14 Z" fill="#7b5433" {...O} strokeWidth={5} />
          {[-340, -214, -96, 40, 172, 296, 350].map((x, i) => <path key={x} d={`M ${x} 10 q -10 -26 -20 -34 M ${x} 10 q 0 -30 ${i % 2 ? 6 : -4} -42 M ${x} 10 q 12 -22 24 -30`} stroke="#4f9c4b" strokeWidth={8} fill="none" strokeLinecap="round" />)}
          {/* the only way in */}
          <g transform={`rotate(${95 * falling * falling} 96 20)`}>
            <path d="M 34 24 L 22 -424 M 108 24 L 84 -428" stroke={OUTLINE} strokeWidth={19} strokeLinecap="round" />
            <path d={Array.from({length: 9}).map((_, i) => `M ${33 - i * 1.3} ${-22 - i * 46} L ${106 - i * 2.6} ${-22 - i * 46}`).join(' ')} stroke={OUTLINE} strokeWidth={17} />
            <path d="M 34 24 L 22 -424 M 108 24 L 84 -428" stroke="#e0a052" strokeWidth={9} strokeLinecap="round" />
            <path d={Array.from({length: 9}).map((_, i) => `M ${33 - i * 1.3} ${-22 - i * 46} L ${106 - i * 2.6} ${-22 - i * 46}`).join(' ')} stroke="#f0bd80" strokeWidth={8} />
          </g>
        </g>
      )}
      {S.flip && <Dust s={landed} />}
      {S.flip && s < 0.9 && <Dust s={s * 0.8} w={300} />}
      {/* it really is a mansion */}
      {S.lit &&
        [[-352, -470, 0], [330, -596, 1.1], [150, -300, 2.2], [-180, -606, 3.1], [398, -240, 4]].map(([x, y, k]) => (
          <g key={x} opacity={clamp01(since('lit') / 0.3)} transform={`translate(${x} ${y}) scale(${1.25 * Math.pow(Math.abs(Math.sin(t * 2.1 + k)), 3)}) rotate(${t * 40})`}>
            <path d={STAR} fill="#ffffff" stroke="#ffc93c" strokeWidth={4} strokeLinejoin="round" />
          </g>
        ))}
    </g>
  );
};

// ---------- before: the place as Part 8 left it ----------
export const Shack: React.FC<{t: number; uid: string}> = ({t, uid}) => (
  <g>
    <ellipse cx={60} cy={6} rx={400} ry={26} fill="#1d3b22" opacity={0.25} />
    <g transform="translate(-190 8) scale(0.5)">
      <CarSide state={{flames: true, rims: true, neon: true, spoiler: true, rockets: 2, blower: true, teeth: true}} since={none} t={t} uid={`${uid}-car`} />
    </g>
    {/* leaning chimney */}
    <g transform="rotate(9 250 -330)">
      <rect x={226} y={-430} width={52} height={110} fill="#a9573f" {...O} />
      <path d="M 228 -398 h 48 M 228 -366 h 48 M 252 -428 v 30" stroke="#74382a" strokeWidth={4} />
    </g>
    {[0, 1, 2].map((i) => {
      const p = (t * 0.5 + i / 3) % 1;
      return <circle key={i} cx={262 + Math.sin(p * 6 + i) * 16 + p * 34} cy={-450 - p * 150} r={14 + p * 30} fill="#8d929c" opacity={0.55 * (1 - p)} />;
    })}
    <path d="M -86 4 L -72 -246 L 356 -262 L 372 4 Z" fill="#b3bf9d" {...O} strokeWidth={7} />
    <path d="M -78 -196 L 360 -208 M -82 -142 L 364 -152 M -84 -88 L 367 -96 M -86 -36 L 370 -42" stroke="#93a07c" strokeWidth={5} />
    <path d="M 196 -196 q 26 -14 44 4 q 12 26 -10 40 q -40 6 -44 -20 Z M 318 -84 q 20 -10 32 6 q 6 20 -14 28 q -24 -4 -18 -34 Z" fill="#8a9672" opacity={0.8} />
    {/* where the car went in */}
    <path d="M -92 4 L -78 -40 L -96 -78 L -70 -112 L -90 -156 L -58 -186 L -44 -150 L -22 -168 L -30 -110 L -6 -78 L -34 -44 L -14 4 Z" fill="#2b2433" {...O} strokeWidth={6} />
    {[[-84, -22, 12], [-80, -96, -18], [-74, -168, 10], [-22, -140, 26], [-14, -58, -12]].map(([x, y, a]) => <rect key={`${x}${y}`} x={x - 24} y={y - 10} width={48} height={20} rx={3} fill="#c4664a" {...O} strokeWidth={4} transform={`rotate(${a} ${x} ${y})`} />)}
    {/* boarded window */}
    <rect x={42} y={-184} width={104} height={86} fill="#39455e" {...O} />
    <path d="M 60 -170 l 26 24 l -14 10 l 30 26" stroke="#aebad2" strokeWidth={4} fill="none" />
    {[-14, 16].map((a, i) => <rect key={a} x={22} y={-160 + i * 26} width={144} height={22} rx={3} fill="#c99a62" {...O} strokeWidth={5} transform={`rotate(${a} 94 -140)`} />)}
    {/* door, technically */}
    <g transform="rotate(-5 236 0)">
      <rect x={196} y={-168} width={82} height={172} rx={3} fill="#8a5a4a" {...O} />
      <circle cx={264} cy={-82} r={7} fill="#f3cf57" {...O} strokeWidth={3} />
      <g transform="rotate(11 236 -130)">
        <rect x={204} y={-150} width={66} height={36} rx={4} fill="#ffffff" {...O} strokeWidth={4} />
        <text x={237} y={-124} textAnchor="middle" fontFamily="Anton" fontSize={22} fill="#d6282f">OUCH</text>
      </g>
    </g>
    {/* roof, mostly */}
    <path d="M -124 -232 L -14 -370 Q 130 -340 292 -386 L 408 -252 Q 140 -222 -124 -232 Z" fill="#8f5b49" {...O} strokeWidth={7} />
    <path d="M -76 -270 Q 130 -262 366 -292 M -40 -318 Q 130 -304 326 -338" stroke="#6b3f31" strokeWidth={5} fill="none" />
    <path d="M 76 -318 l 44 -8 l 16 32 l -30 18 l -36 -10 Z" fill="#241d2c" {...O} strokeWidth={5} />
    <rect x={150} y={-344} width={98} height={26} fill="#c99a62" {...O} strokeWidth={5} transform="rotate(-16 200 -330)" />
    <rect x={-40} y={-300} width={70} height={52} fill="#5f7393" {...O} strokeWidth={5} transform="rotate(8 0 -274)" />
    {/* bent aerial */}
    <path d="M 30 -364 L 38 -444 L 66 -474 M 14 -432 L 74 -446 M 24 -410 L 62 -418" stroke={OUTLINE} strokeWidth={6} fill="none" strokeLinecap="round" />
  </g>
);

// ---------- during: five days of tutorials ----------
const TOOLS: React.FC<{k: number}> = ({k}) => (
  <g {...O} strokeWidth={6}>
    {k === 0 && (
      <>
        <path d="M 0 90 V -60" stroke={OUTLINE} strokeWidth={30} />
        <path d="M 0 90 V -60" stroke="#d1914f" strokeWidth={18} />
        <path d="M -70 -96 H 40 Q 84 -92 92 -58 Q 66 -70 40 -52 H -70 Z" fill="#b9c1cc" />
      </>
    )}
    {k === 1 && (
      <>
        <path d="M -120 6 L 110 -34 L 116 26 L -112 42 Z" fill="#d6dde6" />
        <path d="M -112 42 l 14 14 l 14 -16 l 14 15 l 14 -17 l 14 15 l 14 -17 l 14 15 l 14 -17 l 14 15 l 14 -17 l 14 15 l 14 -17 l 14 15 l 14 -17 l 14 14 l 12 -16" fill="#d6dde6" strokeWidth={4} />
        <path d="M 100 -44 Q 170 -60 176 -8 Q 174 40 116 36 Z M 122 -20 Q 150 -28 152 -4 Q 150 18 126 16 Z" fill="#d1914f" fillRule="evenodd" />
      </>
    )}
    {k === 2 && (
      <>
        <rect x={-150} y={-20} width={300} height={44} rx={4} fill="#e0a860" />
        <path d="M -130 -4 H 120 M -110 10 H 134" stroke="#b67c38" strokeWidth={4} />
      </>
    )}
    {k === 3 && (
      <>
        <path d="M 0 100 V 20 H 60 V -30" fill="none" stroke={OUTLINE} strokeWidth={18} />
        <path d="M 0 100 V 40" stroke="#e2483d" strokeWidth={22} />
        <rect x={-84} y={-72} width={150} height={52} rx={20} fill="#7a4bff" />
      </>
    )}
    {k === 4 && (
      // of course there's a toilet
      <>
        <path d="M -58 -96 H -6 V -20 H 62 Q 64 34 12 44 L 22 88 H -44 L -36 40 Q -62 22 -58 -96 Z" fill="#ffffff" />
        <path d="M -10 -22 H 66 V -4 H -10 Z M -64 -104 H 0 V -84 H -64 Z" fill="#e8eef5" />
      </>
    )}
    {k === 5 && (
      // Mike, holding the tablet. The wrong way up.
      <>
        <path d="M 0 150 V 20" stroke={OUTLINE} strokeWidth={56} />
        <path d="M 0 150 V 20" stroke="#f2c19d" strokeWidth={44} />
        <rect x={-68} y={-140} width={136} height={180} rx={14} fill="#17181f" />
        <rect x={-57} y={-124} width={114} height={148} rx={4} fill="#ffffff" stroke="none" />
        <rect x={-57} y={-62} width={114} height={70} fill="#dba860" stroke="none" />
        <circle cx={0} cy={-22} r={17} fill="#f3bd98" stroke="none" />
        <path d="M -17 -20 Q 0 -66 17 -20 Q 0 -34 -17 -20 Z" fill="#cf6a2e" stroke="none" />
        <rect x={12} y={-108} width={34} height={18} rx={9} fill="#2f7cf6" stroke="none" />
        <circle cx={0} cy={-133} r={4} fill="#5a5e6b" stroke="none" />
        <circle cx={22} cy={34} r={26} fill="#f2c19d" />
      </>
    )}
  </g>
);

export const BuildCloud: React.FC<{s: number; t: number}> = ({s, t}) => {
  const grow = easeOutBack(clamp01(s / 0.28), 1.2);
  const puffs = Array.from({length: 26}).map((_, i) => {
    const ring = i < 17 ? 1 : 0.5;
    const a = (i < 17 ? i / 17 : (i - 17) / 9) * Math.PI * 2 + 0.25 * Math.sin(t * 6 + i);
    return {
      x: Math.cos(a) * 306 * ring + 18 * Math.sin(t * 13 + i * 2.1),
      y: -300 + Math.sin(a) * 222 * ring + 16 * Math.cos(t * 11 + i * 1.7),
      r: 84 + 40 * hash01(i, 3) + 10 * Math.sin(t * 15 + i * 3),
    };
  });
  const beat = Math.floor(s / 0.26);
  const u = (s % 0.26) / 0.26;
  const words: [number, string, number, number][] = [[0.22, 'BANG!', -150, -470], [0.8, 'OW!', 190, -330], [1.36, 'OOPS!', -60, -230]];
  return (
    <g transform={`translate(0 0) scale(${grow})`}>
      {/* things sticking out of the chaos */}
      {[0, 1, 2, 3].map((i) => {
        const pick = (beat * 4 + i * 5) % 6;
        const a = -Math.PI * (0.06 + 0.88 * ((hash01(beat, i + 31) + i) / 4));
        const pop = Math.sin(Math.PI * Math.min(1, u * 1.1));
        const d = 0.72 + 0.4 * pop;
        return (
          <g key={i} transform={`translate(${Math.cos(a) * 432 * d} ${-300 + Math.sin(a) * 408 * d}) rotate(${(a * 180) / Math.PI + 90 + 20 * Math.sin(s * 34 + i)}) scale(1.02)`}>
            <TOOLS k={pick} />
          </g>
        );
      })}
      <g fill={OUTLINE}>{puffs.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r + 7} />)}</g>
      <g fill="#efe6d6">{puffs.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} />)}</g>
      <ellipse cx={0} cy={-300} rx={280} ry={200} fill="#efe6d6" />
      {puffs.map((p, i) => <path key={i} d={`M ${p.x - p.r * 0.45} ${p.y + p.r * 0.3} q ${p.r * 0.35} ${p.r * 0.42} ${p.r * 0.86} ${p.r * 0.06}`} stroke="#cdbfa6" strokeWidth={9} fill="none" strokeLinecap="round" />)}
      {[[-150, -400, 1], [130, -250, 2], [40, -470, 3], [-60, -200, 4]].map(([x, y, k]) => (
        <path key={k} transform={`translate(${x + 30 * Math.sin(t * 9 + k)} ${y + 20 * Math.cos(t * 8 + k)}) rotate(${t * 300 + k * 80})`} d="M 0 0 q 26 -30 46 0 q 6 40 -40 44 q -58 -6 -50 -58 q 16 -56 74 -44" stroke="#b9a888" strokeWidth={10} fill="none" strokeLinecap="round" />
      ))}
      {words.map(([at, w, x, y]) => {
        const p = (s - at) / 0.42;
        if (p < 0 || p > 1) return null;
        const k = easeOutBack(clamp01(p / 0.3)) * (p > 0.85 ? 1 - (p - 0.85) / 0.15 : 1);
        const wide = w.length * 34 + 60;
        return (
          <g key={w} transform={`translate(${x} ${y}) scale(${k}) rotate(${x < 0 ? -9 : 8})`}>
            <path
              d={`${Array.from({length: 24}).map((_, i) => {
                const a = (i / 24) * Math.PI * 2;
                const r = i % 2 ? 0.98 : 1.34;
                return `${i ? 'L' : 'M'} ${Math.cos(a) * wide * r} ${Math.sin(a) * 92 * r}`;
              }).join(' ')} Z`}
              fill="#ffd400"
              {...O}
              strokeWidth={9}
            />
            <text textAnchor="middle" y={39} fontFamily="Anton" fontSize={112} letterSpacing={2} fill="#ff3b30" stroke="#ffffff" strokeWidth={12} style={{paintOrder: 'stroke fill'}}>{w}</text>
          </g>
        );
      })}
    </g>
  );
};

/** The cloud bursting, to uncover whatever is behind it. */
export const Poof: React.FC<{s: number}> = ({s}) => {
  if (s > 0.75) return null;
  // puffs fly apart and shrink to nothing; outlines first, then fills, so it still reads as one cloud
  const puffs = Array.from({length: 30}).map((_, i) => {
    const p = clamp01(s / (0.42 + 0.33 * hash01(i, 2)));
    const a = (i / 30) * Math.PI * 2 * 3;
    const ring = [0.35, 0.72, 1.02][i % 3];
    const d = ring * (1 + 0.75 * (1 - Math.pow(1 - p, 2)));
    return {x: Math.cos(a) * 316 * d, y: -300 + Math.sin(a) * 236 * d, r: (132 + 40 * hash01(i, 4)) * Math.pow(1 - p, 0.75)};
  }).filter((q) => q.r > 4);
  return (
    <g>
      <g fill={OUTLINE}>{puffs.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={q.r + 7} />)}</g>
      <g fill="#efe6d6">{puffs.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={q.r} />)}</g>
      {puffs.map((q, i) => <path key={i} d={`M ${q.x - q.r * 0.45} ${q.y + q.r * 0.3} q ${q.r * 0.35} ${q.r * 0.42} ${q.r * 0.86} ${q.r * 0.06}`} stroke="#cdbfa6" strokeWidth={8} fill="none" strokeLinecap="round" />)}
    </g>
  );
};

// ---------- "the red WHAT?!" ----------
/** Lightning from the cut wire at (0, 0) into whoever cut it. Bolts go behind them (layer "back"), the spark in front ("front"). */
export const Zap: React.FC<{t: number; layer?: 'back' | 'front'}> = ({t, layer}) => {
  const n = Math.floor(t * 15);
  const bolt = (x0: number, y0: number, x1: number, y1: number, k: number) => {
    const seg = 7;
    return Array.from({length: seg + 1})
      .map((_, i) => {
        const u = i / seg;
        const j = i === 0 || i === seg ? 0 : 58;
        return `${i ? 'L' : 'M'} ${x0 + (x1 - x0) * u + (hash01(n * 13 + i, k) - 0.5) * 2 * j} ${y0 + (y1 - y0) * u + (hash01(n * 17 + i, k + 5) - 0.5) * 2 * j}`;
      })
      .join(' ');
  };
  const paths = [bolt(0, 0, -300, -300, 1), bolt(0, 0, -250, 60, 2), bolt(0, 0, -560, -260, 3), bolt(-250, -330, -120, -560, 4), bolt(-560, -300, -420, -560, 5), bolt(-640, -160, -560, 330, 6), bolt(-120, 120, -150, 430, 7), bolt(0, 0, 150, -170, 8), bolt(0, 0, 160, 130, 9)];
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {layer !== 'front' && (
        <>
          {paths.map((d, i) => <path key={`a${i}`} d={d} stroke="#ffd400" strokeWidth={24} opacity={0.55} />)}
          {paths.map((d, i) => <path key={`b${i}`} d={d} stroke={OUTLINE} strokeWidth={17} />)}
          {paths.map((d, i) => <path key={`c${i}`} d={d} stroke={i % 2 ? '#fff27a' : '#ffffff'} strokeWidth={9} />)}
        </>
      )}
      {layer !== 'back' && <path
        d={`${Array.from({length: 18}).map((_, i) => {
          const a = (i / 18) * Math.PI * 2 + n;
          const r = i % 2 ? 52 : 118 + 40 * hash01(n + i, 3);
          return `${i ? 'L' : 'M'} ${Math.cos(a) * r} ${Math.sin(a) * r}`;
        }).join(' ')} Z`}
        fill="#fff27a"
        stroke={OUTLINE}
        strokeWidth={8}
      />}
      {layer !== 'back' && <circle r={40} fill="#ffffff" />}
    </g>
  );
};
