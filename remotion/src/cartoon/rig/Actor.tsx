import React from 'react';
import {useVideoConfig} from 'remotion';
import {useAudioData, visualizeAudio, AudioData} from '@remotion/media-utils';
import {Character, RigState} from './Character';
import {CharacterDesign} from './designs';
import {
  EXPRESSIONS,
  ExpressionName,
  POSES,
  PoseName,
  blendFace,
  blendPose,
  blinkAt,
  clamp01,
  easeInOut,
  hash01,
} from './library';

/** A timeline key for one character. Any field left out keeps its previous value. */
export type ActorKey = {
  f: number; // frame
  expr?: ExpressionName;
  pose?: PoseName;
  look?: [number, number];
  turn?: number;
  jump?: boolean; // little hop with squash & stretch (good on "shocked")
};
export type SpeechSpan = {start: number; end: number; text?: string}; // seconds

export type ActorProps = {
  design: CharacterDesign;
  keys: ActorKey[];
  frame: number; // the (possibly frozen) clock
  speech: SpeechSpan[]; // this character's words (seconds)
  lines: SpeechSpan[]; // this character's whole lines (seconds), for gesture energy
  audioSrc?: string; // this character's own VO track (full timeline). Drives the mouth when present.
  seed: number;
  uid: string;
  facing?: 1 | -1; // lets the rig un-mirror text (name tags) on characters who face left
};

const EXPR_BLEND = 6;
const POSE_BLEND = 9;
const LOOK_BLEND = 5;

/** Value of a keyed field at frame f, blended from the previous value over `dur` frames. */
function keyed<T>(keys: ActorKey[], f: number, field: keyof ActorKey, fallback: T, dur: number): {a: T; b: T; t: number} {
  let prev: T = fallback;
  let cur: T = fallback;
  let at = -1e9;
  for (const k of keys) {
    if (k.f > f) break;
    const v = k[field] as unknown as T | undefined;
    if (v !== undefined) {
      prev = cur;
      cur = v;
      at = k.f;
    }
  }
  return {a: prev, b: cur, t: easeInOut(clamp01((f - at) / dur))};
}

const smoothWindow = (t: number, spans: SpeechSpan[], ramp: number) => {
  let v = 0;
  for (const s of spans) {
    if (t < s.start - ramp || t > s.end + ramp) continue;
    const up = clamp01((t - (s.start - ramp)) / ramp);
    const down = clamp01((s.end + ramp - t) / ramp);
    v = Math.max(v, Math.min(up, down));
  }
  return v;
};

/** Mouth from word timings only: syllable-rate flapping inside each word. */
const mouthFromWords = (t: number, words: SpeechSpan[]) => {
  for (const w of words) {
    if (t < w.start || t > w.end) continue;
    const len = (w.text ?? 'aaa').replace(/[^a-z]/gi, '').length;
    const syll = Math.max(1, Math.round(len / 3));
    const ph = ((t - w.start) / Math.max(0.05, w.end - w.start)) * syll * Math.PI;
    return {talk: 0.25 + 0.65 * Math.abs(Math.sin(ph)), viseme: 0.5 + 0.5 * Math.sin(ph * 1.7)};
  }
  return {talk: 0, viseme: 0.5};
};

/** Mouth from the character's own audio: low-band energy opens the jaw, high/low ratio picks wide vs round. */
const mouthFromAudio = (audio: AudioData, frame: number, fps: number) => {
  const sample = (fr: number) => {
    if (fr < 0) return {lo: 0, hi: 0};
    const v = visualizeAudio({fps, frame: fr, audioData: audio, numberOfSamples: 32});
    let lo = 0;
    let hi = 0;
    for (let i = 0; i < 8; i++) lo += v[i];
    for (let i = 8; i < 24; i++) hi += v[i];
    return {lo: lo / 8, hi: hi / 16};
  };
  const a = sample(frame - 1);
  const b = sample(frame);
  const c = sample(frame + 1);
  const lo = (a.lo + 2 * b.lo + c.lo) / 4;
  const hi = (a.hi + 2 * b.hi + c.hi) / 4;
  const talk = clamp01((lo - 0.012) * 9);
  const viseme = clamp01(hi / Math.max(0.0001, lo + hi) * 2.2);
  return {talk, viseme};
};

/** Hop: dip, spring up, soft landing. Eased between keys, so no frame snaps even in a tight close-up. */
const HOP: [number, number][] = [[0, 1], [4, 0.958], [9, 1.028], [14, 1.004], [17, 0.966], [21, 1.01], [25, 1]];
const hopAt = (d: number) => {
  if (d <= 0 || d >= 25) return {bob: 0, squash: 1};
  const i = HOP.findIndex(([f]) => f > d) - 1;
  const [f0, v0] = HOP[i];
  const [f1, v1] = HOP[i + 1];
  const air = clamp01((d - 4) / 12);
  return {bob: -46 * 4 * air * (1 - air), squash: v0 + (v1 - v0) * (0.5 - 0.5 * Math.cos((Math.PI * (d - f0)) / (f1 - f0)))};
};

const ActorInner: React.FC<ActorProps & {audio: AudioData | null}> = ({design, keys, frame, speech, lines, seed, uid, facing, audio}) => {
  const {fps} = useVideoConfig();
  const f = frame;
  const t = f / fps;

  // face
  const ex = keyed<ExpressionName>(keys, f, 'expr', 'neutral', EXPR_BLEND);
  const face = blendFace(EXPRESSIONS[ex.a], EXPRESSIONS[ex.b], ex.t);

  // pose (+ gesture energy while talking)
  const po = keyed<PoseName>(keys, f, 'pose', 'idle', POSE_BLEND);
  const pose = blendPose(POSES[po.a], POSES[po.b], po.t);
  const energy = smoothWindow(t, lines, 0.25);
  const wig = {L: {x: 0, y: 0}, R: {x: 0, y: 0}};
  if (pose.wiggle) {
    const w = pose.wiggle;
    const amt = (w.whenTalking ? energy : 1) * Math.abs(2 * po.t - 1);
    const ph = 2 * Math.PI * w.hz * t + seed;
    const dx = Math.sin(ph) * w.ax * amt;
    const dy = Math.sin(ph * 1.31 + 1.2) * w.ay * amt;
    if (w.arm === 'R' || w.arm === 'both') wig.R = {x: dx, y: dy};
    if (w.arm === 'L' || w.arm === 'both') wig.L = {x: w.arm === 'both' ? -dx : dx, y: w.arm === 'both' ? Math.sin(ph * 1.31 + 2.4) * w.ay * amt : dy};
  }

  // look + 3/4 turn
  const lk = keyed<[number, number]>(keys, f, 'look', [0.35, 0], LOOK_BLEND);
  const look = {x: lk.a[0] + (lk.b[0] - lk.a[0]) * lk.t, y: lk.a[1] + (lk.b[1] - lk.a[1]) * lk.t};
  const tu = keyed<number>(keys, f, 'turn', 0.35, 8);
  const turn = tu.a + (tu.b - tu.a) * tu.t;

  // mouth
  const m = audio ? mouthFromAudio(audio, f, fps) : mouthFromWords(t, speech);
  // gate audio-driven mouth to this character's own words (kills bleed / noise between lines)
  const gate = audio ? smoothWindow(t, speech, 0.06) : 1;
  const talk = m.talk * gate;

  // jump with squash & stretch
  let hop = 0;
  let squash = 1;
  for (const k of keys) {
    if (!k.jump) continue;
    const h = hopAt(f - k.f);
    hop += h.bob;
    squash *= h.squash;
  }

  // idle life
  const breath = Math.sin((2 * Math.PI * t) / 3.4 + seed);
  const sway = Math.sin((2 * Math.PI * t) / 5.3 + seed * 2) * 0.8 + energy * Math.sin(2 * Math.PI * 1.1 * t) * 0.7;
  const nod = talk * 2.2 + energy * Math.sin(2 * Math.PI * 1.7 * t + seed) * 1.5;
  const bob = -talk * 3;
  // hair follow-through: lags behind head tilt changes and bobs
  const tiltNow = pose.headTilt;
  const prevPose = blendPose(POSES[po.a], POSES[po.b], keyed<PoseName>(keys, f - 4, 'pose', 'idle', POSE_BLEND).t);
  const hairLag = (prevPose.headTilt - tiltNow) * 0.6 + Math.sin(2 * Math.PI * t * 0.7 + seed) * 0.6 - (hop + bob) * 0.05;

  // occasional glance-aways when idle and not keyed recently
  const glance = hash01(Math.floor(t / 1.7), seed + 4) > 0.82 && energy < 0.1 ? 0.3 : 0;

  const state: RigState = {
    face,
    pose,
    talk,
    viseme: m.viseme,
    blink: design.extras?.noBlink ? 0 : blinkAt(f, fps, seed),
    look: {x: look.x + glance, y: look.y},
    turn,
    t,
    hop,
    bob,
    squash,
    breath,
    sway,
    nod,
    hairLag,
    armWiggle: wig,
  };
  return <Character design={design} state={state} uid={uid} facing={facing ?? 1} />;
};

const ActorWithAudio: React.FC<ActorProps & {audioSrc: string}> = (p) => {
  const audio = useAudioData(p.audioSrc);
  return <ActorInner {...p} audio={audio} />;
};

/** Drop-in animated character. Give it keys + speech; audioSrc upgrades lip sync from word-timed to audio-driven. */
export const Actor: React.FC<ActorProps> = (p) =>
  p.audioSrc ? <ActorWithAudio {...p} audioSrc={p.audioSrc} /> : <ActorInner {...p} audio={null} />;
