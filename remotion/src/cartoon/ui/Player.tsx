import React from 'react';
import {OUTLINE} from '../rig/designs';
import {clamp01, easeInOut, hash01} from '../rig/library';

// A tablet playing a video. Give a scene `"player": {…}` and its world (background + actors) plays inside the video box.
// The player is a prop with the id "player": lines can cue `smash` (a hammer hits the like button, 0.27 s after the cue)
// and `upside` (true = held the wrong way up; setting it to false turns the tablet round).
export type PlayerConfig = {
  title: string[];
  channel: string;
  comment?: [string, string]; // who, what
  ad?: boolean; // the video is interrupted by an ad for `title`
  state?: PlayerState;
};
export type PlayerState = {smash?: boolean; upside?: boolean};
type Since = (key: string) => number;

/** The video box, in screen pixels. A `spot` shot at zoom z shows world height y here when its cy = y + 398 / z. */
export const VIDEO = {x: 56, y: 290, w: 968, h: 545};
const LIKE = {x: 148, y: 1106}; // the thumb, so the new like count stays readable
const HIT = 0.27; // the hammer swings in from off screen for this long, then lands

const O = {stroke: OUTLINE, strokeWidth: 6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
const INK = '#14151a';
const GREY = '#646a76';
const T: React.FC<{x: number; y: number; size: number; w?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; children: React.ReactNode}> = ({x, y, size, w = 600, fill = INK, anchor = 'start', children}) => (
  <text x={x} y={y} fontFamily="Fredoka" fontSize={size} fontWeight={w} fill={fill} textAnchor={anchor}>{children}</text>
);

/** Rotation (deg) and scale of the whole tablet. */
export const playerTurn = (S: PlayerState, since: Since) => {
  const s = since('upside');
  if (S.upside) return {rot: 180, k: 1};
  const p = clamp01(s / 0.42);
  return {rot: 180 * (1 - easeInOut(p)), k: 1 - 0.2 * Math.sin(Math.PI * p)};
};

/** Tablet, white page. Drawn behind the video. */
export const PlayerBack: React.FC = () => (
  <g>
    <rect x={30} y={36} width={1020} height={1848} rx={74} fill="#101116" stroke="#000" strokeWidth={5} />
    <rect x={36} y={42} width={1008} height={1836} rx={69} fill="none" stroke="#3b3e4a" strokeWidth={5} />
    <rect x={56} y={66} width={968} height={1788} rx={46} fill="#ffffff" />
    <circle cx={540} cy={52} r={6} fill="#2b2f3a" />
  </g>
);

const cracks = (() => {
  const rays: string[] = [];
  const arcs: string[] = [];
  const n = 13;
  const pt = (i: number, d: number) => {
    const a = (i / n) * Math.PI * 2 + (hash01(i, 3) - 0.5) * 0.3 + Math.sin(d * 0.013 + i) * 0.13;
    return `${(LIKE.x + Math.cos(a) * d).toFixed(0)} ${(LIKE.y + Math.sin(a) * d).toFixed(0)}`;
  };
  for (let i = 0; i < n; i++) {
    const reach = 420 + 780 * hash01(i, 9);
    rays.push(`M ${pt(i, 40)} ${Array.from({length: 7}).map((_, k) => `L ${pt(i, 40 + ((reach - 40) * (k + 1)) / 7)}`).join(' ')}`);
    for (const d of [118, 236, 400]) if (hash01(i, d) > (d > 300 ? 0.5 : 0.22)) arcs.push(`M ${pt(i, d)} L ${pt((i + 1) % n, d * (0.9 + 0.2 * hash01(i, d + 1)))}`);
  }
  return {rays: rays.join(' '), arcs: arcs.join(' ')};
})();

/** Everything on top of the video: controls, page, cracks, and one hammer. */
export const PlayerFront: React.FC<{cfg: PlayerConfig; state: PlayerState; since: Since; t: number; sceneT: number}> = ({cfg, state: S, since, t, sceneT}) => {
  const s = S.smash ? since('smash') : -1;
  const broken = s >= HIT;
  const swing = s < 0 || s > 1.05 ? -1 : s;
  const hit = s - HIT;
  // back swing is off screen; it lands, stays a moment, and lifts away
  const ang = swing < 0 ? 0 : swing < HIT ? 100 * (1 - Math.pow(swing / HIT, 2)) : swing < 0.7 ? 5 * Math.exp(-hit * 9) * Math.abs(Math.sin(hit * 26)) : 100 * easeInOut((swing - 0.7) / 0.35);
  // the arm slides in from the corner as it swings, and back out again
  const away = swing < 0 ? 0 : swing < HIT ? 1 - clamp01(swing / (HIT * 0.75)) : easeInOut(clamp01((swing - 0.7) / 0.33));
  const {x, y, w, h} = VIDEO;
  const by = y + h;
  const prog = cfg.ad ? 0.12 : broken ? 0.36 : 0.05 + 0.02 * sceneT;
  return (
    <g>
      <clipPath id="player-screen"><rect x={56} y={66} width={968} height={1788} rx={46} /></clipPath>
      <g clipPath="url(#player-screen)">
        {/* app bar */}
        <rect x={92} y={150} width={92} height={66} rx={19} fill="#f03030" />
        <path d="M 124 166 L 160 183 L 124 200 Z" fill="#ffffff" />
        <T x={202} y={204} size={62} w={700}>HowTube</T>
        <rect x={x} y={y - 8} width={w} height={8} fill="#e3e6ec" />
        {/* scrubber */}
        <rect x={x} y={by - 6} width={w} height={14} fill="#c9ccd4" />
        <rect x={x} y={by - 6} width={w * prog} height={14} fill={cfg.ad ? '#ffd400' : '#f03030'} />
        {!cfg.ad && <circle cx={x + w * prog} cy={by + 1} r={15} fill="#f03030" />}
        {cfg.ad ? (
          <g>
            <rect x={80} y={by - 92} width={186} height={58} rx={10} fill="#ffd400" />
            <T x={173} y={by - 50} size={38} w={700} anchor="middle">Ad · 0:05</T>
            <rect x={690} y={by - 108} width={334} height={76} fill="#000000" opacity={0.78} />
            <T x={840} y={by - 56} size={40} w={600} fill="#ffffff" anchor="middle">{`Skip ad in ${Math.max(3, 5 - Math.floor(sceneT))}`}</T>
            {/* sponsor card */}
            <rect x={92} y={888} width={104} height={104} rx={24} fill="#2b0f38" />
            <path d="M 118 914 Q 144 902 170 914 L 172 944 L 158 970 H 130 L 116 944 Z" fill="#ff4fd8" />
            <T x={220} y={932} size={44} w={700}>{cfg.title[0]}</T>
            <T x={220} y={980} size={36} w={500} fill={GREY}>{cfg.title[1] ?? ''}</T>
            <rect x={92} y={1018} width={896} height={92} rx={46} fill="#2f7cf6" />
            <T x={540} y={1080} size={46} w={700} fill="#ffffff" anchor="middle">BOOK YOUR JAW NOW</T>
          </g>
        ) : (
          <g>
            <T x={92} y={924} size={56} w={700}>{cfg.title[0]}</T>
            {cfg.title[1] ? <T x={92} y={984} size={56} w={700}>{cfg.title[1]}</T> : null}
            <T x={92} y={cfg.title[1] ? 1030 : 980} size={34} w={500} fill={GREY}>12M views · 4 years ago</T>
            {/* buttons */}
            <g>
              <rect x={92} y={1058} width={250} height={96} rx={48} fill={broken ? '#2f7cf6' : '#e9ebf0'} />
              <text x={146} y={1127} fontSize={54} textAnchor="middle">👍</text>
              <T x={250} y={1123} size={46} w={700} anchor="middle" fill={broken ? '#ffffff' : INK}>{broken ? '1M' : '999K'}</T>
            </g>
            <rect x={362} y={1058} width={118} height={96} rx={48} fill="#e9ebf0" />
            <text x={421} y={1129} fontSize={50} textAnchor="middle">👎</text>
            <rect x={500} y={1058} width={246} height={96} rx={48} fill="#e9ebf0" />
            <path d="M 540 1116 q 4 -30 34 -30 v -16 l 28 26 l -28 26 v -16 q -22 -2 -34 10 Z" fill={INK} />
            <T x={668} y={1122} size={40} anchor="middle">Share</T>
            {/* channel */}
            <circle cx={140} cy={1236} r={46} fill="#dba860" {...O} strokeWidth={4} />
            <circle cx={140} cy={1232} r={24} fill="#f3bd98" />
            <path d="M 115 1228 Q 114 1202 140 1204 Q 166 1202 165 1228 Q 152 1216 140 1216 Q 128 1216 115 1228 Z M 115 1232 Q 116 1272 140 1274 Q 164 1272 165 1232 Q 152 1244 140 1242 Q 128 1244 115 1232 Z" fill="#cf6a2e" />
            <T x={208} y={1230} size={44} w={700}>{cfg.channel}</T>
            <T x={208} y={1272} size={32} w={500} fill={GREY}>4.2M subscribers</T>
            <rect x={690} y={1192} width={286} height={88} rx={44} fill="#f03030" />
            <T x={833} y={1251} size={42} w={700} fill="#ffffff" anchor="middle">Subscribe</T>
          </g>
        )}
        {/* top comment */}
        {cfg.comment && (
          <g>
            <rect x={92} y={1312} width={884} height={112} rx={26} fill="#f1f3f7" />
            <circle cx={146} cy={1368} r={31} fill={['#7a4bff', '#1fa7a0', '#e2483d'][cfg.comment[0].length % 3]} />
            <T x={146} y={1381} size={38} w={700} fill="#ffffff" anchor="middle">{cfg.comment[0][0]}</T>
            <T x={194} y={1354} size={30} w={600} fill={GREY}>{cfg.comment[0]}</T>
            <T x={194} y={1402} size={40} w={600}>{cfg.comment[1]}</T>
          </g>
        )}
        {[0, 1, 2].map((i) => <g key={i} fill="#e9ebf0"><circle cx={146} cy={1520 + i * 120} r={31} /><rect x={194} y={1494 + i * 120} width={220} height={20} rx={10} /><rect x={194} y={1530 + i * 120} width={560 - i * 90} height={24} rx={12} /></g>)}
        {/* he smashed the like button */}
        {broken && (
          <g fill="none" strokeLinejoin="round" strokeLinecap="round">
            <path d={`${cracks.rays} ${cracks.arcs}`} stroke="#20222b" strokeWidth={8} opacity={0.88} />
            <path d={`${cracks.rays} ${cracks.arcs}`} stroke="#ffffff" strokeWidth={2.6} transform="translate(-2 -2)" />
            <path d={`${Array.from({length: 11}).map((_, i) => { const a = (i / 11) * Math.PI * 2; const r = 30 + 20 * hash01(i, 2); return `${i ? 'L' : 'M'} ${LIKE.x + Math.cos(a) * r} ${LIKE.y + Math.sin(a) * r}`; }).join(' ')} Z`} fill="#0d0e13" stroke="#20222b" strokeWidth={7} />
          </g>
        )}
        {broken && Math.sin(t * 27) > 0.93 && <rect x={x} y={y + 150} width={w} height={34} fill="#5affd0" opacity={0.3} />}
      </g>
      {/* glass and a comic-book bang */}
      {hit >= 0 && hit < 0.34 && s < 900 && (
        <g transform={`translate(${LIKE.x} ${LIKE.y}) scale(${0.6 + 1.5 * Math.min(1, hit / 0.1)})`} opacity={1 - clamp01((hit - 0.2) / 0.14)}>
          <path d={`${Array.from({length: 22}).map((_, i) => { const a = (i / 22) * Math.PI * 2 + 0.2; const r = i % 2 ? 66 : 128 + 34 * hash01(i, 4); return `${i ? 'L' : 'M'} ${Math.cos(a) * r} ${Math.sin(a) * r}`; }).join(' ')} Z`} fill="#ffd400" {...O} strokeWidth={8} />
          <path d={`${Array.from({length: 18}).map((_, i) => { const a = (i / 18) * Math.PI * 2; const r = i % 2 ? 40 : 82; return `${i ? 'L' : 'M'} ${Math.cos(a) * r} ${Math.sin(a) * r}`; }).join(' ')} Z`} fill="#ffffff" />
        </g>
      )}
      {hit >= 0 && hit < 0.8 && s < 900 &&
        Array.from({length: 15}).map((_, i) => {
          const a = -Math.PI * (0.02 + 0.92 * hash01(i, 13));
          const v = 700 + 900 * hash01(i, 15);
          return <path key={i} transform={`translate(${LIKE.x + Math.cos(a) * v * hit} ${LIKE.y + Math.sin(a) * v * hit + 1700 * hit * hit}) rotate(${hit * 700 * (i % 2 ? 1 : -1)})`} d={`M 0 ${-22 - 16 * hash01(i, 17)} L 18 14 L -16 10 Z`} fill="#d9f1ff" {...O} strokeWidth={4} />;
        })}
      {swing >= 0 && (
        <g transform={`translate(${470 * away} ${430 * away}) rotate(${ang} 1010 1760)`}>
          <g transform={`translate(${LIKE.x} ${LIKE.y}) rotate(39)`} strokeLinejoin="round" strokeLinecap="round">
            {/* forearm comes in from the corner, gold watch and all (long enough that its end never swings into frame) */}
            <path d="M 500 0 H 2600" stroke={OUTLINE} strokeWidth={166} />
            <path d="M 500 0 H 2600" stroke="#f2c19d" strokeWidth={150} />
            <path d="M 560 44 Q 760 66 1000 50" stroke="#d99c78" strokeWidth={14} fill="none" />
            <path d="M 640 -86 V 86" stroke={OUTLINE} strokeWidth={58} strokeLinecap="butt" />
            <path d="M 640 -82 V 82" stroke="#e8c14a" strokeWidth={42} strokeLinecap="butt" />
            <circle cx={640} cy={0} r={50} fill="#fdfbf2" {...O} strokeWidth={9} />
            <path d="M 640 0 V -28 M 640 0 H 662" stroke={OUTLINE} strokeWidth={7} />
            {/* handle and head */}
            <path d="M 10 0 H 520" stroke={OUTLINE} strokeWidth={62} />
            <path d="M 10 0 H 520" stroke="#d1914f" strokeWidth={46} />
            <path d="M 80 -10 H 420" stroke="#f0bd80" strokeWidth={10} />
            <path d="M -62 -40 Q -80 -180 30 -214 Q -4 -140 46 -40 Z" fill="#8d96a3" {...O} strokeWidth={9} />
            <path d="M -66 -62 H 56 V 60 L 70 92 V 150 H -80 V 92 L -66 60 Z" fill="#b9c1cc" {...O} strokeWidth={9} />
            <path d="M -48 -40 V 40 M -60 112 V 134" stroke="#eef2f7" strokeWidth={13} />
            {/* fist */}
            <rect x={384} y={-84} width={170} height={168} rx={62} fill="#f2c19d" {...O} strokeWidth={9} />
            <path d="M 418 -78 V 62 M 460 -82 V 66 M 502 -82 V 64" stroke="#d99c78" strokeWidth={10} />
          </g>
        </g>
      )}
    </g>
  );
};
