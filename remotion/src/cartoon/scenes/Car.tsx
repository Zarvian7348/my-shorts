import React from 'react';
import {OUTLINE} from '../rig/designs';
import {clamp01, hash01} from '../rig/library';

// Mike's car, from "300K MILES" wreck to Tony's masterpiece. Every part is a switch in the prop's state, so a
// scene can bolt pieces on (or drop them off) one cue at a time. Origin: on the ground, midway between the wheels.
export type CarState = {
  tarp?: boolean;
  bumper?: boolean; // false = falls off
  hubcap?: boolean; // false = pops off and rolls away
  door?: boolean; // false = falls off
  flames?: boolean; // candy paint with flames (off = rust)
  rims?: boolean;
  neon?: boolean;
  spoiler?: boolean; // Mike's old skateboard
  rockets?: number; // 0, 1 or 2
  blower?: boolean;
  teeth?: boolean; // front grille: Mike's glowing smile
  drive?: boolean; // wheels spin, exhaust and rockets burn
  hydro?: boolean; // lowrider hydraulics: hops nose, tail, nose, tail on the beat
  tidy?: boolean; // someone picked up the parts that fell off
};
/** Seconds since a state key was last changed in this scene (large if it was always so). */
export type Since = (key: string) => number;

const O = {stroke: OUTLINE, strokeWidth: 6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
const STAR = 'M 0 -26 L 6 -6 L 26 0 L 6 6 L 0 26 L -6 6 L -26 0 L -6 -6 Z';

const BODY = `M -448 -96 Q -468 -160 -450 -214 Q -446 -240 -412 -246 L -352 -252 Q -334 -420 -250 -468 Q -232 -482 -190 -484 L 20 -484 Q 84 -482 122 -420
  L 214 -258 Q 340 -250 412 -220 Q 458 -200 464 -144 L 460 -96 L 390 -96 A 102 102 0 0 0 186 -96 L -190 -96 A 102 102 0 0 0 -394 -96 Z`;
const WIN_FRONT = 'M -34 -268 L -34 -450 L 16 -450 Q 70 -448 102 -396 L 176 -268 Z';
const WIN_REAR = 'M -78 -268 L -78 -450 L -186 -450 Q -262 -444 -290 -372 Q -306 -324 -312 -268 Z';
const DOOR = 'M -56 -470 L 18 -470 Q 78 -468 112 -410 L 200 -258 Q 200 -180 176 -106 L -56 -106 Z';

/** A part slamming into place: overshoots, then settles. */
const slam = (s: number) => {
  const p = clamp01(s / 0.16);
  return {scale: s < 0.16 ? 1.7 - 0.7 * p * p : 1 + 0.07 * Math.exp(-(s - 0.16) * 14) * Math.cos((s - 0.16) * 40), opacity: clamp01(s / 0.05)};
};

const Slam: React.FC<{s: number; x: number; y: number; r?: number; children: React.ReactNode}> = ({s, x, y, r = 120, children}) => {
  const k = slam(s);
  const burst = s > 0.13 && s < 0.5 ? (s - 0.13) / 0.37 : -1;
  return (
    <g>
      <g transform={`translate(${x} ${y}) scale(${k.scale}) translate(${-x} ${-y})`} opacity={k.opacity}>
        {children}
      </g>
      {burst >= 0 && (
        <g transform={`translate(${x} ${y})`} opacity={1 - burst}>
          {Array.from({length: 12}).map((_, i) => {
            const a = (i / 12) * Math.PI * 2 + 0.2;
            const r0 = r * (0.55 + burst * 0.7);
            const r1 = r0 + 46 * (1 - burst) + 14;
            return <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke={i % 2 ? '#fff6c8' : '#ffc93c'} strokeWidth={11} strokeLinecap="round" />;
          })}
        </g>
      )}
    </g>
  );
};

const Wheel: React.FC<{x: number; r: number; kind: 'steel' | 'donut' | 'gold'; spin: number; cap?: boolean; t: number}> = ({x, r, kind, spin, cap, t}) => (
  <g transform={`translate(${x} ${-r})`}>
    <circle r={r} fill="#24252d" {...O} />
    <circle r={r - 9} fill="none" stroke="#3b3d48" strokeWidth={5} />
    <g transform={`rotate(${spin})`}>
      {kind === 'steel' && (
        <>
          <circle r={r * 0.6} fill="#8d939d" {...O} strokeWidth={4} />
          {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * r * 0.37} cy={Math.sin((a * Math.PI) / 180) * r * 0.37} r={r * 0.1} fill="#4c515b" />)}
          <circle r={r * 0.15} fill="#6b4a35" />
          {cap && (
            <>
              <circle r={r * 0.62} fill="#cdd3da" {...O} strokeWidth={5} />
              <path d={`M ${-r * 0.4} 0 H ${r * 0.4} M 0 ${-r * 0.4} V ${r * 0.4}`} stroke="#9aa1ab" strokeWidth={7} strokeLinecap="round" />
              <circle r={r * 0.16} fill="#9aa1ab" />
            </>
          )}
        </>
      )}
      {kind === 'donut' && (
        <>
          <circle r={r * 0.66} fill="#e0bd4e" {...O} strokeWidth={4} />
          {[0, 90, 180, 270].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * r * 0.4} cy={Math.sin((a * Math.PI) / 180) * r * 0.4} r={r * 0.1} fill="#8a6c1c" />)}
        </>
      )}
      {kind === 'gold' && (
        <>
          <circle r={r * 0.8} fill="#1a1b22" stroke="#f3cf57" strokeWidth={9} />
          {[0, 72, 144, 216, 288].map((a) => (
            <path key={a} transform={`rotate(${a})`} d={`M -9 0 L -17 ${-r * 0.74} L 17 ${-r * 0.74} L 9 0 Z`} fill="#f3cf57" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
          ))}
          <circle r={r * 0.2} fill="#fff3c0" {...O} strokeWidth={4} />
        </>
      )}
    </g>
    {kind === 'gold' && (
      <g transform={`translate(${r * 0.42} ${-r * 0.42}) scale(${0.55 + 0.45 * Math.abs(Math.sin(t * 3.4 + x))}) rotate(${t * 60})`}>
        <path d={STAR} fill="#fffbe6" stroke={OUTLINE} strokeWidth={3} />
      </g>
    )}
  </g>
);

export const Rocket: React.FC<{y: number; burn: boolean; t: number; k: number}> = ({y, burn, t, k}) => (
  <g transform={`translate(-70 ${y})`}>
    {burn && (
      <g transform="translate(-172 0)">
        <path d={`M 0 -30 Q ${-150 - 40 * Math.sin(t * 47 + k)} -34 ${-250 - 60 * Math.sin(t * 39 + k)} 0 Q ${-150 - 40 * Math.sin(t * 41 + k)} 34 0 30 Z`} fill="#ff5a1f" />
        <path d={`M 0 -20 Q -90 -22 ${-160 - 40 * Math.sin(t * 53 + k)} 0 Q -90 22 0 20 Z`} fill="#ffc93c" />
        <path d={`M 0 -10 Q -44 -11 ${-80 - 16 * Math.sin(t * 61 + k)} 0 Q -44 11 0 10 Z`} fill="#fffbe0" />
      </g>
    )}
    <path d="M -122 -36 L -186 -72 L -162 -30 Z M -122 36 L -186 72 L -162 30 Z" fill="#d6282f" {...O} />
    <path d="M -172 -28 L -146 -34 V 34 L -172 28 Z" fill="#5a606c" {...O} />
    <rect x={-148} y={-38} width={252} height={76} rx={10} fill="#f4f1ea" {...O} />
    <path d="M 104 -38 Q 186 -30 206 0 Q 186 30 104 38 Z" fill="#d6282f" {...O} />
    <path d="M 122 -22 Q 160 -18 176 -6" stroke="#ff8a84" strokeWidth={7} fill="none" strokeLinecap="round" />
    <text x={-22} y={18} textAnchor="middle" fontFamily="Anton" fontSize={48} letterSpacing={4} fill="#d6282f">{k ? 'YEET 2' : 'YEET'}</text>
    {[-112, 76].map((x) => <rect key={x} x={x - 11} y={-44} width={22} height={88} rx={5} fill="#2b2f3a" {...O} strokeWidth={4} />)}
  </g>
);

/** The skateboard's underside, mounted flat like a wing. Still three wheels. */
const BoardWing: React.FC = () => (
  <g>
    <path d="M -404 -250 L -424 -356 M -350 -262 L -372 -356" stroke={OUTLINE} strokeWidth={26} strokeLinecap="round" />
    <path d="M -404 -250 L -424 -356 M -350 -262 L -372 -356" stroke="#3b3f4d" strokeWidth={15} strokeLinecap="round" />
    <g transform="translate(-410 -392) rotate(-6)">
      <rect x={-150} y={-46} width={300} height={92} rx={46} fill="#1fa7a0" {...O} />
      <rect x={-138} y={-34} width={276} height={68} rx={34} fill="none" stroke="#7fe0d6" strokeWidth={4} opacity={0.8} />
      <path d="M 132 -8 L 88 22 L 88 4 L 58 14 L 98 -24 L 98 -4 Z" fill="#ffd400" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
      <rect x={-18} y={-50} width={26} height={100} fill="#b9c0c8" stroke={OUTLINE} strokeWidth={4} transform="rotate(7)" />
      {[-86, 44].map((x) => <rect key={x} x={x - 8} y={-54} width={16} height={108} rx={6} fill="#8a919b" {...O} strokeWidth={4} />)}
      {[[-86, -58], [44, -58], [44, 58]].map(([x, y]) => <rect key={`${x}${y}`} x={x - 19} y={y - 12} width={38} height={24} rx={9} fill="#ffd86b" {...O} strokeWidth={4} />)}
      <rect x={-91} y={48} width={10} height={20} rx={3} fill="#c7ccd2" stroke={OUTLINE} strokeWidth={3} />
    </g>
  </g>
);

const Flames: React.FC = () => (
  <g>
    <path
      d="M 480 -92 L 480 -206 Q 420 -236 330 -238 Q 250 -240 206 -214 Q 126 -270 14 -236 Q 88 -222 112 -200 Q 6 -224 -128 -196 Q -24 -186 10 -166 Q -96 -170 -236 -138 Q -96 -136 -30 -122 Q -110 -118 -186 -104 L 190 -92 Z"
      fill="#ff5a1f"
      stroke={OUTLINE}
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path d="M 480 -92 L 480 -182 Q 410 -212 326 -214 Q 246 -214 206 -190 Q 146 -232 74 -216 Q 124 -200 138 -182 Q 56 -198 -36 -180 Q 46 -170 76 -150 Q -14 -154 -100 -136 Q 20 -132 90 -116 Q 150 -104 190 -92 Z" fill="#ffc93c" />
    <path d="M 480 -92 L 480 -156 Q 400 -188 326 -190 Q 262 -190 214 -168 Q 176 -188 148 -184 Q 172 -168 178 -154 Q 130 -160 92 -152 Q 140 -138 176 -118 L 192 -92 Z" fill="#fff3b0" />
  </g>
);

// ---------- side view ----------
/** How the body moves on its suspension; the wheels stay on the ground. */
const BEAT = 60 / 108; // the music loop's tempo
const bodyMotion = (S: CarState, since: Since, t: number) => {
  const jitter = S.drive ? Math.sin(t * 38) * 3 + Math.sin(t * 13) * 3 : S.tarp || S.flames ? 0 : Math.sin(t * 31) * 1.2;
  // the whole car dips when a part lands on it
  const dip = ['rims', 'spoiler', 'rockets', 'blower', 'flames'].reduce((a, k) => {
    const s = since(k) - 0.14;
    return s > 0 && s < 1 ? a + 15 * Math.exp(-s * 7) * Math.cos(s * 22) : a;
  }, 0);
  const lean = S.rims ? (S.drive ? -1.5 : 0) : 2; // the wreck sits nose-down on its spare
  let hop = '';
  if (S.hydro) {
    const beat = Math.floor(t / BEAT);
    const lift = Math.sin(Math.PI * clamp01((t / BEAT - beat) / 0.86));
    hop = beat % 2 ? ` rotate(${4.5 * lift} 288 -80)` : ` rotate(${-5.5 * lift} -292 -80)`;
  }
  return `translate(0 ${jitter + dip}) rotate(${lean} -292 -80)${hop}`;
};

/** Behind the driver: far interior, wheel wells, rockets' far side. Draw it before the actor, CarSide after. */
export const CarBack: React.FC<{state: CarState; since: Since; t: number}> = ({state, since, t}) => (
  <g>
    <g transform={bodyMotion(state, since, t)}>
      {/* wheel wells ride with the body, so nothing shows through when it hops */}
      {[-292, 288].map((x) => <path key={x} d={`M ${x - 110} -92 A 110 110 0 0 1 ${x + 110} -92 Z`} fill="#14151c" />)}
      <path d={`${WIN_FRONT} ${WIN_REAR}`} fill="#4a5468" stroke="#4a5468" strokeWidth={22} />
      <path d="M -40 -260 L -34 -396 Q -24 -424 4 -420 Q 22 -414 20 -384 L 30 -260 Z" fill="#7a4a35" {...O} strokeWidth={5} />
    </g>
  </g>
);

export const CarSide: React.FC<{state: CarState; since: Since; t: number; uid: string}> = ({state: S, since, t, uid}) => {
  const id = (n: string) => `${uid}-${n}`;
  const mod = !!S.flames;
  const paint = mod ? clamp01(since('flames') / 0.42) : 0;
  const painting = mod && paint < 1;
  const r = S.rims ? 88 : 80;
  const spin = S.drive ? (t * 1500) % 360 : 0;
  const bumperOff = S.bumper === false;
  const doorOff = S.door === false;
  const bS = since('bumper');
  const dS = since('door');
  const hS = since('hubcap');
  const drop = (s: number, h: number) => {
    // falls h px under gravity, then bounces twice
    const g = 2600;
    const t1 = Math.sqrt((2 * h) / g);
    if (s < t1) return 0.5 * g * s * s;
    const u = s - t1;
    const v = Math.sqrt(2 * g * h) * 0.32;
    const b1 = (2 * v) / g;
    if (u < b1) return h - (v * u - 0.5 * g * u * u);
    return h;
  };

  return (
    <g>
      <defs>
        <clipPath id={id('body')}>
          <path d={BODY} />
        </clipPath>
        <clipPath id={id('sweep')}>
          <rect x={480 - 980 * paint} y={-520} width={980} height={560} />
        </clipPath>
        <linearGradient id={id('rust')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#a9c4b1" />
          <stop offset="1" stopColor="#7c9b89" />
        </linearGradient>
        <linearGradient id={id('candy')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#9a6bff" />
          <stop offset="0.45" stopColor="#6a31ee" />
          <stop offset="1" stopColor="#4315b4" />
        </linearGradient>
        {[['neonA', '#ff4df2'], ['neonB', '#3df0ff']].map(([n, c]) => (
          <radialGradient key={n} id={id(n)}>
            <stop offset="0" stopColor={c} stopOpacity="0.95" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>

      <ellipse cx={0} cy={0} rx={470} ry={26} fill="#000" opacity={0.28} />
      {S.neon && (
        <g opacity={clamp01(since('neon') / 0.12) * (since('neon') < 0.5 ? (Math.sin(since('neon') * 60) > -0.2 ? 1 : 0.25) : 0.88 + 0.12 * Math.sin(t * 9))}>
          {/* pink and blue trade places smoothly */}
          {[['neonA', 0.5 + 0.5 * Math.sin(t * 3)], ['neonB', 0.5 - 0.5 * Math.sin(t * 3)]].map(([n, o]) => (
            <g key={n} opacity={o}>
              <ellipse cx={0} cy={2} rx={600} ry={84} fill={`url(#${id(String(n))})`} />
              <ellipse cx={0} cy={0} rx={430} ry={34} fill={`url(#${id(String(n))})`} />
            </g>
          ))}
        </g>
      )}

      <g transform={bodyMotion(S, since, t)}>
        {/* rockets sit on the roof, behind the body line */}
        {(S.rockets ?? 0) >= 2 && (
          <Slam s={since('rockets')} x={-60} y={-622} r={190}>
            <Rocket y={-622} burn={!!S.drive} t={t} k={1} />
          </Slam>
        )}
        {(S.rockets ?? 0) >= 1 && (
          <Slam s={(S.rockets ?? 0) >= 2 ? 99 : since('rockets')} x={-60} y={-530} r={190}>
            <Rocket y={-530} burn={!!S.drive} t={t} k={0} />
          </Slam>
        )}
        {S.spoiler && (
          <Slam s={since('spoiler')} x={-410} y={-370} r={160}>
            <BoardWing />
          </Slam>
        )}

        {/* body */}
        <path d={`${BODY} ${WIN_FRONT} ${WIN_REAR}`} fillRule="evenodd" fill={`url(#${id('rust')})`} {...O} strokeWidth={7} />
        <g clipPath={`url(#${id('body')})`}>
          {/* the wreck: rust, dents, primer */}
          <path d="M -470 -90 L -470 -170 Q -420 -196 -396 -150 Q -372 -196 -330 -190 Q -300 -224 -250 -186 Q -206 -196 -190 -90 Z" fill="#8a4b2a" />
          <path d="M -470 -90 L -470 -140 Q -424 -166 -400 -126 Q -372 -168 -330 -166 Q -296 -196 -254 -164 Q -216 -170 -206 -90 Z" fill="#b5693c" />
          <path d="M 480 -90 L 480 -150 Q 440 -172 420 -140 Q 400 -190 340 -206 Q 250 -214 200 -150 L 180 -90 Z" fill="#8a4b2a" />
          <path d="M 480 -90 L 480 -128 Q 440 -150 420 -120 Q 396 -168 336 -184 Q 262 -188 214 -134 L 196 -90 Z" fill="#b5693c" />
          <path d="M -230 -484 q 30 22 70 6 q 30 16 60 -6 Z" fill="#b5693c" />
          <path d="M 262 -240 q 30 -14 60 4 q 24 14 4 26 q -40 10 -64 -4 q -16 -14 0 -26 Z" fill="#6c5f58" opacity={0.7} />
        </g>
        {/* new paint sweeps back from the nose */}
        {mod && (
          <g clipPath={`url(#${id('sweep')})`}>
            <path d={`${BODY} ${WIN_FRONT} ${WIN_REAR}`} fillRule="evenodd" fill={`url(#${id('candy')})`} {...O} strokeWidth={7} />
            <g clipPath={`url(#${id('body')})`}>
              <Flames />
              <path d="M -432 -226 Q -380 -240 -340 -240 L 200 -246" stroke="#d9c6ff" strokeWidth={8} fill="none" opacity={0.75} strokeLinecap="round" />
              <path d="M -196 -472 L 14 -472" stroke="#d9c6ff" strokeWidth={8} opacity={0.75} strokeLinecap="round" />
            </g>
          </g>
        )}
        {painting &&
          [0, 1, 2, 3, 4, 5, 6].map((i) => (
            <circle key={i} cx={480 - 980 * paint + Math.sin(i * 2.3 + t * 30) * 30} cy={-120 - i * 56} r={56 + 14 * Math.sin(i * 1.9 + t * 24)} fill={i % 2 ? '#c9b2ff' : '#ffd28a'} opacity={0.75} />
          ))}

        {/* rear window: a bin bag and tape, until Tony gets hold of it */}
        {mod && paint > 0.6 ? (
          <path d={WIN_REAR} fill="#1c2030" opacity={0.86} {...O} strokeWidth={5} />
        ) : (
          <g>
            <path d={WIN_REAR} fill="#2c2f38" {...O} strokeWidth={5} />
            <path d="M -280 -300 q 40 -20 60 10 M -230 -420 q 20 40 -10 70 M -130 -430 q -20 50 20 90 M -160 -300 q 30 -20 60 6" stroke="#4b4f5c" strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d="M -306 -286 L -96 -440 M -250 -440 L -90 -280" stroke={OUTLINE} strokeWidth={27} />
            <path d="M -306 -286 L -96 -440 M -250 -440 L -90 -280" stroke="#c3c9d1" strokeWidth={19} />
          </g>
        )}

        {/* front door: wrong colour, then missing */}
        {doorOff && (
          <g>
            <path d={DOOR} fill="#2a2e3a" {...O} />
            <path d="M -30 -112 L -34 -330 Q -30 -386 4 -384 Q 34 -380 32 -330 L 40 -206 L 118 -198 Q 134 -190 130 -160 L 128 -112 Z" fill="#8d5a3f" {...O} strokeWidth={5} />
            <path d="M -8 -300 l 14 18 l -12 14 l 16 20 M 60 -170 q 14 -10 26 4" stroke="#e9dcc0" strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d="M 150 -258 L 104 -300" stroke={OUTLINE} strokeWidth={12} strokeLinecap="round" />
            <ellipse cx={96} cy={-306} rx={14} ry={44} fill="none" stroke={OUTLINE} strokeWidth={11} transform="rotate(-24 96 -306)" />
          </g>
        )}
        {!mod && !doorOff && (
          <g>
            <path d={`${DOOR} ${WIN_FRONT}`} fillRule="evenodd" fill="#dda83f" {...O} />
            <path d={WIN_FRONT} fill="#cfe6ee" opacity={0.92} {...O} strokeWidth={5} />
            <g transform="rotate(-5 60 -350)">
              <text x={50} y={-346} textAnchor="middle" fontFamily="Anton" fontSize={78} fill="#e2483d" stroke="#fff" strokeWidth={8} paintOrder="stroke">300K</text>
              <text x={56} y={-288} textAnchor="middle" fontFamily="Anton" fontSize={50} fill="#1d1b24" stroke="#fff" strokeWidth={7} paintOrder="stroke">MILES</text>
            </g>
            <path d="M -40 -150 q 40 -30 90 -4 q 40 -20 80 10" stroke="#b98526" strokeWidth={8} fill="none" strokeLinecap="round" />
            <rect x={-38} y={-232} width={58} height={18} rx={9} fill="#8d939d" {...O} strokeWidth={4} />
          </g>
        )}
        {mod && (
          <g opacity={clamp01((paint - 0.5) * 3)}>
            <path d="M -56 -470 L -56 -106 L 176 -106 Q 200 -180 200 -258" stroke={OUTLINE} strokeWidth={5} fill="none" opacity={0.75} />
            <rect x={-38} y={-238} width={58} height={16} rx={8} fill="#f3cf57" {...O} strokeWidth={4} />
            <path d={WIN_FRONT} fill="#bfe8ff" opacity={0.2} />
            <path d={WIN_FRONT} fill="none" {...O} strokeWidth={6} />
            <path d="M -14 -300 L 40 -436 M 14 -290 L 56 -400" stroke="#fff" strokeWidth={9} opacity={0.35} strokeLinecap="round" />
            {/* chrome side pipe */}
            <rect x={-196} y={-108} width={384} height={24} rx={12} fill="#dfe4ea" {...O} strokeWidth={5} />
            <path d="M -180 -101 H 170" stroke="#fff" strokeWidth={5} opacity={0.9} strokeLinecap="round" />
          </g>
        )}

        {/* nose: cracked lamp, or an IOU where the lamp should be */}
        {mod ? (
          <g opacity={clamp01((paint - 0.05) * 6)}>
            <ellipse cx={426} cy={-186} rx={24} ry={27} fill="#14151c" {...O} strokeWidth={5} />
            <g transform="rotate(-9 420 -190)">
              <rect x={384} y={-212} width={74} height={42} rx={4} fill="#c99a62" {...O} strokeWidth={4} />
              <text x={421} y={-179} textAnchor="middle" fontFamily="Anton" fontSize={31} fill="#1d1b24">IOU</text>
            </g>
          </g>
        ) : (
          <g>
            <ellipse cx={428} cy={-186} rx={24} ry={27} fill="#f2e6a8" {...O} strokeWidth={5} />
            <path d="M 414 -204 l 12 16 l -8 8 l 18 20" stroke={OUTLINE} strokeWidth={4} fill="none" />
            <path d="M 402 -204 l 54 34" stroke="#c3c9d1" strokeWidth={13} />
          </g>
        )}
        {S.teeth && (
          <g>
            <path d="M 398 -152 Q 436 -164 470 -152 L 466 -104 Q 430 -96 394 -110 Z" fill="#ffffff" {...O} strokeWidth={5} />
            <path d="M 414 -156 V -104 M 432 -159 V -101 M 450 -157 V -101 M 396 -130 Q 432 -136 468 -128" stroke="#c4d2e2" strokeWidth={4} />
          </g>
        )}

        {/* bumper: hangs on by habit */}
        {!mod && !(bumperOff && S.tidy) && (
          <g transform={bumperOff ? `translate(${Math.min(14, bS * 40)} ${drop(bS, 88)}) rotate(${Math.min(16, bS * 60)} 400 -110)` : `rotate(${3 + Math.sin(t * 9) * 1.6} 392 -112)`}>
            <path d="M 388 -134 L 470 -134 Q 488 -130 488 -112 Q 488 -96 470 -94 L 388 -94 Q 378 -114 388 -134 Z" fill="#c9ced6" {...O} />
            <path d="M 400 -122 H 462" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
          </g>
        )}
        {S.blower && (
          <Slam s={since('blower')} x={300} y={-290} r={110}>
            <g transform={`translate(${Math.sin(t * 44) * 1.6} 0)`}>
              <path d="M 246 -236 L 354 -228 L 348 -292 L 252 -298 Z" fill="#dfe4ea" {...O} />
              <path d="M 254 -262 L 350 -256 M 254 -280 L 350 -274" stroke="#9aa1ab" strokeWidth={5} />
              <path d="M 246 -298 L 356 -290 L 366 -340 L 240 -350 Z" fill="#d6282f" {...O} />
              <ellipse cx={304} cy={-342} rx={52} ry={11} fill="#2b2f3a" stroke={OUTLINE} strokeWidth={4} transform="rotate(4 304 -342)" />
            </g>
          </Slam>
        )}
      </g>

      {/* wheels stay on the ground while the body moves */}
      {S.rims ? (
        <>
          <Slam s={since('rims')} x={-292} y={-88} r={120}>
            <Wheel x={-292} r={r} kind="gold" spin={spin + t * 50} t={t} />
          </Slam>
          <Slam s={since('rims') - 0.12} x={288} y={-88} r={120}>
            <Wheel x={288} r={r} kind="gold" spin={spin + t * 50} t={t} />
          </Slam>
        </>
      ) : (
        <>
          <Wheel x={-292} r={80} kind="steel" spin={12} cap={S.hubcap !== false} t={t} />
          <Wheel x={288} r={64} kind="donut" spin={0} t={t} />
        </>
      )}

      {/* the hubcap makes its escape */}
      {!S.rims && S.hubcap === false && hS < 3 && (
        <g transform={`translate(${-292 + hS * 560} ${-50 - Math.abs(Math.sin(hS * 7)) * 34 * Math.exp(-hS * 1.4)}) rotate(${hS * 640})`}>
          <circle r={50} fill="#cdd3da" {...O} strokeWidth={5} />
          <path d="M -32 0 H 32 M 0 -32 V 32" stroke="#9aa1ab" strokeWidth={7} strokeLinecap="round" />
          <circle r={13} fill="#9aa1ab" />
        </g>
      )}
      {/* the door follows: tips outward and slaps down flat */}
      {!mod && doorOff && !S.tidy && (
        <g>
          {dS < 0.42 ? (
            <g transform={`translate(${dS * 30} ${drop(dS, 100) * 0.9}) translate(60 -106) scale(1 ${Math.max(0.16, Math.cos(clamp01(dS / 0.42) * 1.42))}) translate(-60 106)`}>
              <path d={`${DOOR} ${WIN_FRONT}`} fillRule="evenodd" fill="#dda83f" {...O} />
              <path d={WIN_FRONT} fill="#cfe6ee" opacity={0.9} {...O} strokeWidth={5} />
            </g>
          ) : (
            <g transform="translate(12 40) translate(60 0) scale(1 0.3) translate(-60 106)">
              <path d={`${DOOR} ${WIN_FRONT}`} fillRule="evenodd" fill="#dda83f" stroke={OUTLINE} strokeWidth={12} vectorEffect="non-scaling-stroke" />
              <path d={WIN_FRONT} fill="#cfe6ee" stroke={OUTLINE} strokeWidth={7} vectorEffect="non-scaling-stroke" />
            </g>
          )}
          {dS > 0.36 &&
            dS < 1.1 &&
            [-150, -70, 40, 150, 230].map((x, i) => {
              const p = (dS - 0.36) / 0.74;
              return <circle key={x} cx={x + (x - 40) * p * 0.5} cy={-14 - p * 40 - (i % 2) * 14} r={26 + p * 30} fill="#cfc6b8" opacity={0.75 * (1 - p)} />;
            })}
        </g>
      )}
      {/* steam from under the bonnet */}
      {!mod &&
        !S.tarp &&
        [0, 1, 2, 3].map((i) => {
          const p = (t * 0.7 + i / 4) % 1;
          return <circle key={i} cx={330 + Math.sin(p * 7 + i) * 18 + p * 30} cy={-250 - p * 170} r={14 + p * 34} fill="#e6e9ee" opacity={0.6 * (1 - p)} />;
        })}
      {/* exhaust pops while driving */}
      {S.drive && (
        <g transform="translate(-196 -96)">
          <path d={`M 0 -10 Q ${-60 - 24 * Math.sin(t * 57)} -14 ${-104 - 40 * Math.sin(t * 49)} 0 Q -60 14 0 10 Z`} fill="#ff8a3c" />
          <path d={`M 0 -5 Q -30 -7 ${-54 - 16 * Math.sin(t * 63)} 0 Q -30 7 0 5 Z`} fill="#fff3b0" />
        </g>
      )}
      {/* tarp: yanked off to the left */}
      {(S.tarp || since('tarp') < 0.7) && (
        <g transform={S.tarp ? '' : `translate(${-1500 * Math.pow(since('tarp') / 0.6, 1.6)} ${-260 * Math.sin(clamp01(since('tarp') / 0.6) * 2.4)}) rotate(${-26 * clamp01(since('tarp') / 0.5)}) scale(${1 - 0.25 * clamp01(since('tarp') / 0.6)} 1)`}>
          <path
            d="M -486 -4 Q -496 -130 -474 -236 Q -440 -268 -372 -270 Q -346 -452 -250 -494 Q -120 -522 30 -506 Q 104 -494 146 -418 L 232 -280 Q 390 -274 456 -212 Q 494 -140 494 -4 Q 452 -30 408 -4 Q 356 -34 300 -6 Q 240 -32 180 -4 Q 110 -32 40 -6 Q -30 -34 -110 -4 Q -180 -34 -250 -6 Q -320 -32 -380 -4 Q -432 -28 -486 -4 Z"
            fill="#7f93b2"
            {...O}
            strokeWidth={7}
          />
          <path d="M -372 -262 Q -390 -130 -372 -40 M -240 -484 Q -270 -280 -236 -60 M -60 -500 Q -20 -260 -50 -50 M 140 -400 Q 116 -210 150 -50 M 300 -262 Q 330 -150 306 -44 M 430 -210 Q 446 -130 430 -50" stroke="#5f7393" strokeWidth={9} fill="none" strokeLinecap="round" />
          <path d="M -300 -420 Q -330 -330 -326 -250 M 20 -470 Q 60 -400 60 -320" stroke="#a9bad3" strokeWidth={9} fill="none" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

// ---------- front view: the car has a face now ----------
export const CarFrontBack: React.FC<{t: number}> = ({t}) => (
  <g>
    {/* behind the cabin: the skateboard wing and two rocket noses */}
    <rect x={-300} y={-470} width={600} height={62} rx={31} fill="#1fa7a0" {...O} strokeWidth={7} />
    {[-262, 262].map((x) => <rect key={x} x={x - 14} y={-482} width={28} height={86} rx={10} fill="#ffd86b" {...O} />)}
    {[-622, -540].map((y) => (
      <g key={y}>
        <path d={`M -40 ${y} L -84 ${y - 14} L -76 ${y + 14} Z M 40 ${y} L 84 ${y - 14} L 76 ${y + 14} Z`} fill="#d6282f" {...O} />
        <circle cy={y} r={50} fill="#f4f1ea" {...O} strokeWidth={7} />
        <circle cy={y} r={36} fill="#d6282f" {...O} strokeWidth={5} />
        <circle cx={-10} cy={y - 10} r={9} fill="#ff8a84" />
      </g>
    ))}
    {/* cabin interior */}
    <path d="M -198 -278 L -154 -456 Q -150 -470 -134 -470 L 134 -470 Q 150 -470 154 -456 L 198 -278 Z" fill="#39425a" />
    <g opacity={0.9}>
      <circle cx={-70 + Math.sin(t * 2.4) * 8} cy={-398} r={0} />
    </g>
  </g>
);

export const CarFront: React.FC<{t: number; uid: string; cracked?: boolean; glow?: number}> = ({t, uid, cracked, glow = 1}) => {
  const id = (n: string) => `${uid}-${n}`;
  const pulse = glow * (0.82 + 0.18 * Math.sin(t * 6));
  return (
    <g>
      <defs>
        <linearGradient id={id('candy')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#9a6bff" />
          <stop offset="0.5" stopColor="#6a31ee" />
          <stop offset="1" stopColor="#4315b4" />
        </linearGradient>
        <radialGradient id={id('bloom')}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.4" stopColor="#fffbe6" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fffbe6" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id('hood')}>
          <path d="M -274 -118 Q -292 -210 -242 -264 Q -120 -292 0 -292 Q 120 -292 242 -264 Q 292 -210 274 -118 L 264 -72 Q 0 -58 -264 -72 Z" />
        </clipPath>
        <clipPath id={id('grin')}>
          <path d="M -168 -186 Q 0 -146 168 -186 Q 172 -92 0 -78 Q -172 -92 -168 -186 Z" />
        </clipPath>
      </defs>
      {/* wheels */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <rect x={sd * 236 - 40} y={-104} width={80} height={106} rx={18} fill="#24252d" {...O} strokeWidth={7} />
          <path d={`M ${sd * 236 - 28} -84 h 56 M ${sd * 236 - 28} -62 h 56 M ${sd * 236 - 28} -40 h 56 M ${sd * 236 - 28} -18 h 56`} stroke="#3b3d48" strokeWidth={6} />
          <path d={`M ${sd * 280} -88 v 72`} stroke="#f3cf57" strokeWidth={9} strokeLinecap="round" />
        </g>
      ))}
      {/* pillars and roof (the windscreen itself is see-through, so the driver shows) */}
      <path
        d="M -236 -262 L -178 -474 Q -170 -498 -140 -500 L 140 -500 Q 170 -498 178 -474 L 236 -262 Z M -198 -278 L 198 -278 L 154 -456 Q 150 -470 134 -470 L -134 -470 Q -150 -470 -154 -456 Z"
        fillRule="evenodd"
        fill={`url(#${id('candy')})`}
        {...O}
        strokeWidth={7}
      />
      <path d="M -198 -278 L 198 -278 L 154 -456 Q 150 -470 134 -470 L -134 -470 Q -150 -470 -154 -456 Z" fill="#cfefff" opacity={0.2} />
      <path d={cracked ? 'M 128 -296 L 104 -372' : 'M -120 -300 L -78 -448 M -84 -296 L -52 -408'} stroke="#fff" strokeWidth={12} opacity={0.4} strokeLinecap="round" />
      {cracked && (
        <path transform="translate(26 -6)" d="M 60 -400 l -44 -34 M 60 -400 l -60 10 M 60 -400 l -30 54 M 60 -400 l 34 58 M 60 -400 l 66 8 M 60 -400 l 30 -54 M 34 -416 l 6 34 l 24 22 l 34 -8 l 6 -30 l -20 -30 l -34 -4 Z" stroke="#f4fbff" strokeWidth={5} fill="none" opacity={0.9} />
      )}
      {/* mirrors */}
      {[-1, 1].map((sd) => <path key={sd} d={`M ${sd * 226} -300 L ${sd * 262} -316 Q ${sd * 318} -326 ${sd * 316} -290 Q ${sd * 300} -262 ${sd * 254} -276 Z`} fill="#6a31ee" {...O} />)}
      {/* bonnet and wings, with flames licking up from the grin */}
      <path d="M -274 -118 Q -292 -210 -242 -264 Q -120 -292 0 -292 Q 120 -292 242 -264 Q 292 -210 274 -118 L 264 -72 Q 0 -58 -264 -72 Z" fill={`url(#${id('candy')})`} {...O} strokeWidth={7} />
      <g clipPath={`url(#${id('hood')})`}>
        {[-1, 1].map((sd) => (
          <g key={sd} transform={`scale(${sd} 1)`}>
            <path
              d="M -4 -60 L -4 -196 C 18 -206 34 -232 24 -278 C 62 -254 74 -222 66 -192 C 92 -204 112 -232 104 -276 C 144 -250 156 -216 146 -182 C 176 -194 196 -220 192 -262 C 232 -232 238 -190 226 -158 C 254 -164 272 -182 278 -212 C 300 -180 300 -140 300 -60 Z"
              fill="#ff5a1f"
              stroke={OUTLINE}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <path d="M -4 -60 L -4 -170 C 18 -178 32 -200 30 -232 C 52 -212 58 -188 52 -164 C 80 -172 100 -196 100 -230 C 128 -206 134 -180 126 -154 C 156 -160 178 -184 182 -214 C 206 -188 208 -158 198 -130 C 226 -132 250 -146 262 -168 C 280 -140 284 -110 280 -60 Z" fill="#ffc93c" />
          </g>
        ))}
      </g>
      {/* blower */}
      <path d="M -62 -282 L 62 -282 L 56 -330 L -56 -330 Z" fill="#dfe4ea" {...O} />
      <path d="M -72 -330 L 72 -330 L 62 -372 L -62 -372 Z" fill="#d6282f" {...O} />
      {[-34, 0, 34].map((x) => <rect key={x} x={x - 12} y={-362} width={24} height={22} rx={5} fill="#2b2f3a" stroke={OUTLINE} strokeWidth={4} />)}
      <ellipse cx={0} cy={-128} rx={330} ry={170} fill={`url(#${id('bloom')})`} opacity={pulse * 0.8} />
      {/* no headlights, two promises */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <circle cx={sd * 196} cy={-206} r={47} fill="#14151c" {...O} strokeWidth={7} />
          <g transform={`rotate(${sd * -8 + Math.sin(t * 2.2 + sd) * 2} ${sd * 196} -210)`}>
            <rect x={sd * 196 - 52} y={-240} width={104} height={66} rx={6} fill="#c99a62" {...O} />
            <path d={`M ${sd * 196 - 44} -230 h 88`} stroke="#b48349" strokeWidth={5} />
            <text x={sd * 196} y={-187} textAnchor="middle" fontFamily="Anton" fontSize={50} fill="#1d1b24">IOU</text>
            <rect x={sd * 196 - 20} y={-256} width={40} height={22} fill="#e6e0d0" stroke={OUTLINE} strokeWidth={3} opacity={0.95} />
          </g>
        </g>
      ))}
      {/* Mike's teeth */}
      <path d="M -168 -186 Q 0 -146 168 -186 Q 172 -92 0 -78 Q -172 -92 -168 -186 Z" fill="#ffffff" {...O} strokeWidth={8} />
      <g clipPath={`url(#${id('grin')})`} stroke="#c4d2e2" strokeWidth={6}>
        {[-132, -96, -58, -20, 20, 58, 96, 132].map((x) => <line key={x} x1={x} y1={-190} x2={x * 0.92} y2={-70} />)}
        <path d="M -170 -140 Q 0 -104 170 -140" fill="none" />
      </g>
      {[[-116, -170, 0], [92, -118, 1.4]].map(([x, y, k]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${pulse * (0.5 + 1.1 * Math.abs(Math.sin(t * 2.6 + k)))}) rotate(${t * 40})`}>
          <path d={STAR} fill="#fff" stroke="#9cc9ff" strokeWidth={3} />
        </g>
      ))}
      {/* bumper and plate */}
      <path d="M -264 -76 Q 0 -58 264 -76 L 258 -36 Q 0 -20 -258 -36 Z" fill="#dfe4ea" {...O} strokeWidth={6} />
      <rect x={-82} y={-78} width={164} height={60} rx={9} fill="#ffffff" {...O} strokeWidth={6} />
      <text x={0} y={-33} textAnchor="middle" fontFamily="Anton" fontSize={44} letterSpacing={4} fill="#24345c">MIKE 1</text>
    </g>
  );
};

// ---------- the parking job ----------
const HOLE = 'M -352 0 L -372 -120 L -338 -210 L -380 -330 L -322 -420 L -340 -520 L -250 -590 L -190 -668 L -80 -690 L 10 -734 L 104 -690 L 214 -676 L 262 -588 L 346 -520 L 324 -410 L 382 -316 L 342 -206 L 374 -110 L 350 0 Z';

/** The wall, a moment ago. Drawn behind the car. */
export const WallHole: React.FC<{s: number}> = ({s}) => (
  <g>
    <path d={HOLE} fill="#cdb9a6" transform="translate(0 0) scale(1.06 1.05)" {...O} strokeWidth={7} />
    <path d={HOLE} fill="#18204a" {...O} strokeWidth={8} />
    {[[-250, -470, 4], [-290, -300, 3], [260, -480, 4], [300, -250, 3], [-150, -610, 3], [170, -610, 4], [40, -676, 3]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#fff" opacity={0.85} />)}
    {/* cracks running through the plaster */}
    <path
      d="M -372 -330 l -60 -26 l -34 20 l -56 -30 M -300 -560 l -40 -56 l -52 -10 M -60 -710 l -20 -62 l 26 -40 M 230 -650 l 50 -50 l -8 -44 M 380 -330 l 56 -34 l 40 14 M 362 -140 l 66 10 l 26 -20 M -360 -120 l -56 18 l -30 -16"
      stroke="#4b4570"
      strokeWidth={7}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray="400"
      strokeDashoffset={400 * (1 - clamp01(s / 0.18))}
    />
    {/* bricks still hanging on around the edge */}
    {[[-352, -60, 8], [-346, -170, -12], [-360, -300, 6], [-326, -400, -8], [-330, -500, 14], [-236, -584, -18], [-150, -666, 10], [40, -716, -6], [160, -680, 9], [250, -606, 22], [334, -500, -10], [338, -400, 8], [366, -300, -6], [350, -190, 12], [360, -80, -8]].map(([x, y, a]) => (
      <rect key={`${x}${y}`} x={x - 38} y={y - 18} width={76} height={36} rx={5} fill="#c4664a" {...O} strokeWidth={5} transform={`rotate(${a} ${x} ${y})`} />
    ))}
  </g>
);

/** Flying bricks, then dust settling. Drawn in front of the car. */
export const Rubble: React.FC<{s: number}> = ({s}) => (
  <g>
    {Array.from({length: 17}).map((_, i) => {
      const a = -Math.PI * (0.08 + 0.84 * hash01(i, 3));
      const v = 620 + 520 * hash01(i, 5);
      const x0 = (hash01(i, 7) - 0.5) * 420;
      const y0 = -300 - 200 * hash01(i, 9);
      const floor = 40 + 230 * hash01(i, 11);
      const g = 2300;
      const vy = Math.sin(a) * v;
      const land = (-vy + Math.sqrt(vy * vy + 2 * g * (floor - y0))) / g;
      const u = Math.min(s, land);
      const x = x0 + Math.cos(a) * v * u * 0.72;
      const y = y0 + vy * u + 0.5 * g * u * u;
      const w = 44 + 34 * hash01(i, 13);
      return <rect key={i} x={-w / 2} y={-w / 4} width={w} height={w / 2} rx={5} fill={i % 3 ? '#c4664a' : '#a94f38'} {...O} strokeWidth={5} transform={`translate(${x} ${y}) rotate(${(i % 2 ? 1 : -1) * u * 520 + i * 21})`} />;
    })}
    {s < 1.8 &&
      Array.from({length: 18}).map((_, i) => {
        const p = clamp01(s / (1.1 + 0.7 * hash01(i, 21)));
        const a = hash01(i, 23) * Math.PI * 2;
        const d = 120 + 330 * (1 - Math.pow(1 - p, 3));
        return <circle key={i} cx={Math.cos(a) * d * 1.15} cy={-260 + Math.sin(a) * d * 0.75 - p * 60} r={96 + 120 * p} fill={i % 2 ? '#d9d0c4' : '#c6bbad'} opacity={0.92 * Math.pow(1 - p, 1.3)} />;
      })}
  </g>
);
