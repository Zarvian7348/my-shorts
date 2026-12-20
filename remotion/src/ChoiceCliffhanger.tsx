import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  Easing,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {noise2D} from '@remotion/noise';
import {loadFont} from '@remotion/fonts';

// Fonts are bundled locally: headless Chrome can't fetch Google Fonts through some proxies.
const ANTON = 'Anton';
const INTER = 'Inter';
loadFont({family: ANTON, url: staticFile('fonts/Anton.woff2'), weight: '400'});
loadFont({family: INTER, url: staticFile('fonts/Inter.woff2'), weight: '100 900'});

// ---------- types ----------
export type Word = {word: string; start: number; end: number};
export type Scene = {
  id: string;
  from: number;
  to: number;
  framing: 'PHONE' | 'MIRROR' | 'DOOR' | 'LUXURY';
  image: string;
  light: 'phone' | 'bathroom' | 'door' | 'luxury';
  phone?: 'catfish' | 'flight' | 'text';
  stamp?: string;
  squash?: [number, number];
  shake?: number;
  redPulse?: boolean;
};
export type ScriptProps = {
  slug: string;
  fps: number;
  durationInFrames: number;
  freezeFrame: number;
  scenes: Scene[];
  cuts: number[];
  punchFrames: number[];
  yellowWords: string[];
  editedFrame: number;
  heavilyFrame: number;
  flightFrame: number;
  herTextFrame: number;
  typingFrame: number;
  kegFrame: number;
  countdownFrame: number;
  planeFrame: number;
  optionAFrame: number;
  optionBFrame: number;
  ctaFrame: number;
  herName: string;
  herText: string;
  countdown: string;
  optionA: string;
  optionB: string;
  cta: string;
  words: Word[];
};

const YELLOW = '#ffe600';
const GREEN = '#00ffa3';
const RED = '#ff2d55';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ---------- camera ----------
const punchScale = (f: number, punches: number[]) => {
  let s = 1;
  for (const p of punches) {
    const d = f - p;
    if (d < 0 || d > 16) continue;
    const v =
      d < 4
        ? interpolate(d, [0, 4], [1, 1.08], {...clamp, easing: Easing.out(Easing.quad)})
        : interpolate(d, [4, 16], [1.08, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
    s = Math.max(s, v);
  }
  return s;
};

const POVCamera: React.FC<{
  f: number;
  scene: Scene;
  punches: number[];
  children: React.ReactNode;
}> = ({f, scene, punches, children}) => {
  const amp = scene.shake ?? 1;
  const x = noise2D('x', f * 0.025, 0) * 6 * amp + noise2D('jx', f * 0.45, 0) * 1.5 * amp;
  const y = noise2D('y', f * 0.025, 1) * 6 * amp + noise2D('jy', f * 0.45, 1) * 1.5 * amp;
  const r = noise2D('r', f * 0.02, 2) * 0.6 * amp;
  const push = interpolate(f, [scene.from, scene.to], [1.06, 1.12], clamp);
  const s = push * punchScale(f, punches);

  // squash gag: sucking in the gut squeezes the frame, the pulled muscle snaps it back
  let sx = 1;
  if (scene.squash) {
    const [a, b] = scene.squash;
    sx =
      f < b
        ? interpolate(f, [a, a + 8], [1, 0.9], {...clamp, easing: Easing.out(Easing.back(2))})
        : interpolate(f, [b, b + 6], [0.9, 1.04], {...clamp, easing: Easing.out(Easing.elastic(2))});
  }

  // whip-pan in on every other cut
  const cutIdx = Math.max(0, punches.indexOf(scene.from));
  const sinceCut = f - scene.from;
  const whip = scene.from > 0 && cutIdx % 2 === 1 && sinceCut < 7;
  const whipX = whip ? interpolate(sinceCut, [0, 6], [-140, 0], {...clamp, easing: Easing.out(Easing.cubic)}) : 0;
  const blur = whip ? interpolate(sinceCut, [0, 6], [28, 0], clamp) : 0;

  return (
    <AbsoluteFill
      style={{
        transform: `translate(${x + whipX}px, ${y}px) rotate(${r}deg) scale(${s * sx}, ${s})`,
        filter: blur ? `blur(${blur}px)` : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

// ---------- lighting ----------
const Lighting: React.FC<{f: number; scene: Scene}> = ({f, scene}) => {
  const flickerSeed = Math.floor(f / 2);
  const flicker =
    scene.light === 'bathroom' && noise2D('flk', flickerSeed * 0.37, 7) > 0.72 ? 0.35 : 0;
  const red = scene.redPulse ? 0.18 + 0.14 * Math.sin(f * 0.45) : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {scene.light === 'bathroom' && (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(210,255,220,0.45), rgba(120,200,140,0.12) 55%, rgba(0,0,0,0) 80%)',
            mixBlendMode: 'screen',
          }}
        />
      )}
      {scene.light === 'phone' && (
        <AbsoluteFill
          style={{
            background: 'radial-gradient(ellipse 70% 50% at 50% 55%, rgba(60,140,255,0.35), rgba(0,0,0,0) 75%)',
            mixBlendMode: 'screen',
          }}
        />
      )}
      {scene.light === 'door' && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(0deg, rgba(255,140,40,${0.35 + 0.12 * Math.sin(f * 0.12)}) 0%, rgba(255,120,30,0.08) 30%, rgba(0,0,0,0) 55%)`,
            mixBlendMode: 'screen',
          }}
        />
      )}
      {scene.light === 'luxury' && (
        <>
          <AbsoluteFill
            style={{
              background: 'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(255,210,120,0.4), rgba(0,0,0,0) 70%)',
              mixBlendMode: 'screen',
            }}
          />
          <AbsoluteFill
            style={{
              background: 'linear-gradient(110deg, rgba(255,255,255,0) 40%, rgba(255,235,180,0.55) 50%, rgba(255,255,255,0) 60%)',
              transform: `translateX(${interpolate(f - scene.from, [0, 50], [-900, 900], clamp)}px)`,
              mixBlendMode: 'screen',
            }}
          />
        </>
      )}
      {red > 0 && <AbsoluteFill style={{background: `rgba(255,0,40,${red})`, mixBlendMode: 'multiply'}} />}
      <AbsoluteFill style={{background: `rgba(0,0,0,${flicker})`}} />
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse 75% 65% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.6) 100%)'}}
      />
    </AbsoluteFill>
  );
};

// ---------- phone UI ----------
const Bubble: React.FC<{
  me?: boolean;
  appear: number;
  f: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({me, appear, f, children, style}) => {
  const {fps} = useVideoConfig();
  if (f < appear) return null;
  const s = spring({frame: f - appear, fps, config: {damping: 13, stiffness: 240}});
  return (
    <div
      style={{
        alignSelf: me ? 'flex-end' : 'flex-start',
        maxWidth: '78%',
        background: me ? '#2f7cf6' : '#2a2a2e',
        color: 'white',
        borderRadius: 34,
        padding: '22px 30px',
        fontFamily: INTER,
        fontWeight: 600,
        fontSize: 40,
        lineHeight: 1.25,
        transform: `scale(${s})`,
        transformOrigin: me ? 'right bottom' : 'left bottom',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Stamp: React.FC<{text: string; appear: number; f: number; rot: number; top: number; color?: string}> = ({
  text,
  appear,
  f,
  rot,
  top,
  color = RED,
}) => {
  const {fps} = useVideoConfig();
  if (f < appear) return null;
  const s = spring({frame: f - appear, fps, config: {damping: 9, stiffness: 300}});
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 0,
        right: 0,
        textAlign: 'center',
        transform: `rotate(${rot}deg) scale(${interpolate(s, [0, 1], [2.4, 1])})`,
        opacity: s,
      }}
    >
      <span
        style={{
          fontFamily: ANTON,
          fontSize: 92,
          color,
          border: `10px solid ${color}`,
          borderRadius: 18,
          padding: '4px 26px',
          background: 'rgba(0,0,0,0.35)',
          letterSpacing: 4,
        }}
      >
        {text}
      </span>
    </div>
  );
};

const PhoneUI: React.FC<{f: number; scene: Scene; p: ScriptProps}> = ({f, scene, p}) => {
  const dir = (n: string) => staticFile(`${p.slug}/${n}`);
  const local = f - scene.from;
  const tilt = -3 + noise2D('ph', f * 0.02, 3) * 1.2;
  const enter = interpolate(local, [0, 8], [80, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const typed = 'i have a keg';
  const nTyped = Math.max(0, Math.min(typed.length, Math.floor((f - p.kegFrame + 6) / 2)));

  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-start'}}>
      <div
        style={{
          marginTop: 230,
          width: 800,
          height: 1290,
          borderRadius: 80,
          background: '#050507',
          border: '14px solid #1b1b1f',
          boxShadow: '0 40px 120px rgba(0,0,0,0.8), 0 0 80px rgba(60,140,255,0.35)',
          transform: `translateY(${enter}px) rotate(${tilt}deg)`,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            padding: '70px 40px 26px',
            borderBottom: '2px solid #222',
            background: '#111114',
          }}
        >
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 48,
              background: 'linear-gradient(135deg,#ff6fa8,#ffb36b)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: ANTON,
              fontSize: 52,
              color: 'white',
            }}
          >
            C
          </div>
          <div style={{fontFamily: INTER, color: 'white'}}>
            <div style={{fontSize: 44, fontWeight: 800}}>{p.herName}</div>
            <div style={{fontSize: 28, color: '#5fd38a', fontWeight: 600}}>● online · Paris</div>
          </div>
        </div>

        {/* messages */}
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', gap: 22, padding: 34}}>
          {scene.phone === 'catfish' && (
            <>
              <Bubble me f={f} appear={2} style={{padding: 12, background: '#2f7cf6'}}>
                <div style={{position: 'relative', width: 420, height: 540, borderRadius: 26, overflow: 'hidden'}}>
                  <Img src={dir('04_catfish.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
                  <Stamp text="EDITED" appear={p.editedFrame} f={f} rot={-14} top={150} />
                  <Stamp text="HEAVILY" appear={p.heavilyFrame} f={f} rot={10} top={300} color={YELLOW} />
                </div>
                <div style={{padding: '14px 16px 6px'}}>me at the gym lol 💪</div>
              </Bubble>
              <Bubble f={f} appear={30}>omg you're so hot 😍🔥</Bubble>
            </>
          )}
          {scene.phone === 'flight' && (
            <>
              <Bubble f={f} appear={scene.from + 2}>ok I did it 🙈</Bubble>
              <Bubble f={f} appear={p.flightFrame} style={{padding: 0, overflow: 'hidden'}}>
                <div style={{background: 'linear-gradient(135deg,#1e3a8a,#3b82f6)', padding: '26px 30px', width: 500}}>
                  <div style={{fontSize: 28, opacity: 0.85, letterSpacing: 3}}>BOARDING PASS ✈️</div>
                  <div style={{fontFamily: ANTON, fontSize: 82, letterSpacing: 2}}>CDG → YOU</div>
                  <div style={{fontSize: 34, color: YELLOW, fontWeight: 800}}>LANDS IN 30 DAYS</div>
                </div>
              </Bubble>
              <Bubble f={f} appear={p.flightFrame + 18}>can't wait to finally meet you 💋</Bubble>
            </>
          )}
          {scene.phone === 'text' && (
            <>
              <Bubble f={f} appear={scene.from} style={{opacity: 0.55}}>can't wait to finally meet you 💋</Bubble>
              <Bubble f={f} appear={p.herTextFrame} style={{fontSize: 48}}>
                {p.herText}
              </Bubble>
              {f >= p.typingFrame && f < p.kegFrame + 40 && (
                <Bubble me f={f} appear={p.typingFrame} style={{background: '#3a3a3f', letterSpacing: 8}}>
                  {'•••'.slice(0, 1 + (Math.floor(f / 6) % 3))}
                </Bubble>
              )}
            </>
          )}
        </div>

        {/* input bar */}
        <div style={{padding: '18px 30px 50px', background: '#111114'}}>
          <div
            style={{
              borderRadius: 40,
              border: '2px solid #333',
              padding: '20px 30px',
              fontFamily: INTER,
              fontSize: 36,
              color: scene.phone === 'text' && nTyped > 0 ? 'white' : '#666',
            }}
          >
            {scene.phone === 'text' && f >= p.kegFrame - 6 ? typed.slice(0, nTyped) + (f % 16 < 8 ? '|' : '') : 'iMessage'}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- scene ----------
const SceneView: React.FC<{f: number; scene: Scene; p: ScriptProps}> = ({f, scene, p}) => {
  const img = staticFile(`${p.slug}/${scene.image}`);
  const isPhone = scene.framing === 'PHONE';
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <POVCamera f={f} scene={scene} punches={p.punchFrames}>
        <Img
          src={img}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: isPhone ? 'blur(14px) brightness(0.55) saturate(1.2)' : 'contrast(1.12) saturate(1.1)',
            transform: isPhone ? 'scale(1.1)' : undefined,
          }}
        />
        {isPhone && <PhoneUI f={f} scene={scene} p={p} />}
      </POVCamera>
      <Lighting f={f} scene={scene} />
      {scene.stamp && <Stamp text={scene.stamp} appear={scene.from + 4} f={f} rot={-6} top={1420} color={YELLOW} />}
      {scene.framing === 'DOOR' && f >= p.countdownFrame && (
        <div
          style={{
            position: 'absolute',
            top: 300,
            width: '100%',
            textAlign: 'center',
            fontFamily: ANTON,
            fontSize: 170,
            color: RED,
            WebkitTextStroke: '12px black',
            paintOrder: 'stroke fill',
            textShadow: `0 0 ${40 + 20 * Math.sin(f * 0.5)}px rgba(255,45,85,0.9)`,
            transform: `scale(${spring({frame: f - p.countdownFrame, fps: 30, config: {damping: 10, stiffness: 260}})})`,
          }}
        >
          {p.countdown}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- captions ----------
type Group = {text: string; start: number; end: number};
const buildGroups = (words: Word[], freezeSec: number): Group[] => {
  const out: Group[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w.start >= freezeSec) break;
    const bare = w.word.replace(/[^\p{L}\p{N}'-]/gu, '');
    const next = words[i + 1];
    if (bare.length <= 3 && !/[.!?:]$/.test(w.word) && next && next.start < freezeSec && next.start - w.end < 0.25) {
      out.push({text: `${w.word} ${next.word}`, start: w.start, end: next.end});
      i++;
    } else out.push({text: w.word, start: w.start, end: w.end});
  }
  return out;
};

const Captions: React.FC<{p: ScriptProps}> = ({p}) => {
  const frame = useCurrentFrame();
  const sc = p.scenes.find((s) => frame >= s.from && frame < s.to);
  const capY = sc?.framing === 'PHONE' ? 1400 : 1150;
  const {fps} = useVideoConfig();
  const groups = React.useMemo(() => buildGroups(p.words, p.freezeFrame / fps), [p, fps]);
  const t = frame / fps;
  if (frame >= p.freezeFrame) return null;
  const idx = groups.findIndex((g, i) => {
    const nextStart = groups[i + 1]?.start ?? Infinity;
    return t >= g.start && t < Math.min(nextStart, g.end + 0.4);
  });
  if (idx < 0) return null;
  const g = groups[idx];
  const local = frame - Math.round(g.start * fps);
  const s = spring({frame: local, fps, config: {damping: 12, stiffness: 220}});
  const scale = interpolate(s, [0, 1], [0.55, 1]) * (local < 3 ? interpolate(local, [0, 3], [1, 1.12]) : interpolate(local, [3, 7], [1.12, 1], clamp));
  const clean = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '');
  const hot = g.text.split(' ').some((x) => p.yellowWords.includes(clean(x)));
  const text = g.text.replace(/["“”]/g, '').replace(/[.,:]$/g, '').toUpperCase();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          top: capY - 80,
          left: 90,
          right: 140,
          textAlign: 'center',
          fontFamily: ANTON,
          fontSize: text.length > 9 ? 112 : 128,
          lineHeight: 1.05,
          color: hot ? YELLOW : 'white',
          WebkitTextStroke: '16px black',
          paintOrder: 'stroke fill',
          textShadow: '0 8px 0 rgba(0,0,0,0.6)',
          transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px) scale(${scale})`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

// ---------- end card ----------
const ChoiceButton: React.FC<{
  label: string;
  tag: string;
  color: string;
  y: number;
  appear: number;
  active: boolean;
  cursed?: boolean;
}> = ({label, tag, color, y, appear, active, cursed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < appear) return null;
  const s = spring({frame: frame - appear, fps, config: {damping: 9, stiffness: 200}});
  const pulse = 0.5 + 0.5 * Math.sin(((frame - appear) / fps) * ((2 * Math.PI) / 1.2));
  const glow = 30 + 40 * pulse + (active ? 40 : 0);
  const jx = cursed ? noise2D('cb', frame * 0.6, 0) * 4 : 0;
  const jr = cursed ? noise2D('cbr', frame * 0.5, 1) * 1.2 : 0;
  return (
    <div
      style={{
        position: 'absolute',
        top: y - 130,
        left: 140,
        width: 800,
        height: 260,
        borderRadius: 130,
        background: active ? `${color}33` : 'rgba(10,10,14,0.72)',
        border: `6px solid ${color}`,
        boxShadow: `0 0 ${glow}px ${color}, inset 0 0 ${glow / 2}px ${color}88`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        transform: `translateX(${jx}px) rotate(${jr}deg) scale(${s * (active ? 1.04 : 1)})`,
        padding: '0 50px',
      }}
    >
      <div
        style={{
          fontFamily: ANTON,
          fontSize: 50,
          color,
          letterSpacing: 4,
          WebkitTextStroke: '8px black',
          paintOrder: 'stroke fill',
        }}
      >
        {tag}
      </div>
      <div
        style={{
          fontFamily: ANTON,
          fontSize: 60,
          lineHeight: 1.08,
          color: 'white',
          WebkitTextStroke: '10px black',
          paintOrder: 'stroke fill',
        }}
      >
        {label}
      </div>
    </div>
  );
};

const FreezeEndCard: React.FC<{p: ScriptProps}> = ({p}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < p.freezeFrame) return null;
  const local = frame - p.freezeFrame;
  const flash = local < 2 ? 1 : interpolate(local, [2, 6], [0.8, 0], clamp);
  const aActive = frame >= p.optionAFrame && frame < p.optionBFrame;
  const bActive = frame >= p.optionBFrame && frame < p.ctaFrame;
  const ctaS = spring({frame: frame - (p.freezeFrame + 22), fps, config: {damping: 12}});
  const bounce = Math.abs(Math.sin((local / fps) * Math.PI * 2)) * 22;
  const ctaParts = p.cta.split('DAY 2');
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          top: 240,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontFamily: ANTON,
            fontSize: 64,
            color: 'black',
            background: YELLOW,
            padding: '6px 34px',
            borderRadius: 16,
            transform: `rotate(-3deg) scale(${spring({frame: local - 4, fps, config: {damping: 10}})})`,
            boxShadow: '0 10px 0 rgba(0,0,0,0.6)',
          }}
        >
          DAY 1/30
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          top: 470,
          width: '100%',
          textAlign: 'center',
          fontFamily: ANTON,
          fontSize: 96,
          color: 'white',
          WebkitTextStroke: '14px black',
          paintOrder: 'stroke fill',
          transform: `scale(${spring({frame: local - 2, fps, config: {damping: 11}})})`,
        }}
      >
        WHAT DO I DO?!
      </div>
      <ChoiceButton tag="OPTION A" label={p.optionA} color={GREEN} y={800} appear={p.freezeFrame + 6} active={aActive} />
      <ChoiceButton tag="OPTION B" label={p.optionB} color={RED} y={1100} appear={p.freezeFrame + 14} active={bActive} cursed />
      <div
        style={{
          position: 'absolute',
          top: 1300,
          left: 100,
          right: 140,
          textAlign: 'center',
          fontFamily: ANTON,
          fontSize: 76,
          lineHeight: 1.1,
          color: 'white',
          WebkitTextStroke: '12px black',
          paintOrder: 'stroke fill',
          opacity: ctaS,
          transform: `scale(${interpolate(ctaS, [0, 1], [0.6, 1])})`,
        }}
      >
        {ctaParts[0]}
        <span style={{color: YELLOW}}>DAY 2</span>
        {ctaParts[1]}
        <div style={{fontSize: 90, transform: `translateY(${bounce}px)`}}>👇</div>
      </div>
      <AbsoluteFill style={{background: 'white', opacity: flash}} />
    </AbsoluteFill>
  );
};

// ---------- grain ----------
const FilmGrain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{opacity: 0.08, mixBlendMode: 'overlay', pointerEvents: 'none'}}>
      <svg width="1080" height="1920">
        <filter id="g">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 12} />
        </filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};

// ---------- main ----------
export const ChoiceCliffhanger: React.FC<ScriptProps> = (p) => {
  const frame = useCurrentFrame();
  const frozen = frame >= p.freezeFrame;
  const f = Math.min(frame, p.freezeFrame - 1); // camera + scene clock stops at the freeze
  const scene = p.scenes.find((s) => f >= s.from && f < s.to) ?? p.scenes[p.scenes.length - 1];
  const sinceCut = f - scene.from;
  const cutFlash = scene.from > 0 && p.punchFrames.indexOf(scene.from) % 2 === 0 && sinceCut < 2 ? 0.85 : 0;
  const freezeLocal = frame - p.freezeFrame;
  const a = (n: string) => staticFile(`${p.slug}/${n}`);

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <AbsoluteFill
        style={{
          filter: frozen
            ? `saturate(${interpolate(freezeLocal, [2, 8], [1, 0.6], clamp)}) blur(${interpolate(freezeLocal, [2, 8], [0, 4], clamp)}px) brightness(${interpolate(freezeLocal, [2, 8], [1, 0.55], clamp)})`
            : undefined,
        }}
      >
        <SceneView f={f} scene={scene} p={p} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'white', opacity: cutFlash}} />
      <Captions p={p} />
      <FreezeEndCard p={p} />
      <FilmGrain />

      {/* audio */}
      <Audio src={a('vo.wav')} />
      <Audio src={a('bed.wav')} volume={(fr) => (fr < p.freezeFrame ? 0.1 : 0.012)} />
      {p.cuts.map((c) => (
        <Sequence key={c} from={c - 3} durationInFrames={15}>
          <Audio src={a('sfx_whoosh.wav')} volume={0.5} />
        </Sequence>
      ))}
      <Sequence from={p.herTextFrame - 8} durationInFrames={20}>
        <Audio src={a('sfx_buzz.wav')} volume={0.7} />
      </Sequence>
      <Sequence from={p.planeFrame - 30} durationInFrames={110}>
        <Audio src={a('sfx_plane.wav')} volume={0.8} />
      </Sequence>
      <Sequence from={p.freezeFrame} durationInFrames={80}>
        <Audio src={a('sfx_bassdrop.wav')} volume={1} />
      </Sequence>
    </AbsoluteFill>
  );
};
