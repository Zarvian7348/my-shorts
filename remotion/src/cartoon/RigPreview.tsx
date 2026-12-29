import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Actor, ActorKey} from './rig/Actor';
import {DESIGNS} from './rig/designs';
import {ExpressionName, PoseName} from './rig/library';
import {Background, BackgroundName, BackgroundVariant, SceneShade} from './scenes/Backgrounds';
import {Prop, SceneProp} from './scenes/Props';
import {SeriesBadge} from './ui/Overlays';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka.woff2'), weight: '300 700'});
loadFont({family: 'Anton', url: staticFile('fonts/Anton.woff2'), weight: '400'});

// Cycles every expression + pose on two characters so the rig can be checked at a glance.
// Each step is 45 frames (1.5 s); the characters "talk" during the middle of each step.
export const PREVIEW_STEPS: {expr: ExpressionName; pose: PoseName; bg: BackgroundName}[] = [
  {expr: 'neutral', pose: 'idle', bg: 'bedroom'},
  {expr: 'happy', pose: 'wave', bg: 'bedroom'},
  {expr: 'tired', pose: 'phone', bg: 'bedroom'},
  {expr: 'panicked', pose: 'panicHead', bg: 'bathroom'},
  {expr: 'shocked', pose: 'armsUp', bg: 'bathroom'},
  {expr: 'sad', pose: 'facepalm', bg: 'bathroom'},
  {expr: 'smug', pose: 'point', bg: 'cafe'},
  {expr: 'flirty', pose: 'thinking', bg: 'cafe'},
  {expr: 'angry', pose: 'hips', bg: 'street'},
  {expr: 'happy', pose: 'shrug', bg: 'street'},
  {expr: 'neutral', pose: 'explain', bg: 'airport'},
  {expr: 'shocked', pose: 'clutchChest', bg: 'airport'},
];
export const STEP = 45;

const keysFor = (offset: number): ActorKey[] =>
  PREVIEW_STEPS.map((s, i) => ({
    f: i * STEP + offset,
    expr: PREVIEW_STEPS[(i + offset) % PREVIEW_STEPS.length].expr,
    pose: PREVIEW_STEPS[(i + offset) % PREVIEW_STEPS.length].pose,
    jump: s.expr === 'shocked' && offset === 0,
  }));

const speech = (who: number) =>
  PREVIEW_STEPS.flatMap((_, i) => {
    const s = (i * STEP + 12 + who * 10) / 30;
    return [0, 1, 2, 3].map((k) => ({start: s + k * 0.22, end: s + k * 0.22 + 0.18, text: 'blabla'}));
  });

export const RigPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.min(PREVIEW_STEPS.length - 1, Math.floor(frame / STEP));
  const s = PREVIEW_STEPS[step];
  const mikeKeys = React.useMemo(() => keysFor(0), []);
  const chloeKeys = React.useMemo(() => keysFor(1), []);
  const sp0 = React.useMemo(() => speech(0), []);
  const sp1 = React.useMemo(() => speech(1), []);
  return (
    <AbsoluteFill style={{background: '#111'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <Background name={s.bg} t={frame / fps} />
        <g transform="translate(300 1730) scale(0.95)">
          <Actor design={DESIGNS.mike} keys={mikeKeys} frame={frame} speech={sp0} lines={sp0} seed={1} uid="pm" />
        </g>
        <g transform="translate(790 1730) scale(-0.92 0.92)">
          <Actor design={DESIGNS.chloe} keys={chloeKeys} frame={frame} speech={sp1} lines={sp1} seed={4} uid="pc" />
        </g>
        <SceneShade />
      </svg>
      <div style={{position: 'absolute', bottom: 70, width: '100%', textAlign: 'center', fontFamily: 'Fredoka', fontWeight: 700, fontSize: 48, color: 'white', WebkitTextStroke: '10px #111', paintOrder: 'stroke fill'}}>
        MIKE: {s.expr.toUpperCase()} · {s.pose.toUpperCase()}
      </div>
      <SeriesBadge series="OPERATION PARIS" part="RIG TEST" />
    </AbsoluteFill>
  );
};

// ---------- lineup: any characters in any pose, for checking designs at full size ----------
export type LineupItem = {design: string; pose: PoseName; expr: ExpressionName; x: number; y?: number; scale?: number; facing?: 1 | -1; talk?: boolean; z?: number};
export const RigLineup: React.FC<{bg?: BackgroundName; variant?: BackgroundVariant; items?: LineupItem[]; props?: SceneProp[]}> = ({bg = 'gym', variant, items = [], props = []}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const span = [{start: 0, end: 60, text: 'bla'}];
  return (
    <AbsoluteFill style={{background: '#111'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <Background name={bg} variant={variant} t={frame / fps} />
        {[...props.map((p, i) => ({z: p.z ?? (p.front ? 2 : 0), node: <Prop key={`p${i}`} p={p} t={frame / fps} sceneT={frame / fps} uid={`lp${i}`} />})), ...items.map((it, i) => ({z: it.z ?? 1, node: (
          <g key={i} transform={`translate(${it.x} ${it.y ?? 1730}) scale(${(it.facing ?? 1) * (it.scale ?? 1)} ${it.scale ?? 1})`}>
            <Actor design={DESIGNS[it.design]} keys={[{f: -100, expr: it.expr, pose: it.pose}]} frame={frame} speech={it.talk ? span : []} lines={it.talk ? span : []} seed={i * 3.7 + 1} uid={`lu${i}`} facing={it.facing ?? 1} />
          </g>
        )}))].sort((m, n) => m.z - n.z).map((d) => d.node)}
      </svg>
    </AbsoluteFill>
  );
};
