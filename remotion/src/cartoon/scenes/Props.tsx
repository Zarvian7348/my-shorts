import React from 'react';
import {OUTLINE} from '../rig/designs';
import {clamp01, easeOutBack, hash01} from '../rig/library';
import {CarBack, CarFront, CarFrontBack, CarSide, CarState, Rubble, Since, WallHole} from './Car';
import {PlayerState} from '../ui/Player';
import {BuildCloud, HouseState, Mansion, Poof, Shack, Zap} from './House';

// Set dressing placed by a scene's "props" list in draft.json. (x, y) is where the prop touches the floor.
export type PropName = 'skateboard' | 'cashRain' | 'suitcase' | 'car' | 'carFront' | 'wallHole' | 'rubble' | 'speedLines' | 'mansion' | 'shack' | 'buildCloud' | 'poof' | 'zap';
/** Everything a line can switch on a prop (or on the video player, whose id is "player"). */
export type PropState = CarState & HouseState & PlayerState;
export type SceneProp = {
  name: PropName;
  id?: string; // lets a line change this prop's state mid-scene (see PropKey)
  state?: PropState;
  layer?: 'back' | 'front'; // cars: draw the far side and the near side separately, with the driver in between
  z?: number; // draw order; characters are at 1, props default to 0 (2 with front)
  crash?: boolean; // carFront: bursts in instead of just standing there
  x?: number;
  y?: number;
  scale?: number;
  rot?: number;
  front?: boolean; // draw in front of the characters
  from?: number; // seconds after the scene starts
  dur?: number; // seconds it lasts
  wobble?: boolean; // skateboard only: nearly falls over
};

const O = {stroke: OUTLINE, strokeWidth: 6, strokeLinejoin: 'round' as const};

/** Mike's current vehicle, leaning on the wall. Four axles, three wheels. */
const Skateboard: React.FC<{t: number}> = ({t}) => {
  const wheel = (x: number, y: number) => (
    <g key={`${x}${y}`}>
      <rect x={x - 17} y={y - 27} width={34} height={54} rx={12} fill="#ffd86b" {...O} strokeWidth={5} />
      <circle cx={x} cy={y} r={7} fill="#7d848e" stroke={OUTLINE} strokeWidth={3} />
    </g>
  );
  return (
    <g>
      <ellipse cx={0} cy={0} rx={90} ry={14} fill="#000" opacity={0.2} />
      <rect x={-66} y={-420} width={132} height={420} rx={64} fill="#1fa7a0" {...O} />
      <rect x={-52} y={-406} width={104} height={392} rx={52} fill="none" stroke="#7fe0d6" strokeWidth={5} opacity={0.7} />
      <path d="M 12 -392 L -30 -330 L -4 -330 L -18 -290 L 32 -348 L 4 -348 Z" fill="#ffd400" stroke={OUTLINE} strokeWidth={4} strokeLinejoin="round" />
      {/* cracks and tape: it has seen things */}
      <path d="M -60 -222 l 24 10 l 14 -12 l 22 14 l 18 -12 l 22 12" stroke="#0d5c58" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(-9 0 -214)">
        <rect x={-74} y={-228} width={148} height={30} fill="#b9c0c8" stroke={OUTLINE} strokeWidth={4} />
        <path d="M -60 -228 v 30 M -30 -228 v 30 M 0 -228 v 30 M 30 -228 v 30 M 60 -228 v 30" stroke="#9aa2ab" strokeWidth={3} />
      </g>
      {[-300, -96].map((y) => <rect key={y} x={-78} y={y - 11} width={156} height={22} rx={9} fill="#8a919b" {...O} strokeWidth={5} />)}
      {wheel(-84, -300)}
      {wheel(84, -300)}
      {wheel(-84, -96)}
      {/* missing wheel: bare axle, cobweb */}
      <rect x={74} y={-102} width={30} height={12} rx={4} fill="#c7ccd2" stroke={OUTLINE} strokeWidth={4} />
      <path d="M 104 -96 l 40 -34 M 104 -96 l 48 0 M 104 -96 l 40 34 M 122 -112 q 8 16 0 32 M 136 -124 q 14 28 0 56" stroke="#ffffff" strokeWidth={3} fill="none" opacity={0.85} />
      {/* number plate on a string */}
      <g transform={`rotate(${Math.sin(t * 1.8) * 3} 0 -196)`}>
        <path d="M -34 -184 L -34 -168 M 34 -184 L 34 -168" stroke={OUTLINE} strokeWidth={4} />
        <rect x={-62} y={-170} width={124} height={52} rx={8} fill="#ffffff" {...O} strokeWidth={5} />
        <text x={0} y={-130} textAnchor="middle" fontFamily="Anton" fontSize={36} letterSpacing={3} fill="#24345c">MIKE 1</text>
      </g>
    </g>
  );
};

/** Falling bills. The front layer keeps clear of the middle-left, where the hero's face is. */
const CashRain: React.FC<{t: number; life: number; front: boolean}> = ({t, life, front}) => (
  <g>
    {Array.from({length: 26}).map((_, i) => {
      const start = hash01(i, 2) * Math.max(0.1, life - 1.2);
      const p = (t - start) / 1.9;
      if (p < 0 || p > 1) return null;
      if (front && i % 3) return null;
      const h = hash01(i, 5);
      const x = (front ? (h < 0.35 ? 20 + h * 300 : 560 + h * 480) : 40 + h * 1000) + Math.sin(p * 9 + i) * (front ? 20 : 46);
      const flip = Math.cos(p * 13 + i * 2);
      return (
        <g key={i} transform={`translate(${x} ${250 + p * 1750}) rotate(${Math.sin(p * 7 + i) * 38}) scale(1 ${0.35 + 0.65 * Math.abs(flip)})`}>
          <rect x={-52} y={-26} width={104} height={52} rx={6} fill={flip > 0 ? '#8fd694' : '#74c07c'} stroke={OUTLINE} strokeWidth={5} />
          <circle r={14} fill="#c9f0cb" stroke="#3f9a57" strokeWidth={3} />
          <text y={9} textAnchor="middle" fontFamily="Anton" fontSize={24} fill="#2f7d4a">$</text>
        </g>
      );
    })}
  </g>
);

const Suitcase: React.FC = () => (
  <g>
    <ellipse cx={0} cy={0} rx={120} ry={16} fill="#000" opacity={0.18} />
    <path d="M -46 -300 V -392 H 46 V -300" stroke={OUTLINE} strokeWidth={20} fill="none" strokeLinejoin="round" />
    <path d="M -46 -300 V -392 H 46 V -300" stroke="#c9ced6" strokeWidth={10} fill="none" strokeLinejoin="round" />
    <circle cx={-72} cy={-10} r={14} fill="#222" />
    <circle cx={72} cy={-10} r={14} fill="#222" />
    <rect x={-108} y={-306} width={216} height={290} rx={30} fill="#ff7fa8" {...O} />
    {[-60, -20, 20, 60].map((x) => <line key={x} x1={x} y1={-292} x2={x} y2={-30} stroke="#e0608c" strokeWidth={7} strokeLinecap="round" />)}
    <g transform="rotate(-10 -38 -210)">
      <rect x={-88} y={-240} width={96} height={56} rx={8} fill="#fff" {...O} strokeWidth={4} />
      <rect x={-88} y={-240} width={32} height={56} fill="#2f5db8" />
      <rect x={-24} y={-240} width={32} height={56} fill="#d6282f" />
      <rect x={-88} y={-240} width={96} height={56} rx={8} fill="none" {...O} strokeWidth={4} />
    </g>
    <path d="M 44 -112 c -22 -30 -52 2 0 40 c 52 -38 22 -70 0 -40 Z" fill="#ffd400" stroke={OUTLINE} strokeWidth={4} />
  </g>
);

/** A cue that changes a prop: from frame f on, its state includes `set`. */
export type PropKey = {f: number; id: string; set: PropState};

/** A prop's state at frame f, plus how long ago each part of it changed (only this scene's cues count). */
export const propStateAt = (p: Pick<SceneProp, 'id' | 'state'>, keys: PropKey[], sceneFrom: number, f: number, fps: number): {state: PropState; since: Since} => {
  const state: Record<string, unknown> = {...(p.state ?? {})};
  const at: Record<string, number> = {};
  for (const k of keys) {
    if (k.id !== p.id || k.f < sceneFrom || k.f > f) continue;
    for (const [key, v] of Object.entries(k.set)) {
      state[key] = v;
      at[key] = k.f;
    }
  }
  return {state: state as PropState, since: (key) => (key in at ? (f - at[key]) / fps : 999)};
};

const SpeedLines: React.FC<{t: number}> = ({t}) => (
  <g>
    {Array.from({length: 20}).map((_, i) => {
      const w = 160 + 260 * hash01(i, 3);
      const x = 1240 - ((t * (2300 + 900 * hash01(i, 5)) + i * 311) % 1900);
      const y = 250 + hash01(i, 7) * 1000;
      return <rect key={i} x={x} y={y} width={w} height={6 + 7 * hash01(i, 9)} rx={6} fill="#ffffff" opacity={0.28 + 0.4 * hash01(i, 11)} />;
    })}
  </g>
);

const none: Since = () => 999;

export const Prop: React.FC<{p: SceneProp; t: number; sceneT: number; state?: PropState; since?: Since; uid?: string}> = ({p, t, sceneT, state, since = none, uid = 'prop'}) => {
  const local = sceneT - (p.from ?? 0);
  if (local < 0 || (p.dur !== undefined && local > p.dur)) return null;
  if (p.name === 'speedLines') return <SpeedLines t={t} />;
  if (p.name === 'cashRain') return <CashRain t={local} life={p.dur ?? 4} front={!!p.front} />;
  return (
    <g transform={`translate(${p.x ?? 540} ${p.y ?? 1730}) rotate(${p.rot ?? 0}) scale(${p.scale ?? 1})`}>
      {p.name === 'skateboard' && (
        // slips down the wall, catches itself, and trembles there
        <g transform={`rotate(${p.wobble ? 7 * Math.min(1, Math.max(0, (local - 0.45) / 0.14)) + Math.exp(-Math.max(0, local - 0.59) * 5) * Math.sin(local * 34) * (local > 0.59 ? 4 : 0) : 0})`}>
          <Skateboard t={t} />
        </g>
      )}
      {p.name === 'suitcase' && <Suitcase />}
      {p.name === 'car' && (
        <>
          {p.layer !== 'front' && <CarBack state={state ?? p.state ?? {}} since={since} t={t} />}
          {p.layer !== 'back' && <CarSide state={state ?? p.state ?? {}} since={since} t={t} uid={uid} />}
        </>
      )}
      {p.name === 'carFront' && (
        <g transform={p.crash ? `translate(0 ${10 * Math.exp(-local * 6) * Math.sin(local * 40)}) rotate(${-3 + 5 * Math.exp(-local * 5) * Math.sin(local * 26)}) scale(${0.7 + 0.3 * easeOutBack(clamp01(local / 0.2))})` : ''}>
          {p.layer !== 'front' && <CarFrontBack t={t} />}
          {p.layer !== 'back' && <CarFront t={t} uid={uid} cracked={p.crash} />}
        </g>
      )}
      {p.name === 'mansion' && <Mansion state={state ?? p.state ?? {}} since={since} t={t} uid={uid} />}
      {p.name === 'shack' && <Shack t={t} uid={uid} />}
      {p.name === 'buildCloud' && <BuildCloud s={local} t={t} />}
      {p.name === 'poof' && <Poof s={local} />}
      {p.name === 'zap' && <Zap t={t} layer={p.layer} />}
      {p.name === 'wallHole' && <WallHole s={local} />}
      {p.name === 'rubble' && <Rubble s={local} />}
    </g>
  );
};
