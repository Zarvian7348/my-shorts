import React from 'react';
import {OUTLINE} from '../rig/designs';
import {clamp01, hash01, lerp} from '../rig/library';

// The sets for the house episode. Same conventions as Backgrounds.tsx (1080x1920 world).
const O = {stroke: OUTLINE, strokeWidth: 6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};

const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`;
};

const DAY_LEN = 0.5; // seconds per day in the time-lapse: two a second, below the three-a-second flash limit

/** Mike's front yard. The house stands on y=1240; people stand at y≈1650, scale 0.62, so the house stays the star. */
export const Yard: React.FC<{t: number; mode: 'day' | 'timelapse' | 'evening'}> = ({t, mode}) => {
  const ph = (t / DAY_LEN) % 1;
  const night = mode === 'timelapse' ? Math.pow(0.5 - 0.5 * Math.cos(ph * Math.PI * 2), 1.2) * 0.85 : 0;
  const dusk = mode === 'evening';
  const top = dusk ? '#4a3a8c' : mix('#45adf4', '#151d4d', night);
  const mid = dusk ? '#e8719a' : mix('#8fd3fb', '#2b3270', night);
  const low = dusk ? '#ffc98a' : mix('#dff4ff', '#565a9a', night);
  const sun = (off: number) => {
    const a = Math.PI * 2 * (ph + off) - Math.PI / 2;
    return {x: 540 + Math.cos(a) * 560, y: 1130 + Math.sin(a) * 800};
  };
  return (
    <g>
      <defs>
        <linearGradient id="yard-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="0.6" stopColor={mid} />
          <stop offset="1" stopColor={low} />
        </linearGradient>
        <linearGradient id="yard-lawn" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={dusk ? '#5f9a63' : '#86d068'} />
          <stop offset="1" stopColor={dusk ? '#2f6148' : '#3f9a46'} />
        </linearGradient>
        <radialGradient id="yard-glow">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={1080} height={1200} fill="url(#yard-sky)" />
      {(night > 0.4 || dusk) &&
        Array.from({length: 26}).map((_, i) => <circle key={i} cx={hash01(i, 3) * 1080} cy={40 + hash01(i, 5) * (dusk ? 520 : 800)} r={2 + 3 * hash01(i, 7)} fill="#ffffff" opacity={(dusk ? 0.75 : clamp01((night - 0.4) * 2.4)) * (0.6 + 0.4 * Math.sin(t * 3 + i))} />)}
      {mode === 'timelapse' && (
        <g>
          <circle cx={sun(0).x} cy={sun(0).y} r={104} fill="#fff0a8" opacity={0.3} />
          <circle cx={sun(0).x} cy={sun(0).y} r={70} fill="#fff0a8" />
          <path transform={`translate(${sun(0.5).x} ${sun(0.5).y}) rotate(-24)`} d="M 20 -58 A 62 62 0 1 0 20 58 A 48 48 0 1 1 20 -58 Z" fill="#f6f1d8" />
        </g>
      )}
      {mode === 'day' && (
        <g>
          <circle cx={176} cy={420} r={112} fill="#fff0a8" opacity={0.35} />
          <circle cx={176} cy={420} r={74} fill="#fff0a8" />
        </g>
      )}
      {[0, 1, 2, 3].map((i) => {
        const v = mode === 'timelapse' ? 420 : 9;
        const x = ((120 + i * 390 + t * v) % 1500) - 210;
        const y = [330, 520, 690, 200][i];
        return (
          <g key={i} fill={dusk ? '#ffb3a8' : mix('#ffffff', '#7a80b8', night)} opacity={dusk ? 0.55 : 0.92}>
            <ellipse cx={x} cy={y} rx={112} ry={30} />
            <ellipse cx={x - 36} cy={y - 22} rx={48} ry={36} />
            <ellipse cx={x + 32} cy={y - 30} rx={58} ry={42} />
          </g>
        );
      })}
      {/* hills, neighbours (who have questions) */}
      <path d="M 0 1060 Q 200 940 430 1040 Q 700 930 900 1030 Q 1000 1000 1080 1030 L 1080 1210 L 0 1210 Z" fill={dusk ? '#6a5a94' : '#9bd6a4'} />
      {[[-24, 1000, '#ffd9b0', '#c4664a'], [962, 988, '#cfe3ff', '#4a6a94']].map(([x, y, wall, roof]) => (
        <g key={x as number} transform={`translate(${x} ${y})`} opacity={0.95}>
          <rect width={150} height={200} fill={wall as string} {...O} strokeWidth={5} />
          <path d="M -26 4 L 75 -86 L 176 4 Z" fill={roof as string} {...O} strokeWidth={5} />
          <rect x={48} y={46} width={54} height={58} rx={4} fill={dusk || night > 0.5 ? '#ffdf7e' : '#8fd0ff'} {...O} strokeWidth={5} />
          <path d="M 75 46 v 58 M 48 75 h 54" stroke="#ffffff" strokeWidth={5} />
        </g>
      ))}
      {[[60, 1186, 90], [170, 1200, 70], [930, 1190, 84], [1040, 1200, 74]].map(([x, y, r]) => (
        <g key={x} fill={dusk ? '#3f7a58' : '#58b45b'} {...O} strokeWidth={5}>
          <circle cx={x} cy={y - r * 0.3} r={r * 0.72} />
          <circle cx={x - r * 0.4} cy={y} r={r * 0.6} />
          <circle cx={x + r * 0.44} cy={y + 2} r={r * 0.56} />
        </g>
      ))}
      {/* lawn */}
      <rect y={1190} width={1080} height={730} fill="url(#yard-lawn)" />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${-520 + i * 480} 1920 L ${190 + i * 175} 1190 L ${278 + i * 175} 1190 L ${-280 + i * 480} 1920 Z`} fill="#ffffff" opacity={0.07} />)}
      <path d="M 0 1192 H 1080" stroke={dusk ? '#2f6148' : '#3f9a46'} strokeWidth={7} />
      {/* garden path */}
      <path d="M 448 1236 L 632 1236 L 770 1920 L 310 1920 Z" fill={dusk ? '#a893a8' : '#dcd6cb'} {...O} />
      {[1290, 1362, 1460, 1590, 1756].map((y, i) => {
        const k = (y - 1236) / 684;
        return <path key={y} d={`M ${448 - 138 * k + 4} ${y} H ${632 + 138 * k - 4} M ${540 + (i % 2 ? 40 : -44) * (1 + k)} ${y} L ${540 + (i % 2 ? 48 : -52) * (1 + k)} ${[1362, 1460, 1590, 1756, 1920][i]}`} stroke={dusk ? '#7f6c85' : '#b5ada0'} strokeWidth={5} />;
      })}
      {/* white picket fence, whatever's left of it */}
      {[0, 1, 2, 3, 6, 7, 9, 10].map((i) => {
        const x = i < 4 ? 4 + i * 44 : 772 + (i - 3) * 44;
        const tilt = i === 3 ? 15 : i === 6 ? -20 : 0;
        return (
          <g key={i} transform={`translate(${x} 1322) rotate(${tilt})`}>
            <path d="M -15 0 V -96 L 0 -118 L 15 -96 V 0 Z" fill={dusk ? '#e3cfe0' : '#ffffff'} {...O} strokeWidth={5} />
          </g>
        );
      })}
      <path d="M -10 1262 H 150 M -10 1300 H 142 M 938 1262 H 1090 M 942 1300 H 1090" stroke={OUTLINE} strokeWidth={17} />
      <path d="M -10 1262 H 150 M -10 1300 H 142 M 938 1262 H 1090 M 942 1300 H 1090" stroke={dusk ? '#e3cfe0' : '#ffffff'} strokeWidth={8} />
      {/* tyre marks: this is where he parks */}
      {mode === 'timelapse' && <path d="M 40 1420 Q 200 1330 420 1262 M 90 1452 Q 240 1360 470 1276" stroke="#5b4a33" strokeWidth={15} fill="none" opacity={0.55} strokeLinecap="round" />}
      {[[70, 1500], [210, 1780], [930, 1460], [1010, 1690], [850, 1840], [130, 1640]].map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M 0 0 q -10 -26 -20 -34 M 0 0 q 0 -30 5 -42 M 0 0 q 12 -22 24 -30" stroke={dusk ? '#2f6148' : '#2f8a3c'} strokeWidth={7} fill="none" strokeLinecap="round" />
          {i % 2 === 0 && <circle cx={5} cy={-46} r={11} fill={['#ff5a7a', '#ffffff', '#ffd400'][i % 3]} {...O} strokeWidth={4} />}
        </g>
      ))}
      <rect width={1080} height={1920} fill="#0d1440" opacity={night * 0.42} />
      {dusk && (
        <g>
          <rect width={1080} height={1920} fill="#5a2f7a" opacity={0.12} />
          <ellipse cx={540} cy={1330} rx={620} ry={250} fill="url(#yard-glow)" opacity={0.6} />
        </g>
      )}
    </g>
  );
};

/** Where Handy Hank films. Seen inside the video player, cropped around his head and shoulders. */
export const Workshop: React.FC<{t: number}> = ({t}) => (
  <g>
    <rect width={1080} height={1920} fill="#dba860" />
    {Array.from({length: 18}).map((_, r) => Array.from({length: 17}).map((__, c) => <circle key={`${r}-${c}`} cx={30 + c * 64} cy={620 + r * 46} r={5} fill="#b9833f" />))}
    <ellipse cx={540} cy={1000} rx={560} ry={420} fill="#fff0c4" opacity={0.34} />
    {/* his sign, his rules */}
    <g transform="rotate(-3 220 900)">
      <rect x={34} y={836} width={300} height={122} rx={10} fill="#8a5528" {...O} />
      <path d="M 44 866 H 324 M 44 930 H 324" stroke="#6f4218" strokeWidth={4} />
      <text x={184} y={890} textAnchor="middle" fontFamily="Anton" fontSize={50} letterSpacing={2} fill="#ffd400">HANDY HANK</text>
      <text x={184} y={938} textAnchor="middle" fontFamily="Anton" fontSize={31} letterSpacing={1} fill="#ffffff">HOW HARD CAN IT BE?</text>
    </g>
    {/* saw, wrench, tape */}
    <g transform="translate(166 1090) rotate(8)">
      <path d="M -118 -30 L 92 -56 L 96 14 L -110 14 Z" fill="#d6dde6" {...O} />
      <path d="M -110 14 l 12 12 l 13 -13 l 13 12 l 13 -13 l 13 12 l 13 -13 l 13 12 l 13 -13 l 13 12 l 13 -13 l 13 12 l 13 -13 l 13 12 l 13 -13 l 12 12 l 10 -12" fill="#d6dde6" {...O} strokeWidth={4} />
      <path d="M 84 -66 Q 146 -76 150 -18 Q 146 28 94 24 Z M 106 -40 Q 128 -46 130 -16 Q 128 4 108 4 Z" fill="#d6282f" fillRule="evenodd" {...O} />
    </g>
    <g transform="translate(842 900) rotate(-10)">
      <rect x={-13} y={-30} width={26} height={150} rx={12} fill="#aab1bb" {...O} />
      <path d="M -40 -40 a 42 42 0 1 1 80 0 l -22 6 l -4 -34 h -28 l -4 34 Z" fill="#aab1bb" {...O} />
    </g>
    <g transform="translate(954 1080)">
      <rect x={-58} y={-58} width={116} height={116} rx={26} fill="#ffc21a" {...O} />
      <circle r={36} fill="#2b2f3a" {...O} strokeWidth={5} />
      <text y={14} textAnchor="middle" fontFamily="Anton" fontSize={38} fill="#ffc21a">5m</text>
      <path d="M -54 50 H -96 V 70" fill="none" stroke={OUTLINE} strokeWidth={16} />
      <path d="M -54 50 H -96 V 70" fill="none" stroke="#fff3b8" strokeWidth={8} />
    </g>
    {/* shelf of paint */}
    <rect x={700} y={1236} width={400} height={24} rx={5} fill="#8a5528" {...O} />
    {[[752, '#2f7cf6'], [844, '#ff5a7a'], [936, '#2fbf71']].map(([x, c]) => (
      <g key={x as number}>
        <rect x={(x as number) - 36} y={1160} width={72} height={76} rx={6} fill="#c9ced8" {...O} strokeWidth={5} />
        <path d={`M ${(x as number) - 36} 1162 h 72 v 26 q -10 18 -18 0 q -8 26 -20 4 q -10 14 -18 -4 q -8 10 -16 -4 Z`} fill={c as string} {...O} strokeWidth={4} />
      </g>
    ))}
    <rect y={1330} width={1080} height={590} fill="#a8692f" />
    <ellipse cx={540 + Math.sin(t) * 4} cy={760} rx={420} ry={90} fill="#ffffff" opacity={0.12} />
  </g>
);

/** A wall, a fuse box, and one wire you must never cut. The blades of Mike's cutters end up at (760, 1010). */
export const FuseBox: React.FC<{t: number; mode: 'normal' | 'zap' | 'burnt'}> = ({t, mode}) => {
  const burnt = mode === 'burnt';
  const spark = burnt && Math.sin(t * 21) > 0.35;
  if (mode === 'zap')
    return (
      <g>
        <defs>
          <radialGradient id="fuse-zap" gradientUnits="userSpaceOnUse" cx={760} cy={1010} r={1100}>
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.16" stopColor="#c8f2ff" />
            <stop offset="0.5" stopColor="#3f9dff" />
            <stop offset="1" stopColor="#1b3fc4" />
          </radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#fuse-zap)" />
        {Array.from({length: 18}).map((_, i) => {
          const a = (i / 18) * Math.PI * 2 + t * 0.7;
          return <path key={i} d={`M 760 1010 L ${760 + Math.cos(a - 0.07) * 1900} ${1010 + Math.sin(a - 0.07) * 1900} L ${760 + Math.cos(a + 0.07) * 1900} ${1010 + Math.sin(a + 0.07) * 1900} Z`} fill="#ffffff" opacity={0.2} />;
        })}
      </g>
    );
  return (
    <g>
      <rect width={1080} height={1920} fill="#7fa3a8" />
      {Array.from({length: 23}).map((_, r) =>
        Array.from({length: 8}).map((__, c) => <rect key={`${r}-${c}`} x={c * 156 + (r % 2) * 78 - 78} y={r * 60} width={148} height={52} rx={5} fill={(r * 7 + c * 3) % 5 === 0 ? '#93b7bb' : '#8bafb4'} />),
      )}
      <rect y={1340} width={1080} height={580} fill="#8a6f5a" />
      {Array.from({length: 7}).map((_, i) => <path key={i} d={`M 0 ${1376 + i * 82} H 1080`} stroke="#6f5747" strokeWidth={5} />)}
      <rect y={1324} width={1080} height={22} fill="#56767a" />
      {/* conduit */}
      <path d="M 900 -10 V 800" stroke={OUTLINE} strokeWidth={42} />
      <path d="M 900 -10 V 800" stroke="#aab4bb" strokeWidth={30} />
      <path d="M 892 -10 V 800" stroke="#d6dde2" strokeWidth={7} />
      {[260, 560].map((y) => <rect key={y} x={868} y={y} width={64} height={26} rx={6} fill="#8d989f" {...O} strokeWidth={5} />)}
      {/* a warning, sort of */}
      <g transform="rotate(-3 560 560)">
        <path d="M 560 430 L 690 650 H 430 Z" fill="#ffd400" {...O} strokeWidth={10} />
        <path d="M 572 492 L 530 572 H 562 L 546 632 L 596 548 H 564 Z" fill={OUTLINE} />
        <rect x={420} y={668} width={280} height={56} rx={8} fill="#ffffff" {...O} strokeWidth={5} />
        <text x={560} y={711} textAnchor="middle" fontFamily="Anton" fontSize={39} letterSpacing={1} fill="#d6282f">PROBABLY FINE</text>
      </g>
      {/* fuse box */}
      {burnt && <path d="M 930 720 L 1000 640 L 1010 760 L 1100 700 L 1080 860 L 1200 960 L 1070 1080 L 1120 1240 L 960 1230 L 880 1330 L 840 1210 L 700 1230 L 780 1080 L 700 960 L 800 900 L 780 760 L 880 800 Z" fill="#17151f" opacity={0.6} />}
      <rect x={834} y={796} width={260} height={420} rx={14} fill="#6b7580" {...O} strokeWidth={8} />
      <rect x={858} y={820} width={236} height={372} rx={6} fill={burnt ? '#26242e' : '#3a424d'} {...O} strokeWidth={5} />
      {[0, 1, 2, 3].map((r) => [0, 1].map((c) => (
        <g key={`${r}${c}`} transform={`translate(${892 + c * 92} ${846 + r * 58}) rotate(${burnt && (r + c) % 3 === 0 ? 24 : 0})`}>
          <rect width={72} height={38} rx={6} fill="#14161c" {...O} strokeWidth={4} />
          <rect x={burnt ? 8 : 38} y={8} width={26} height={22} rx={4} fill={burnt ? '#59606c' : r === 1 && c === 0 ? '#ff5a3c' : '#e9edf2'} />
        </g>
      )))}
      <path d={`M 930 1090 C 900 1150 850 1100 836 1160 M 990 1090 C 990 1170 930 1130 920 1200`} stroke={OUTLINE} strokeWidth={21} fill="none" strokeLinecap="round" />
      <path d={`M 930 1090 C 900 1150 850 1100 836 1160`} stroke="#2f7cf6" strokeWidth={11} fill="none" strokeLinecap="round" />
      <path d={`M 990 1090 C 990 1170 930 1130 920 1200`} stroke="#ffd400" strokeWidth={11} fill="none" strokeLinecap="round" />
      {/* the red one */}
      {burnt ? (
        <g fill="none" strokeLinecap="round">
          <path d="M 872 902 C 820 884 800 930 806 968 M 872 1126 C 824 1138 802 1100 806 1066" stroke={OUTLINE} strokeWidth={26} />
          <path d="M 872 902 C 820 884 800 930 806 968 M 872 1126 C 824 1138 802 1100 806 1066" stroke="#e2282f" strokeWidth={15} />
          <path d="M 806 974 l -8 22 M 808 974 l 10 20 M 806 1060 l -10 -20 M 808 1060 l 8 -20" stroke="#f0a64a" strokeWidth={6} />
          {spark && <path d="M 792 1006 l -26 -18 M 798 1022 l -34 8 M 818 1010 l 24 -14" stroke="#fff27a" strokeWidth={9} />}
        </g>
      ) : (
        <g fill="none" strokeLinecap="round">
          <path d="M 872 902 C 796 880 752 940 756 1010 C 760 1090 806 1142 872 1126" stroke={OUTLINE} strokeWidth={26} />
          <path d="M 872 902 C 796 880 752 940 756 1010 C 760 1090 806 1142 872 1126" stroke="#e2282f" strokeWidth={15} />
          <path d="M 838 900 C 792 902 762 950 762 1004" stroke="#ff8a84" strokeWidth={4} />
        </g>
      )}
      {/* the tutorial, still playing on a stool */}
      <path d="M 812 1520 L 838 1392 M 986 1520 L 960 1392" stroke={OUTLINE} strokeWidth={26} strokeLinecap="round" />
      <path d="M 812 1520 L 838 1392 M 986 1520 L 960 1392" stroke="#a8692f" strokeWidth={15} strokeLinecap="round" />
      <rect x={794} y={1368} width={210} height={30} rx={10} fill="#d1914f" {...O} />
      <g transform="rotate(-7 900 1290)">
        <rect x={786} y={1212} width={228} height={160} rx={16} fill="#17181f" {...O} />
        <rect x={800} y={1226} width={200} height={132} rx={5} fill={burnt ? '#dba860' : '#2b0f38'} />
        {burnt ? (
          <g>
            <path d="M 838 1358 Q 842 1310 900 1308 Q 958 1310 962 1358 Z" fill="#e2483d" />
            <path d="M 984 1306 v -34 q 0 -10 -9 -10 q -7 0 -7 10 v 20 h -14 q -12 0 -10 14 l 4 30 h 36 Z" fill="#f3bd98" {...O} strokeWidth={4} />
            <circle cx={900} cy={1284} r={34} fill="#f3bd98" />
            <path d="M 865 1278 Q 864 1240 900 1242 Q 936 1240 935 1278 Q 918 1262 900 1262 Q 882 1262 865 1278 Z M 865 1286 Q 866 1336 900 1338 Q 934 1336 935 1286 Q 916 1300 900 1298 Q 884 1300 865 1286 Z" fill="#cf6a2e" />
            <circle cx={888} cy={1279} r={4.5} fill="#1d1b24" />
            <circle cx={912} cy={1279} r={4.5} fill="#1d1b24" />
            <path d="M 888 1306 Q 900 1318 912 1306" stroke="#ffffff" strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <text x={900} y={1292} textAnchor="middle" fontFamily="Anton" fontSize={58} letterSpacing={3} fill="#ff4fd8">JAWS!</text>
            <rect x={808} y={1322} width={56} height={27} rx={5} fill="#ffd400" />
            <text x={836} y={1343} textAnchor="middle" fontFamily="Anton" fontSize={21} fill="#1d1b24">AD</text>
            <rect x={914} y={1320} width={78} height={30} rx={5} fill="#000" opacity={0.75} />
            <text x={953} y={1342} textAnchor="middle" fontFamily="Anton" fontSize={20} fill="#ffffff">SKIP 5</text>
          </g>
        )}
        <path d="M 800 1330 L 836 1290 L 828 1250 L 860 1226 M 836 1290 L 880 1300 L 910 1358 M 836 1290 L 806 1268" stroke="#f4f7fb" strokeWidth={3.5} fill="none" opacity={0.85} />
      </g>
      {burnt && (
        <g>
          <rect width={1080} height={1920} fill="#14163a" opacity={0.3} />
          {[0, 1, 2, 3].map((i) => {
            const p = (t * 0.6 + i / 4) % 1;
            return <circle key={i} cx={940 + Math.sin(p * 6 + i) * 24} cy={830 - p * 300} r={24 + 54 * p} fill="#b9bfca" opacity={0.6 * (1 - p)} />;
          })}
        </g>
      )}
    </g>
  );
};
