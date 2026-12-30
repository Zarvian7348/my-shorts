import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export const ROUNDED = 'Fredoka';
export const CONDENSED = 'Anton';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Top-right stacked series badge, on every frame. Charcoal title block + yellow episode block. */
export const SeriesBadge: React.FC<{series: string; part: string}> = ({series, part}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  // a soft shine sweeps across the badge every 4 seconds
  const cycle = (frame % (fps * 4)) / (fps * 4);
  const shine = interpolate(cycle, [0, 0.18], [-120, 120], clamp);
  return (
    <div style={{position: 'absolute', top: 120, right: 36, display: 'flex', flexDirection: 'column', alignItems: 'flex-end'}}>
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: '#232428',
          color: 'white',
          fontFamily: CONDENSED,
          fontSize: 50,
          letterSpacing: 2,
          lineHeight: 1,
          padding: '16px 24px 14px',
          borderRadius: '10px 10px 0 10px',
          boxShadow: '0 8px 22px rgba(0,0,0,0.35)',
          textTransform: 'uppercase',
        }}
      >
        {series}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(100deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0) 60%)',
            transform: `translateX(${shine}%)`,
          }}
        />
      </div>
      <div
        style={{
          background: '#ffd400',
          color: '#111',
          fontFamily: CONDENSED,
          fontSize: 44,
          letterSpacing: 2,
          lineHeight: 1,
          padding: '12px 22px 10px',
          borderRadius: '0 0 10px 10px',
          boxShadow: '0 8px 22px rgba(0,0,0,0.3)',
          textTransform: 'uppercase',
        }}
      >
        {part}
      </div>
    </div>
  );
};

export type TimedWord = {word: string; start: number; end: number; speaker?: string};
type Chunk = {text: string; start: number; end: number};

/** Group words into short subtitle chunks (≤3 words, ≤18 chars) that never cross a line/speaker change. */
export const buildChunks = (words: TimedWord[], untilSec: number): Chunk[] => {
  const out: Chunk[] = [];
  let cur: TimedWord[] = [];
  const flush = () => {
    if (cur.length) out.push({text: cur.map((w) => w.word).join(' '), start: cur[0].start, end: cur[cur.length - 1].end});
    cur = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w.start >= untilSec) break;
    const prev = cur[cur.length - 1];
    const len = cur.map((x) => x.word).join(' ').length + w.word.length + 1;
    if (prev && (prev.speaker !== w.speaker || w.start - prev.end > 0.35 || cur.length >= 3 || len > 18)) flush();
    cur.push(w);
    if (/[.!?]$/.test(w.word)) flush();
  }
  flush();
  return out;
};

/** Bold rounded white subtitles, thick black outline, lower third. */
export const Subtitles: React.FC<{words: TimedWord[]; hideFrom: number; cuts?: number[]; y?: number}> = ({words, hideFrom, cuts = [], y = 1430}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const chunks = React.useMemo(() => buildChunks(words, hideFrom / fps), [words, hideFrom, fps]);
  if (frame >= hideFrom) return null;
  const t = frame / fps;
  // a finished subtitle never hangs over into the next scene
  const nextCut = (end: number) => cuts.map((c) => c / fps).find((c) => c > end - 0.08) ?? Infinity;
  const i = chunks.findIndex((c, k) => t >= c.start && t < Math.min(chunks[k + 1]?.start ?? Infinity, c.end + 0.35, nextCut(c.end)));
  if (i < 0) return null;
  const c = chunks[i];
  const local = frame - Math.round(c.start * fps);
  const s = spring({frame: local, fps, config: {damping: 14, stiffness: 260}});
  const text = c.text.replace(/["“”]/g, '').toUpperCase();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          top: y - 70,
          left: 70,
          right: 140,
          textAlign: 'center',
          fontFamily: ROUNDED,
          fontWeight: 700,
          fontSize: text.length > 14 ? 88 : 100,
          lineHeight: 1.08,
          color: 'white',
          WebkitTextStroke: '18px #111',
          paintOrder: 'stroke fill',
          textShadow: '0 7px 0 rgba(0,0,0,0.55)',
          transform: `scale(${interpolate(s, [0, 1], [0.82, 1])}) translateY(${interpolate(s, [0, 1], [14, 0])}px)`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

const ChoiceCard: React.FC<{tag: string; text: string; color: string; top: number; appear: number; tilt: number}> = ({tag, text, color, top, appear, tilt}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < appear) return null;
  const s = spring({frame: frame - appear, fps, config: {damping: 10, stiffness: 190}});
  const pulse = 0.5 + 0.5 * Math.sin(((frame - appear) / fps) * Math.PI * 2 * 0.9);
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 110,
        width: 830,
        borderRadius: 34,
        overflow: 'hidden',
        background: 'white',
        border: '8px solid #111',
        boxShadow: `0 14px 0 #111, 0 0 ${30 + 40 * pulse}px ${color}`,
        transform: `rotate(${tilt * s}deg) scale(${interpolate(s, [0, 1], [0.3, 1])})`,
        opacity: Math.min(1, s * 1.5),
      }}
    >
      <div
        style={{
          background: color,
          color: 'white',
          fontFamily: CONDENSED,
          fontSize: 58,
          letterSpacing: 3,
          padding: '10px 0 6px',
          textAlign: 'center',
          WebkitTextStroke: '8px #111',
          paintOrder: 'stroke fill',
        }}
      >
        {tag}
      </div>
      <div style={{fontFamily: ROUNDED, fontWeight: 700, fontSize: 56, lineHeight: 1.12, color: '#111', padding: '20px 34px 26px', textAlign: 'center', textWrap: 'balance'} as React.CSSProperties}>
        {text}
      </div>
    </div>
  );
};

/** Big rubber-stamp callout ("YOU PICKED A ✅", "BANNED 🚫") that slams in, holds, then fades. */
export const Stamps: React.FC<{stamps: {f: number; text: string; color?: string; dur?: number; x?: number; y?: number; size?: number; soft?: boolean}[]; hideFrom: number}> = ({stamps, hideFrom}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame >= hideFrom) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {stamps.map((st, i) => {
        const d = frame - st.f;
        const dur = Math.round((st.dur ?? 1.8) * fps);
        if (d < 0 || d > dur) return null;
        const s = spring({frame: d, fps, config: {damping: 13, stiffness: 320}});
        const out = interpolate(d, [dur - 6, dur], [1, 0], clamp);
        const color = st.color ?? '#ff3b4e';
        const k = (st.size ?? 120) / 120; // x: centre (540), y: top (330), size: font px (120)
        return (
          <div key={i} style={{position: 'absolute', top: st.y ?? 330, left: (st.x ?? 540) - 540, width: '100%', display: 'flex', justifyContent: 'center', opacity: out}}>
            <div
              style={{
                fontFamily: CONDENSED,
                fontSize: 120 * k,
                letterSpacing: 4 * k,
                whiteSpace: 'nowrap',
                color,
                border: `${14 * k}px solid ${color}`,
                borderRadius: 26 * k,
                padding: `${6 * k}px ${40 * k}px 0`,
                background: 'rgba(255,255,255,0.92)',
                transform: `rotate(${i % 2 ? 6 : -7}deg) scale(${st.soft ? 1.25 - 0.25 * s : Math.max(0.88, 2.6 - 1.6 * s)})`,
                boxShadow: '0 12px 0 rgba(0,0,0,0.45)',
              }}
            >
              {st.text}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** The frozen final 5 seconds: flash, title, two choice cards, comment CTA. */
export const ChoiceEndCard: React.FC<{freezeFrame: number; hero: string; optionA: string; optionB: string; cta: string; nextPart: string}> = ({
  freezeFrame,
  hero,
  optionA,
  optionB,
  cta,
  nextPart,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < freezeFrame) return null;
  const local = frame - freezeFrame;
  const flash = local < 2 ? 0.95 : interpolate(local, [2, 7], [0.7, 0], clamp);
  const dim = interpolate(local, [2, 8], [0, 0.55], clamp);
  const title = spring({frame: local - 3, fps, config: {damping: 11}});
  const ctaS = spring({frame: local - 24, fps, config: {damping: 12}});
  const bounce = Math.abs(Math.sin((local / fps) * Math.PI * 2)) * 20;
  const [pre, post] = cta.toUpperCase().includes(nextPart.toUpperCase())
    ? [cta.toUpperCase().split(nextPart.toUpperCase())[0], cta.toUpperCase().split(nextPart.toUpperCase())[1]]
    : [cta.toUpperCase(), ''];
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: `rgba(10,8,20,${dim})`}} />
      <div
        style={{
          position: 'absolute',
          top: 430,
          width: '100%',
          textAlign: 'center',
          fontFamily: ROUNDED,
          fontWeight: 700,
          fontSize: 78,
          padding: '0 60px',
          color: '#ffd400',
          WebkitTextStroke: '16px #111',
          paintOrder: 'stroke fill',
          transform: `scale(${title}) rotate(-2deg)`,
        }}
      >
        WHAT SHOULD {hero.toUpperCase()} DO?
      </div>
      <ChoiceCard tag="OPTION A" text={optionA} color="#2f7cf6" top={600} appear={freezeFrame + 8} tilt={-1.5} />
      <ChoiceCard tag="OPTION B" text={optionB} color="#ff3b4e" top={930} appear={freezeFrame + 16} tilt={1.5} />
      <div
        style={{
          position: 'absolute',
          top: 1290,
          left: 90,
          right: 140,
          textAlign: 'center',
          fontFamily: ROUNDED,
          fontWeight: 700,
          fontSize: 66,
          lineHeight: 1.1,
          color: 'white',
          WebkitTextStroke: '14px #111',
          paintOrder: 'stroke fill',
          opacity: ctaS,
          transform: `scale(${interpolate(ctaS, [0, 1], [0.6, 1])})`,
        }}
      >
        {pre}
        {post !== '' || pre !== cta.toUpperCase() ? <span style={{color: '#ffd400'}}>{nextPart.toUpperCase()}</span> : null}
        {post}
        <div style={{fontSize: 84, transform: `translateY(${bounce}px)`}}>👇</div>
      </div>
      <AbsoluteFill style={{background: 'white', opacity: flash}} />
    </AbsoluteFill>
  );
};
