import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Actor, ActorKey} from './rig/Actor';
import {CharacterDesign, DESIGNS} from './rig/designs';
import {clamp01, easeInOut} from './rig/library';
import {Background, BackgroundName, BackgroundVariant, SceneShade} from './scenes/Backgrounds';
import {Prop, PropKey, SceneProp, propStateAt} from './scenes/Props';
import {ChoiceEndCard, SeriesBadge, Stamps, Subtitles, TimedWord} from './ui/Overlays';
import {PlayerBack, PlayerConfig, PlayerFront, playerTurn, VIDEO} from './ui/Player';

loadFont({family: 'Fredoka', url: staticFile('fonts/Fredoka.woff2'), weight: '300 700'});
loadFont({family: 'Anton', url: staticFile('fonts/Anton.woff2'), weight: '400'});

// ---------- episode schema (episode.json) ----------
export type Shot =
  | {type: 'wide'}
  | {type: 'two'}
  | {type: 'medium'; on: string}
  | {type: 'close'; on: string}
  | {type: 'spot'; x: number; y: number; zoom?: number}; // cutaway to a prop

export type Placement = {id: string; x: number; y?: number; scale?: number; facing?: 1 | -1; design?: string | CharacterDesign; z?: number; cropY?: number; seed?: number}; // seed: when they blink (the builder picks one that avoids punchlines). z: draw order (default 1); cropY: hide everything below this height (someone sitting in a car)
export type EpisodeScene = {id: string; from: number; to: number; background: BackgroundName; variant?: BackgroundVariant; actors: Placement[]; props?: SceneProp[]; shot?: Shot; quiet?: boolean; subY?: number; player?: PlayerConfig}; // quiet: a plain cut, no flash or whoosh. player: the scene is a video on a tablet
export type EpisodeLine = {speaker: string; text: string; start: number; end: number; shot?: Shot; cut?: boolean};
export type Episode = {
  slug: string;
  series: string;
  part: string;
  nextPart: string;
  hero: string;
  fps: number;
  durationInFrames: number;
  freezeFrame: number;
  cast: Record<string, {design: string | CharacterDesign; track?: string}>;
  scenes: EpisodeScene[];
  lines: EpisodeLine[];
  keys: Record<string, ActorKey[]>;
  words: TimedWord[];
  sfx: {f: number; name: string; vol?: number; dur?: number}[];
  punches?: number[];
  stamps?: {f: number; text: string; color?: string; dur?: number; x?: number; y?: number; size?: number; soft?: boolean}[];
  flashes?: number[]; // blinding white flashes (e.g. glowing teeth)
  propKeys?: PropKey[]; // cues that change a prop, like bolting a part onto the car
  shakes?: {f: number; dur: number; amp: number; flat?: boolean}[]; // camera shake, amp in screen px; flat: a steady rumble
  music?: string;
  musicVolume?: number;
  vo: string;
  optionA: string;
  optionB: string;
  cta: string;
};

const FEET_Y = 1730;
const SHOT_BLEND = 14;

type Cam = {cx: number; cy: number; zoom: number};

const camFor = (shot: Shot, scene: EpisodeScene): Cam => {
  if (shot.type === 'spot') return {cx: shot.x, cy: shot.y, zoom: shot.zoom ?? 2};
  const find = (id: string) => scene.actors.find((a) => a.id === id) ?? scene.actors[0];
  const head = (a: Placement, k: number) => (a.y ?? FEET_Y) - k * (a.scale ?? 1);
  if (shot.type === 'medium') {
    const a = find(shot.on);
    return {cx: a.x, cy: head(a, 560), zoom: 1.5};
  }
  if (shot.type === 'close') {
    const a = find(shot.on);
    return {cx: a.x, cy: head(a, 730), zoom: 2.2};
  }
  if (shot.type === 'two') {
    const xs = scene.actors.map((a) => a.x);
    const a0 = scene.actors[0];
    return {cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: head(a0, 520), zoom: 1.22};
  }
  return {cx: 540, cy: 960, zoom: 1.02}; // a hair of overscan leaves room for the drift
};

const clampCam = (c: Cam): Cam => {
  const hw = 540 / c.zoom;
  const hh = 960 / c.zoom;
  return {zoom: c.zoom, cx: Math.min(1080 - hw, Math.max(hw, c.cx)), cy: Math.min(1920 - hh, Math.max(hh, c.cy))};
};

/** Camera at frame f: the active line's shot (or the scene's), eased from the previous shot unless it's a cut. */
const cameraAt = (ep: Episode, scene: EpisodeScene, f: number, fps: number): Cam => {
  const t = f / fps;
  const inScene = ep.lines.filter((l) => l.start * fps >= scene.from - 2 && l.start * fps < scene.to);
  let cur: Shot = scene.shot ?? {type: 'wide'};
  let prev: Shot = cur;
  let at = scene.from;
  let cut = true;
  for (const l of inScene) {
    if (l.start > t + 0.08) break;
    if (l.shot) {
      prev = cur;
      cur = l.shot;
      at = Math.round(l.start * fps) - 3;
      cut = !!l.cut;
    }
  }
  const fit = scene.player ? (c: Cam) => c : clampCam;
  const a = fit(camFor(prev, scene));
  const b = fit(camFor(cur, scene));
  const k = cut ? 1 : easeInOut(clamp01((f - at) / SHOT_BLEND));
  return {cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k, zoom: a.zoom + (b.zoom - a.zoom) * k};
};

const design = (d: string | CharacterDesign) => (typeof d === 'string' ? DESIGNS[d] : d);

export const CartoonCliffhanger: React.FC<Episode> = (ep) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frozen = frame >= ep.freezeFrame;
  const f = Math.min(frame, ep.freezeFrame - 1); // world clock stops at the freeze
  const scene = ep.scenes.find((s) => f >= s.from && f < s.to) ?? ep.scenes[ep.scenes.length - 1];
  const cam = cameraAt(ep, scene, f, fps);

  // zoom punch on comedic beats
  let punch = 1;
  for (const p of ep.punches ?? []) {
    const d = f - p;
    if (d >= 0 && d < 12) punch = Math.max(punch, 1 + 0.05 * Math.sin((Math.PI * d) / 12));
  }
  const drift = {x: Math.sin(f / 70) * 5, y: Math.cos(f / 90) * 4};
  const player = scene.player;
  let shake = 0;
  for (const s of ep.shakes ?? []) {
    const d = (f - s.f) / fps;
    if (d >= 0 && d < s.dur) shake = Math.max(shake, s.amp * (s.flat ? 1 : 1 - d / s.dur));
  }
  const jolt = {x: shake * Math.sin(f * 2.9), y: shake * Math.cos(f * 3.7)};
  if (player) shake = 0; // it's the tablet that shakes, not the video on it
  else {
    drift.x += jolt.x;
    drift.y += jolt.y;
  }
  // shaking needs overscan, or the clamp below would swallow it
  const z = cam.zoom * punch * (1 + shake / 480);
  // clamp after adding the drift, so the edge of the set can never slide into frame
  const aim = {cx: cam.cx - drift.x / z, cy: cam.cy - drift.y / z, zoom: z};
  const view = player ? aim : clampCam(aim); // inside a video box there are no edges to protect
  const worldTransform = `translate(540 960) scale(${z}) translate(${-view.cx} ${-view.cy})`;
  const a = (n: string) => staticFile(`${ep.slug}/${n}`);
  const pl = player ? propStateAt({id: 'player', state: player.state}, ep.propKeys ?? [], scene.from, f, fps) : null;
  const turn = pl ? playerTurn(pl.state, pl.since) : null;

  const world = (
        <g transform={worldTransform}>
          <Background name={scene.background} variant={scene.variant} t={f / fps} />
          {[
            ...(scene.props ?? []).map((pr, i) => ({
              z: pr.z ?? (pr.front ? 2 : 0),
              node: <Prop key={`p${i}`} p={pr} t={f / fps} sceneT={(f - scene.from) / fps} uid={`${scene.id}-p${i}`} {...propStateAt(pr, ep.propKeys ?? [], scene.from, f, fps)} />,
            })),
            ...scene.actors.map((p, i) => {
              const c = ep.cast[p.id];
              const spk = ep.words.filter((w) => w.speaker === p.id);
              return {
                z: p.z ?? 1,
                node: (
                  <g key={p.id} clipPath={p.cropY === undefined ? undefined : `url(#crop-${scene.id}-${p.id})`}>
                  {p.cropY === undefined ? null : <clipPath id={`crop-${scene.id}-${p.id}`}><rect x={-600} y={-400} width={2400} height={p.cropY + 400} /></clipPath>}
                  <g transform={`translate(${p.x} ${p.y ?? FEET_Y}) scale(${(p.facing ?? 1) * (p.scale ?? 1)} ${p.scale ?? 1})`}>
                    <Actor
                      design={design(p.design ?? c.design)}
                      keys={ep.keys[p.id] ?? []}
                      frame={f}
                      speech={spk.map((w) => ({start: w.start, end: w.end, text: w.word}))}
                      lines={ep.lines.filter((l) => l.speaker === p.id)}
                      audioSrc={c.track ? a(c.track) : undefined}
                      seed={p.seed ?? i * 3.7 + 1}
                      uid={`${scene.id}-${p.id}`}
                      facing={p.facing ?? 1}
                    />
                  </g>
                  </g>
                ),
              };
            }),
          ]
            .sort((m, n) => m.z - n.z)
            .map((d) => d.node)}
        </g>
  );

  return (
    <AbsoluteFill style={{backgroundColor: '#111'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        {player && pl && turn ? (
          <>
            <rect width={1080} height={1920} fill="#4a4470" />
            <g transform={`translate(${540 + jolt.x + drift.x * 0.5} ${960 + jolt.y + drift.y * 0.5}) rotate(${turn.rot}) scale(${turn.k}) translate(-540 -960)`}>
              <PlayerBack />
              <clipPath id="player-video"><rect x={VIDEO.x} y={VIDEO.y} width={VIDEO.w} height={VIDEO.h} /></clipPath>
              <g clipPath="url(#player-video)">{world}</g>
              <PlayerFront cfg={player} state={pl.state} since={pl.since} t={f / fps} sceneT={(f - scene.from) / fps} />
            </g>
          </>
        ) : (
          <>
            {world}
            <SceneShade />
          </>
        )}
      </svg>
      {/* blinding flashes */}
      {(ep.flashes ?? []).map((fl) => {
        const d = f - fl;
        if (d < 0 || d > 14 || frozen) return null;
        return <AbsoluteFill key={fl} style={{background: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #fffbe0 55%, rgba(255,251,224,0.85) 100%)', opacity: d < 3 ? 1 : 1 - (d - 3) / 11}} />;
      })}
      {/* scene-cut flash */}
      {f - scene.from < 2 && scene.from > 0 && !frozen && !scene.quiet ? <AbsoluteFill style={{background: 'white', opacity: 0.5}} /> : null}
      <AbsoluteFill style={{filter: frozen ? 'none' : undefined}} />
      <Stamps stamps={ep.stamps ?? []} hideFrom={ep.freezeFrame} />
      <Subtitles words={ep.words} hideFrom={ep.freezeFrame} cuts={ep.scenes.map((s) => s.from)} y={scene.subY ?? 1430} />
      <ChoiceEndCard freezeFrame={ep.freezeFrame} hero={ep.hero} optionA={ep.optionA} optionB={ep.optionB} cta={ep.cta} nextPart={ep.nextPart} />
      <SeriesBadge series={ep.series} part={ep.part} />

      {/* audio */}
      <Audio src={a(ep.vo)} />
      {ep.music && (
        <Audio
          src={a(ep.music)}
          volume={(fr) => (fr < ep.freezeFrame - 4 ? ep.musicVolume ?? 0.12 : Math.max(0, (ep.musicVolume ?? 0.12) * (1 - (fr - ep.freezeFrame + 4) / 4)))}
        />
      )}
      {ep.sfx.map((s, i) => (
        <Sequence key={i} from={s.f} durationInFrames={Math.round(fps * (s.dur ?? 3))}>
          <Audio src={a(`sfx/${s.name}.wav`)} volume={s.vol ?? 0.7} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
