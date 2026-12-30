import React from 'react';
import {OUTLINE} from '../rig/designs';
import {FuseBox, Workshop, Yard} from './HouseSets';

// All backgrounds are drawn in a 1080x1920 world. Floor/ground line is around y=1330,
// characters stand with their feet around y=1700-1760.
export type BackgroundName = 'bedroom' | 'bathroom' | 'cafe' | 'street' | 'airport' | 'clinic' | 'gym' | 'garage' | 'burger' | 'harbor' | 'lot' | 'bay' | 'nightDrive' | 'yard' | 'workshop' | 'fusebox';
export type BackgroundVariant = 'normal' | 'trashed' | 'hiring' | 'delayed' | 'show' | 'crashed' | 'landed' | 'timelapse' | 'evening' | 'zap' | 'burnt';

const O = {stroke: OUTLINE, strokeWidth: 6, strokeLinejoin: 'round' as const};

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="bg-vignette" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor="#000" stopOpacity="0.18" />
      <stop offset="0.35" stopColor="#000" stopOpacity="0" />
      <stop offset="0.8" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="0.28" />
    </linearGradient>
    <radialGradient id="bg-lamp" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#fff3c4" stopOpacity="0.85" />
      <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="bg-floor-wood" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor="#9b6b48" />
      <stop offset="1" stopColor="#6e4a31" />
    </linearGradient>
  </defs>
);

const Bedroom: React.FC<{t: number; crashed?: boolean}> = ({t, crashed}) => {
  const glow = 0.75 + 0.1 * Math.sin(t * 7) + 0.05 * Math.sin(t * 23);
  return (
    <g>
      <rect width={1080} height={1920} fill="#5e5a86" />
      <rect width={1080} height={1330} fill="#6f6a9c" />
      {/* wallpaper stripes */}
      {Array.from({length: 12}).map((_, i) => (
        <rect key={i} x={i * 96} y={0} width={40} height={1330} fill="#ffffff" opacity={0.04} />
      ))}
      {/* window with night city */}
      <rect x={110} y={250} width={420} height={480} rx={14} fill="#1b2148" {...O} />
      {Array.from({length: 7}).map((_, i) => (
        <rect key={i} x={130 + i * 56} y={520 - (i % 3) * 70} width={44} height={210 + (i % 3) * 70} fill="#272d5e" />
      ))}
      {Array.from({length: 18}).map((_, i) => (
        <rect key={i} x={140 + ((i * 53) % 360)} y={560 + ((i * 37) % 140)} width={10} height={14} fill="#ffd66b" opacity={0.7} />
      ))}
      <circle cx={450} cy={330} r={36} fill="#f6f1d0" />
      <line x1={320} y1={250} x2={320} y2={730} {...O} />
      <line x1={110} y1={490} x2={530} y2={490} {...O} />
      <path d="M 90 230 L 560 230 L 560 250 L 90 250 Z" fill="#3c375f" {...O} />
      {/* poster */}
      <g transform={crashed ? 'rotate(-24 730 300)' : 'rotate(4 820 420)'}>
        <rect x={700} y={290} width={240} height={320} fill="#ff6b5b" {...O} />
        <circle cx={820} cy={410} r={70} fill="#ffd35b" />
        <rect x={730} y={520} width={180} height={22} fill="#1d1b24" />
        <rect x={760} y={556} width={120} height={14} fill="#1d1b24" />
      </g>
      {!crashed && (
        <g>
      {/* desk + monitor glow */}
      <rect x={640} y={900} width={440} height={30} fill="#3b2f2a" {...O} />
      <rect x={700} y={720} width={290} height={180} rx={12} fill="#14161f" {...O} />
      <rect x={716} y={736} width={258} height={148} rx={6} fill="#4fd1ff" opacity={glow} />
      <rect x={830} y={900} width={30} height={0} />
      <ellipse cx={845} cy={820} rx={300} ry={220} fill="#4fd1ff" opacity={0.08 * glow} />
      {/* energy drink cans */}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={1000 - i * 34} y={846 - (i === 1 ? 8 : 0)} width={26} height={54} rx={6} fill={i === 1 ? '#9be15d' : '#2fd2a0'} {...O} strokeWidth={4} />
      ))}
        </g>
      )}
      {/* floor */}
      <rect y={1330} width={1080} height={590} fill="url(#bg-floor-wood)" />
      {Array.from({length: 8}).map((_, i) => (
        <line key={i} x1={0} y1={1360 + i * 75} x2={1080} y2={1360 + i * 75} stroke="#5e3f29" strokeWidth={4} opacity={0.5} />
      ))}
      <rect y={1318} width={1080} height={20} fill="#4a3a63" />
      {/* messy bed */}
      <rect x={-40} y={1060} width={460} height={300} rx={30} fill="#3f4a7a" {...O} />
      <path d="M -40 1110 Q 120 1060 260 1120 Q 360 1160 420 1100 L 420 1360 L -40 1360 Z" fill="#8a9bd6" {...O} />
      <ellipse cx={90} cy={1090} rx={110} ry={44} fill="#f1efe8" {...O} />
      {/* pizza box + laundry */}
      <g transform="rotate(-6 860 1410)">
        <rect x={760} y={1380} width={220} height={60} rx={6} fill="#e7c48d" {...O} />
        <circle cx={870} cy={1410} r={14} fill="#c0392b" />
      </g>
      <path d="M 520 1440 q 40 -60 110 -30 q 60 -10 70 40 q -60 30 -180 -10 Z" fill="#6b7a5a" {...O} />
      <path d="M 560 1420 q 30 -30 70 -6" stroke="#d6d1c4" strokeWidth={14} fill="none" strokeLinecap="round" />
      {crashed && (
        <g>
          {/* what's left of the desk and the monitor */}
          <path d="M 900 1392 L 1090 1300 L 1096 1326 L 912 1420 L 900 1410 L 884 1414 Z" fill="#3b2f2a" {...O} />
          <g transform="rotate(17 960 1450)">
            <rect x={840} y={1370} width={230} height={146} rx={12} fill="#14161f" {...O} />
            <rect x={854} y={1384} width={202} height={118} rx={5} fill="#4fd1ff" opacity={Math.sin(t * 31) > 0.2 ? 0.85 : 0.3} />
            <path d="M 940 1440 l -60 -44 M 940 1440 l 70 -40 M 940 1440 l 30 60 M 940 1440 l -66 34" stroke="#14161f" strokeWidth={5} />
          </g>
          {Math.sin(t * 23) > 0.55 && <path d="M 1010 1364 l 14 -34 l 10 20 l 18 -30" stroke="#ffe66b" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      )}
    </g>
  );
};

const Bathroom: React.FC<{t: number}> = ({t}) => {
  const flick = Math.sin(t * 31) > 0.97 ? 0.55 : 1;
  return (
    <g>
      <rect width={1080} height={1920} fill="#7fb7b0" />
      {/* tiles */}
      {Array.from({length: 18}).map((_, r) =>
        Array.from({length: 10}).map((__, c) => (
          <rect key={`${r}-${c}`} x={c * 110 + (r % 2) * 55 - 55} y={r * 80} width={104} height={74} rx={6} fill="#a6d4cd" opacity={0.55} />
        )),
      )}
      {/* fluorescent light */}
      <rect x={300} y={120} width={480} height={40} rx={20} fill="#f4fff6" opacity={flick} {...O} />
      <ellipse cx={540} cy={300} rx={520} ry={300} fill="#eaffef" opacity={0.18 * flick} />
      {/* mirror */}
      <rect x={250} y={260} width={580} height={640} rx={30} fill="#cfe9f0" {...O} strokeWidth={10} />
      <path d="M 300 330 L 420 300 M 300 380 L 470 330" stroke="#fff" strokeWidth={14} opacity={0.6} strokeLinecap="round" />
      <path d="M 700 820 l 40 -40 l -10 50 l 40 -20" stroke="#9cb9c2" strokeWidth={4} fill="none" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={360 + i * 90} cy={760 + (i % 2) * 40} r={6 + (i % 3) * 3} fill="#fff" opacity={0.7} />
      ))}
      {/* sink counter */}
      <rect x={160} y={1010} width={760} height={70} rx={16} fill="#f4f1ea" {...O} />
      <path d="M 380 1080 L 700 1080 L 660 1250 L 420 1250 Z" fill="#e8e4da" {...O} />
      <rect x={520} y={960} width={40} height={60} rx={8} fill="#c9d1d6" {...O} />
      <rect x={720} y={930} width={48} height={84} rx={10} fill="#ff9fb3" {...O} />
      <rect x={260} y={950} width={70} height={64} rx={12} fill="#7c5cff" {...O} />
      {/* floor */}
      <rect y={1330} width={1080} height={590} fill="#d9d4c7" />
      {Array.from({length: 10}).map((_, i) => (
        <line key={i} x1={i * 120} y1={1330} x2={i * 120 - 200} y2={1920} stroke="#bfb9aa" strokeWidth={4} />
      ))}
      {Array.from({length: 6}).map((_, i) => (
        <line key={`h${i}`} x1={0} y1={1400 + i * 100} x2={1080} y2={1400 + i * 100} stroke="#bfb9aa" strokeWidth={4} />
      ))}
      <rect y={1318} width={1080} height={20} fill="#6c9a93" />
    </g>
  );
};

const Eiffel: React.FC<{x: number; y: number; s: number; color: string}> = ({x, y, s, color}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
    <path d="M -10 -420 L 10 -420 L 14 -330 L 40 -200 L 70 -100 L 120 0 L 70 0 Q 0 -80 -70 0 L -120 0 L -70 -100 L -40 -200 L -14 -330 Z" />
    <rect x={-52} y={-206} width={104} height={14} />
    <rect x={-86} y={-110} width={172} height={16} />
    <rect x={-3} y={-470} width={6} height={52} />
  </g>
);

const Cafe: React.FC<{t: number}> = ({t}) => (
  <g>
    <rect width={1080} height={1920} fill="#e9c9a3" />
    <rect width={1080} height={1330} fill="#f1d7b3" />
    {/* big window to Paris */}
    <rect x={90} y={200} width={900} height={640} rx={20} fill="#9fd3f1" {...O} strokeWidth={10} />
    <rect x={90} y={620} width={900} height={220} fill="#d8e9ef" opacity={0.6} />
    <Eiffel x={760} y={720} s={1.05} color="#5a6b8c" />
    {[0, 1, 2].map((i) => (
      <ellipse key={i} cx={((200 + i * 330 + t * 12) % 1100) - 20} cy={300 + i * 50} rx={90} ry={30} fill="#fff" opacity={0.85} />
    ))}
    {Array.from({length: 6}).map((_, i) => (
      <rect key={i} x={110 + i * 150} y={600 - (i % 2) * 40} width={130} height={240 + (i % 2) * 40} fill="#eadfcf" stroke="#b9ad9c" strokeWidth={4} />
    ))}
    <line x1={540} y1={200} x2={540} y2={840} {...O} strokeWidth={10} />
    {/* awning edge */}
    <path d="M 60 150 L 1020 150 L 1020 210 L 60 210 Z" fill="#c0283a" {...O} />
    {Array.from({length: 12}).map((_, i) => (
      <path key={i} d={`M ${60 + i * 80} 210 q 40 40 80 0`} fill={i % 2 ? '#c0283a' : '#f5f2ea'} {...O} strokeWidth={4} />
    ))}
    {/* hanging lamps */}
    {[260, 820].map((x) => (
      <g key={x}>
        <line x1={x} y1={0} x2={x} y2={120} stroke={OUTLINE} strokeWidth={5} />
        <path d={`M ${x - 46} 160 Q ${x} 90 ${x + 46} 160 Z`} fill="#2f3b2e" {...O} />
        <ellipse cx={x} cy={200} rx={160} ry={110} fill="url(#bg-lamp)" />
      </g>
    ))}
    {/* menu board */}
    <rect x={40} y={900} width={240} height={300} rx={10} fill="#2b2f2a" {...O} />
    {[0, 1, 2, 3, 4].map((i) => (
      <rect key={i} x={70} y={950 + i * 46} width={150 - (i % 2) * 40} height={14} rx={7} fill="#f5f2ea" opacity={0.8} />
    ))}
    {/* counter & plants */}
    <rect x={780} y={960} width={300} height={380} fill="#8a5a3c" {...O} />
    <rect x={780} y={940} width={300} height={36} fill="#5e3c27" {...O} />
    <ellipse cx={880} cy={920} rx={60} ry={20} fill="#fff" {...O} strokeWidth={4} />
    <path d="M 40 1330 q 10 -120 60 -150 q -10 70 30 150 Z M 120 1330 q 30 -170 90 -190 q -30 90 -40 190 Z" fill="#4f8f4b" {...O} strokeWidth={4} />
    {/* floor: checker */}
    <rect y={1330} width={1080} height={590} fill="#f3efe6" />
    {Array.from({length: 8}).map((_, r) =>
      Array.from({length: 9}).map((__, c) =>
        (r + c) % 2 ? <rect key={`${r}${c}`} x={c * 120} y={1330 + r * 80} width={120} height={80} fill="#2b2d36" opacity={0.85} /> : null,
      ),
    )}
    {/* table */}
    <ellipse cx={540} cy={1400} rx={230} ry={46} fill="#e9e3d6" {...O} />
    <rect x={526} y={1440} width={28} height={300} fill="#3b3b3b" />
    <g>
      <path d="M 470 1380 h 50 v -40 q -25 -10 -50 0 Z" fill="#fff" {...O} strokeWidth={4} />
      {[0, 1].map((i) => (
        <path key={i} d={`M ${486 + i * 18} ${1326 - ((t * 30 + i * 20) % 40)} q 8 -12 0 -24`} stroke="#fff" strokeWidth={5} fill="none" opacity={0.7} />
      ))}
      <path d="M 580 1384 l 70 -6 l -30 -40 Z" fill="#e8b25a" {...O} strokeWidth={4} />
    </g>
  </g>
);

const Street: React.FC<{t: number}> = ({t}) => (
  <g>
    <defs>
      <linearGradient id="bg-sky" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#ffb07a" />
        <stop offset="0.6" stopColor="#ffd9a8" />
        <stop offset="1" stopColor="#ffe9c9" />
      </linearGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#bg-sky)" />
    <circle cx={300} cy={520} r={90} fill="#fff4d6" opacity={0.9} />
    {[0, 1].map((i) => (
      <ellipse key={i} cx={((150 + i * 520 + t * 10) % 1200) - 60} cy={250 + i * 90} rx={130} ry={36} fill="#fff" opacity={0.7} />
    ))}
    <Eiffel x={560} y={1000} s={1.25} color="#7b6a8f" />
    {/* Haussmann buildings */}
    {[
      {x: -40, w: 360, h: 900},
      {x: 760, w: 380, h: 980},
    ].map((b, i) => (
      <g key={i}>
        <rect x={b.x} y={1330 - b.h} width={b.w} height={b.h} fill="#efe1c6" {...O} />
        <path d={`M ${b.x - 10} ${1330 - b.h} L ${b.x + b.w + 10} ${1330 - b.h} L ${b.x + b.w - 30} ${1330 - b.h - 90} L ${b.x + 30} ${1330 - b.h - 90} Z`} fill="#6f8099" {...O} />
        {Array.from({length: 5}).map((_, r) =>
          Array.from({length: 3}).map((__, c) => (
            <g key={`${r}${c}`}>
              <rect x={b.x + 40 + c * 110} y={1330 - b.h + 60 + r * 160} width={70} height={110} rx={6} fill="#5b7aa6" {...O} strokeWidth={4} />
              <rect x={b.x + 30 + c * 110} y={1330 - b.h + 160 + r * 160} width={90} height={14} fill="#2b2d36" />
            </g>
          )),
        )}
      </g>
    ))}
    {/* lamp post */}
    <rect x={700} y={900} width={18} height={430} fill="#24303f" />
    <path d="M 680 900 h 58 l -10 -60 h -38 Z" fill="#24303f" />
    <ellipse cx={709} cy={880} rx={90} ry={70} fill="url(#bg-lamp)" opacity={0.6} />
    {/* sidewalk */}
    <rect y={1330} width={1080} height={590} fill="#c9c2b6" />
    {Array.from({length: 7}).map((_, i) => (
      <line key={i} x1={i * 180 - 100} y1={1330} x2={i * 180 - 300} y2={1920} stroke="#b0a99c" strokeWidth={4} />
    ))}
    <rect y={1318} width={1080} height={22} fill="#9c958a" />
  </g>
);

/** Departure hall in a storm: rain on the glass, a grounded plane, and a board with one very late flight. */
const AirportDelayed: React.FC<{t: number}> = ({t}) => {
  const blink = Math.sin(t * 7) > -0.35;
  const bolt = Math.exp(-(((t + 1.2) % 3.1) * 7)); // lightning: instant flash, soft fade
  const rows: [string, string, string][] = [
    ['ROME', '18:05', 'ON TIME'],
    ['TOKYO', '18:20', 'ON TIME'],
    ['TO MIKE', '18:45', 'DELAYED'],
  ];
  return (
    <g>
      <defs>
        <linearGradient id="bg-storm" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5f7590" />
          <stop offset="1" stopColor="#a9bccf" />
        </linearGradient>
        <clipPath id="bg-glass">
          <rect x={40} y={180} width={1000} height={960} />
        </clipPath>
      </defs>
      <rect width={1080} height={1920} fill="#dfe6ee" />
      <rect x={40} y={180} width={1000} height={960} fill="url(#bg-storm)" {...O} />
      <g clipPath="url(#bg-glass)">
        <ellipse cx={250} cy={860} rx={260} ry={60} fill="#8499b0" opacity={0.8} />
        <ellipse cx={820} cy={800} rx={300} ry={70} fill="#8499b0" opacity={0.7} />
        <rect x={40} y={1060} width={1000} height={80} fill="#77808a" />
        {/* grounded plane */}
        <g transform="translate(120 985)">
          <path d="M 0 0 L 640 -14 Q 760 8 700 58 L 660 66 L 40 66 Q -30 40 0 0 Z" fill="#ffffff" {...O} />
          <path d="M 20 4 L -40 -130 L 34 -130 L 130 0 Z" fill="#c0283a" {...O} />
          <path d="M 300 40 L 180 100 L 260 100 L 430 44 Z" fill="#dbe2ea" {...O} strokeWidth={5} />
          {Array.from({length: 11}).map((_, i) => <circle key={i} cx={150 + i * 42} cy={22} r={9} fill="#6fa6d4" stroke={OUTLINE} strokeWidth={3} />)}
          <path d="M 672 12 l 48 10 l -10 18 l -44 -6 Z" fill="#6fa6d4" stroke={OUTLINE} strokeWidth={4} />
          <path d="M 180 66 v 20 M 560 66 v 20" stroke={OUTLINE} strokeWidth={8} />
          <circle cx={180} cy={92} r={14} fill="#222" />
          <circle cx={560} cy={92} r={14} fill="#222" />
        </g>
        {Array.from({length: 46}).map((_, i) => {
          const y = ((i * 137 + t * 1500) % 1100) + 140;
          const x = ((i * 71) % 1060) + 20 - (y - 140) * 0.12;
          return <line key={i} x1={x} y1={y} x2={x - 9} y2={y + 64} stroke="#e8f3ff" strokeWidth={4} opacity={0.5} strokeLinecap="round" />;
        })}
      </g>
      <rect x={43} y={183} width={994} height={954} fill="#f2f8ff" opacity={bolt * 0.8} />
      {[290, 540, 790].map((x) => <line key={x} x1={x} y1={180} x2={x} y2={1140} stroke={OUTLINE} strokeWidth={8} />)}
      {/* departures board */}
      <path d="M 260 0 V 300 M 820 0 V 300" stroke="#3a4150" strokeWidth={16} />
      <rect x={90} y={296} width={900} height={440} rx={22} fill="#161a24" {...O} strokeWidth={9} />
      <rect x={114} y={320} width={852} height={84} rx={12} fill="#ffd400" />
      <text x={146} y={384} fontFamily="Anton" fontSize={62} letterSpacing={4} fill="#161a24">DEPARTURES</text>
      <path d="M 846 382 l 76 -26 q 14 -6 10 -14 q -4 -6 -18 -2 l -24 8 l -42 -20 l -14 6 l 28 24 l -20 8 l -14 -8 l -10 4 Z" fill="#161a24" />
      {rows.map(([to, at, st], i) => {
        const late = i === 2;
        return (
          <g key={to}>
            <rect x={114} y={420 + i * 100} width={852} height={86} rx={10} fill={late ? '#5a1420' : '#252b3a'} />
            <text x={146} y={484 + i * 100} fontFamily="Anton" fontSize={58} letterSpacing={2} fill="#ffffff">{to}</text>
            <text x={478} y={484 + i * 100} fontFamily="Anton" fontSize={58} letterSpacing={2} fill="#ffd86b">{at}</text>
            <text x={690} y={484 + i * 100} fontFamily="Anton" fontSize={58} letterSpacing={2} fill={late ? '#ff5468' : '#4fe08d'} opacity={late && !blink ? 0.55 : 1}>{st}</text>
          </g>
        );
      })}
      <rect y={1330} width={1080} height={590} fill="#c7cfd8" />
      {Array.from({length: 6}).map((_, i) => <rect key={i} x={0} y={1360 + i * 100} width={1080} height={6} fill="#b3bcc7" />)}
      <rect y={1140} width={1080} height={190} fill="#e9eef4" />
      <rect y={1318} width={1080} height={20} fill="#9aa6b4" />
    </g>
  );
};

// The next three sets keep their ground line high (about y=1090), so a car can park at y=1390 with people behind it.

/** The kind of place that sells a car like that. */
const Lot: React.FC<{t: number}> = ({t}) => (
  <g>
    <defs>
      <linearGradient id="bg-day" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#59b8f5" />
        <stop offset="1" stopColor="#d9f2ff" />
      </linearGradient>
    </defs>
    <rect width={1080} height={1100} fill="url(#bg-day)" />
    <circle cx={930} cy={330} r={74} fill="#fff0a8" />
    {[0, 1, 2].map((i) => {
      const x = ((160 + i * 470 + t * 11) % 1400) - 160;
      const y = 150 + i * 120;
      return (
        <g key={i} fill="#fff" opacity={0.92}>
          <ellipse cx={x} cy={y} rx={104} ry={32} />
          <ellipse cx={x - 34} cy={y - 22} rx={46} ry={34} />
          <ellipse cx={x + 30} cy={y - 28} rx={54} ry={38} />
        </g>
      );
    })}
    <path d="M 0 960 Q 180 860 380 940 Q 620 850 820 930 Q 980 880 1080 940 L 1080 1100 L 0 1100 Z" fill="#8ccf86" />
    <path d="M 0 1020 Q 240 950 480 1010 Q 760 940 1080 1010 L 1080 1100 L 0 1100 Z" fill="#6fbb6d" />
    {/* the sign says it all */}
    <rect x={84} y={290} width={22} height={810} fill="#7d848e" {...O} />
    <rect x={506} y={290} width={22} height={810} fill="#7d848e" {...O} />
    <rect x={34} y={104} width={544} height={196} rx={18} fill="#ffd400" {...O} strokeWidth={9} />
    <rect x={51} y={121} width={510} height={162} rx={10} fill="#d6282f" />
    <text x={306} y={213} textAnchor="middle" fontFamily="Anton" fontSize={82} letterSpacing={2} fill="#fff">CHEAP-O CARS</text>
    <text x={306} y={266} textAnchor="middle" fontFamily="Anton" fontSize={36} letterSpacing={3} fill="#ffd400">NO REFUNDS. NO QUESTIONS.</text>
    {/* bunting */}
    {[[0, 520, 1080, 470, 90], [0, 640, 1080, 560, 110]].map(([x0, y0, x1, y1, sag], k) => (
      <g key={k}>
        <path d={`M ${x0} ${y0} Q 540 ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`} stroke="#4a4e57" strokeWidth={4} fill="none" />
        {Array.from({length: 15}).map((_, i) => {
          const u = (i + 0.5) / 15;
          const y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * ((y0 + y1) / 2 + sag * 2) + u * u * y1;
          return <path key={i} d="M -22 0 H 22 L 0 48 Z" transform={`translate(${u * 1080} ${y}) rotate(${Math.sin(t * 3 + i) * 9})`} fill={['#ff5a3c', '#ffd400', '#2f7cf6', '#2fbf71'][(i + k) % 4]} {...O} strokeWidth={4} />;
        })}
      </g>
    ))}
    {/* office */}
    <rect x={790} y={800} width={310} height={300} fill="#f1e3c8" {...O} />
    <path d="M 760 806 L 820 710 L 1100 710 L 1100 806 Z" fill="#c4664a" {...O} />
    <rect x={830} y={880} width={120} height={90} rx={6} fill="#9fd3f1" {...O} strokeWidth={5} />
    <rect x={980} y={880} width={90} height={220} fill="#7a4a35" {...O} strokeWidth={5} />
    <g transform="rotate(-5 890 1010)">
      <rect x={812} y={984} width={156} height={62} rx={6} fill="#fff" {...O} strokeWidth={4} />
      <text x={890} y={1028} textAnchor="middle" fontFamily="Anton" fontSize={34} fill="#d6282f">AS IS LOL</text>
    </g>
    {/* cracked tarmac */}
    <rect y={1090} width={1080} height={830} fill="#8c929b" />
    <rect y={1084} width={1080} height={16} fill="#6c717a" />
    {[60, 420, 780].map((x) => <path key={x} d={`M ${x} 1130 L ${x - 60} 1400`} stroke="#e9edf2" strokeWidth={13} opacity={0.8} />)}
    <path d="M 120 1620 l 90 -30 l 60 40 l 110 -26 l 70 34 M 700 1700 l 80 -40 l 70 26 l 90 -34 M 300 1820 l 120 -20 l 60 30" stroke="#737983" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    {[[90, 1600], [980, 1560], [640, 1790]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q -16 -34 -26 -44 M ${x} ${y} q 0 -40 4 -56 M ${x} ${y} q 16 -30 30 -40`} stroke="#5fa35c" strokeWidth={8} fill="none" strokeLinecap="round" />)}
  </g>
);

/** Tony's bay. "show" turns the lights down and the spotlights on. */
const Bay: React.FC<{t: number; show?: boolean}> = ({t, show}) => (
  <g>
    <rect width={1080} height={1920} fill="#8f9399" />
    <rect width={1080} height={1100} fill="#c9b994" />
    {Array.from({length: 27}).map((_, i) => <rect key={i} x={i * 40} y={0} width={18} height={1100} fill="#b9a983" />)}
    <rect x={36} y={240} width={590} height={156} rx={16} fill="#e2483d" {...O} />
    <text x={331} y={342} textAnchor="middle" fontFamily="Anton" fontSize={88} letterSpacing={4} fill="#fff">TONY'S AUTO</text>
    <text x={331} y={382} textAnchor="middle" fontFamily="Anton" fontSize={27} letterSpacing={5} fill="#ffd400">BRAKES · TIRES · TEETH!</text>
    {/* pegboard */}
    <rect x={420} y={440} width={300} height={360} rx={8} fill="#a57e52" {...O} />
    {Array.from({length: 7}).map((_, r) => Array.from({length: 6}).map((__, c) => <circle key={`${r}${c}`} cx={448 + c * 49} cy={468 + r * 50} r={4} fill="#6e5234" />))}
    <g stroke={OUTLINE} strokeWidth={4}>
      <rect x={456} y={500} width={18} height={140} rx={6} fill="#a9b0b8" />
      <circle cx={465} cy={500} r={22} fill="#a9b0b8" />
      <rect x={518} y={490} width={64} height={28} rx={8} fill="#2b2d36" />
      <rect x={540} y={518} width={20} height={110} rx={6} fill="#e2483d" />
      <path d="M 620 492 h 58 v 28 h -20 v 116 h -18 v -116 h -20 Z" fill="#ffd400" />
      <circle cx={500} cy={720} r={42} fill="none" strokeWidth={11} />
      <rect x={590} y={680} width={90} height={84} rx={8} fill="#2f7cf6" />
    </g>
    {/* tool chest, tyres, lift posts */}
    <rect x={840} y={800} width={210} height={300} rx={12} fill="#d6282f" {...O} />
    {[0, 1, 2, 3].map((i) => (
      <g key={i}>
        <rect x={858} y={822 + i * 66} width={174} height={52} rx={6} fill="#b81f27" {...O} strokeWidth={4} />
        <rect x={912} y={842 + i * 66} width={66} height={11} rx={5} fill="#dfe4ea" />
      </g>
    ))}
    {[0, 1, 2].map((i) => <ellipse key={i} cx={104} cy={1064 - i * 58} rx={92} ry={34} fill="#23242c" {...O} />)}
    <path d="M 540 0 V 90" stroke={OUTLINE} strokeWidth={7} />
    <path d="M 470 140 L 500 86 H 580 L 610 140 Z" fill="#3a5a40" {...O} />
    <ellipse cx={540} cy={300} rx={460} ry={250} fill="url(#bg-lamp)" opacity={0.4} />
    {/* floor */}
    <rect y={1092} width={1080} height={26} fill="#ffd400" />
    {Array.from({length: 15}).map((_, i) => <path key={i} d={`M ${i * 78 - 20} 1118 l 26 -26 h 36 l -26 26 Z`} fill="#23242c" />)}
    {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={i * 260} y1={1118} x2={i * 260 - 190} y2={1920} stroke="#7f838a" strokeWidth={5} />)}
    <ellipse cx={250} cy={1610} rx={170} ry={38} fill="#5d6166" opacity={0.6} />
    <ellipse cx={820} cy={1740} rx={130} ry={30} fill="#5d6166" opacity={0.5} />
    {show && (
      <g>
        <rect width={1080} height={1920} fill="#0a0b22" opacity={0.8} />
        {[[180, '#ff4df2', 0], [540, '#fff3b0', 1.7], [900, '#3df0ff', 3.1]].map(([x, c, k]) => {
          const a = Math.sin(t * 1.5 + Number(k)) * 13;
          return (
            <g key={String(x)} transform={`rotate(${a} ${x} -40)`}>
              <path d={`M ${Number(x) - 26} -40 L ${Number(x) + 26} -40 L ${Number(x) + 300} 1420 L ${Number(x) - 300} 1420 Z`} fill={String(c)} opacity={0.17} />
              <path d={`M ${Number(x) - 14} -40 L ${Number(x) + 14} -40 L ${Number(x) + 160} 1420 L ${Number(x) - 160} 1420 Z`} fill={String(c)} opacity={0.17} />
            </g>
          );
        })}
        <ellipse cx={540} cy={1400} rx={620} ry={120} fill="#fff" opacity={0.1} />
        {Array.from({length: 11}).map((_, i) => <ellipse key={i} cx={((i * 131 + t * 40) % 1300) - 110} cy={1290 + (i % 3) * 60} rx={170} ry={44} fill="#cfd6ff" opacity={0.09} />)}
      </g>
    )}
  </g>
);

/** Night street, scrolling fast to the left. Every layer tiles, so it can run forever. */
const NightDrive: React.FC<{t: number}> = ({t}) => {
  const layer = (speed: number, w: number, draw: (i: number) => React.ReactNode, n: number) => {
    const off = (t * speed) % (w * n);
    return Array.from({length: n * 2}).map((_, i) => {
      const x = i * w - off;
      return x > -w * 1.5 && x < 1080 + w * 0.5 ? <g key={i} transform={`translate(${x} 0)`}>{draw(i % n)}</g> : null;
    });
  };
  const walls = ['#5a6fae', '#8a5c9c', '#4e8496', '#a0637a'];
  return (
    <g>
      <defs>
        <linearGradient id="bg-dusk" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0d1240" />
          <stop offset="0.7" stopColor="#3b3f94" />
          <stop offset="1" stopColor="#8a62b0" />
        </linearGradient>
      </defs>
      <rect width={1080} height={1110} fill="url(#bg-dusk)" />
      {Array.from({length: 40}).map((_, i) => <circle key={i} cx={(i * 197 + 1080 * 9 - t * 14) % 1080} cy={30 + ((i * 113) % 620)} r={2 + (i % 3)} fill="#fff" opacity={0.45 + 0.4 * Math.sin(t * 2 + i)} />)}
      <circle cx={210} cy={420} r={62} fill="#fdf3c8" />
      {/* far skyline */}
      {layer(150, 150, (i) => (
        <g>
          <rect x={0} y={760 - ((i * 53) % 190)} width={140} height={340 + ((i * 53) % 190)} fill="#2b2f74" />
          {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={22 + (k % 3) * 38} y={800 - ((i * 53) % 190) + Math.floor(k / 3) * 56} width={18} height={24} fill="#ffd98a" opacity={(i + k) % 3 ? 0.75 : 0.15} />)}
        </g>
      ), 10)}
      {/* houses */}
      {layer(820, 460, (i) => (
        <g>
          <rect x={20} y={820} width={330} height={290} fill={walls[i]} {...O} />
          <path d="M -8 826 L 185 690 L 378 826 Z" fill="#33375f" {...O} />
          <rect x={60} y={880} width={84} height={84} rx={5} fill="#ffe28a" {...O} strokeWidth={5} />
          <path d="M 102 880 v 84 M 60 922 h 84" stroke={OUTLINE} strokeWidth={5} />
          <rect x={226} y={930} width={82} height={180} rx={6} fill="#3a2a44" {...O} strokeWidth={5} />
          <circle cx={292} cy={1022} r={6} fill="#ffd400" />
          <rect x={394} y={960} width={18} height={150} fill="#4a3346" {...O} strokeWidth={4} />
          <circle cx={403} cy={926} r={62} fill="#2f6f57" {...O} />
        </g>
      ), 4)}
      {/* fence and lamp posts */}
      {layer(1300, 90, () => <path d="M 8 1130 V 1052 L 24 1034 L 40 1052 V 1130 M 50 1130 V 1052 L 66 1034 L 82 1052 V 1130 M 0 1078 H 90 M 0 1106 H 90" stroke="#cfd6f2" strokeWidth={10} fill="none" />, 16)}
      {layer(1650, 1240, () => (
        <g>
          <path d="M 200 1140 V 560 Q 200 520 240 520 H 300" stroke="#23264d" strokeWidth={18} fill="none" />
          <path d="M 270 520 h 70 l -10 26 h -50 Z" fill="#ffe9a8" {...O} strokeWidth={5} />
          <path d="M 280 546 h 50 L 460 1140 H 150 Z" fill="#ffe9a8" opacity={0.16} />
        </g>
      ), 2)}
      {/* pavement and road */}
      <rect y={1120} width={1080} height={70} fill="#7b80a6" />
      <rect y={1186} width={1080} height={16} fill="#4d5178" />
      <rect y={1202} width={1080} height={718} fill="#34375a" />
      {layer(2300, 420, () => <rect x={0} y={1560} width={230} height={26} rx={8} fill="#ffd86b" />, 5)}
      {layer(2600, 540, () => <path d="M 0 1330 h 150 M 240 1700 h 190 M 60 1840 h 120" stroke="#474b74" strokeWidth={9} strokeLinecap="round" />, 4)}
    </g>
  );
};

/** Fast-food kitchen counter, with the evidence piled up in the middle. */
const Burger: React.FC<{t: number}> = ({t}) => (
  <g>
    <rect width={1080} height={1920} fill="#f9e3bd" />
    {/* tiled wall */}
    {Array.from({length: 9}).map((_, r) =>
      Array.from({length: 10}).map((__, c) => (
        <rect key={`${r}-${c}`} x={c * 116 - (r % 2) * 58} y={640 + r * 44} width={110} height={38} rx={5} fill={(r + c) % 5 === 0 ? '#f2b8a0' : '#fff2dc'} />
      )),
    )}
    {/* sign with chasing bulbs */}
    <rect x={118} y={360} width={520} height={150} rx={26} fill="#d6282f" {...O} strokeWidth={9} />
    <text x={378} y={466} textAnchor="middle" fontFamily="Anton" fontSize={92} letterSpacing={3} fill="#ffd400">BIG BUNS</text>
    {Array.from({length: 12}).map((_, i) => (
      <circle key={i} cx={148 + i * 42} cy={376} r={7} fill={(Math.floor(t * 4) + i) % 3 === 0 ? '#fff8c4' : '#ff9a6b'} />
    ))}
    {/* menu boards */}
    <rect x={118} y={540} width={250} height={230} rx={14} fill="#2b2f3a" {...O} />
    <rect x={388} y={540} width={250} height={230} rx={14} fill="#2b2f3a" {...O} />
    <g transform="translate(243 640)">
      <path d="M -62 -6 Q -62 -56 0 -56 Q 62 -56 62 -6 Z" fill="#eab063" {...O} strokeWidth={4} />
      <rect x={-68} y={-6} width={136} height={14} rx={7} fill="#79c24a" />
      <rect x={-64} y={6} width={128} height={20} rx={9} fill="#6b3a22" />
      <path d="M -62 26 h 124 q 0 26 -22 26 h -80 q -22 0 -22 -26 Z" fill="#e0a052" {...O} strokeWidth={4} />
      <text x={0} y={108} textAnchor="middle" fontFamily="Anton" fontSize={44} fill="#ffd400">$5</text>
    </g>
    <g transform="translate(513 640)">
      {[-36, -18, 0, 18, 36].map((x, i) => <rect key={x} x={x - 7} y={-62 + (i % 2) * 12} width={14} height={80} rx={3} fill="#ffc93c" stroke={OUTLINE} strokeWidth={3} />)}
      <path d="M -52 -6 Q 0 14 52 -6 L 40 54 H -40 Z" fill="#d6282f" {...O} strokeWidth={4} />
      <text x={0} y={108} textAnchor="middle" fontFamily="Anton" fontSize={44} fill="#ffd400">$3</text>
    </g>
    {/* soda machine */}
    <rect x={730} y={600} width={250} height={400} rx={18} fill="#c9ced6" {...O} />
    <rect x={750} y={620} width={210} height={130} rx={10} fill="#d6282f" {...O} strokeWidth={4} />
    <text x={855} y={708} textAnchor="middle" fontFamily="Anton" fontSize={62} fill="#fff">SODA</text>
    {['#6b3a22', '#ff8a3c', '#4fb14a'].map((c, i) => (
      <g key={c}>
        <rect x={768 + i * 64} y={780} width={46} height={46} rx={8} fill={c} {...O} strokeWidth={4} />
        <rect x={784 + i * 64} y={826} width={14} height={28} fill="#7d848e" />
      </g>
    ))}
    {/* counter */}
    <rect x={-20} y={1000} width={1120} height={44} rx={10} fill="#dfe4ea" {...O} />
    <rect x={-20} y={1044} width={1120} height={286} fill="#d6282f" {...O} />
    <rect x={-20} y={1130} width={1120} height={36} fill="#ffd400" />
    {/* the pile: crushed burgers and ketchup */}
    <g transform="translate(556 1000)">
      <path d="M -150 2 q 40 -22 92 -8 q 70 -20 128 2 q 50 -8 82 8 Z" fill="#d6282f" />
      {[
        [-96, -20, -4], [-6, -22, 3], [84, -20, -2],
        [-54, -58, 6], [38, -60, -5],
        [-8, -98, 4],
      ].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(0.92)`}>
          <path d="M -54 -4 Q -52 -28 0 -28 Q 52 -28 54 -4 Z" fill="#eab063" {...O} strokeWidth={4} />
          <path d="M -60 -5 q 12 12 24 0 q 12 12 24 0 q 12 12 24 0 q 12 12 24 0 q 12 12 24 0 L 56 6 L -56 6 Z" fill="#79c24a" stroke={OUTLINE} strokeWidth={3} />
          <rect x={-56} y={4} width={112} height={10} rx={5} fill="#6b3a22" />
          <path d="M -52 13 h 104 q -2 12 -18 12 h -68 q -16 0 -18 -12 Z" fill="#e0a052" {...O} strokeWidth={4} />
        </g>
      ))}
    </g>
    {/* floor */}
    <rect y={1330} width={1080} height={590} fill="#f3d9b4" />
    {Array.from({length: 8}).map((_, r) =>
      Array.from({length: 9}).map((__, c) => ((r + c) % 2 ? <rect key={`${r}${c}`} x={c * 120} y={1330 + r * 80} width={120} height={80} fill="#e2624f" opacity={0.55} /> : null)),
    )}
    <rect y={1318} width={1080} height={20} fill="#8c1c22" />
  </g>
);

/** Night pier with a dead lighthouse in the middle and ships waiting on the horizon. */
const Harbor: React.FC<{t: number}> = ({t}) => {
  const wave = (y: number, amp: number, speed: number, len: number) => {
    let d = `M -60 ${y}`;
    for (let x = -60; x <= 1140; x += len) d += ` q ${len / 4} ${-amp} ${len / 2} 0 t ${len / 2} 0`;
    return {d, dx: ((t * speed) % len) - len / 2};
  };
  const ship = (x: number, y: number, s: number, flip: 1 | -1, k: number) => (
    <g transform={`translate(${x} ${y + Math.sin(t * 1.3 + k) * 5}) scale(${s * flip} ${s}) rotate(${Math.sin(t * 1.1 + k) * 1.6})`}>
      <path d="M -120 0 L 120 0 L 92 50 L -98 50 Z" fill="#b8323f" {...O} />
      <rect x={-72} y={-44} width={112} height={44} fill="#f4f1ea" {...O} />
      <rect x={-46} y={-82} width={56} height={38} fill="#f4f1ea" {...O} />
      <path d="M 52 0 v -74 h 26 v 74" fill="#e9b23c" {...O} />
      {[-52, -22, 8].map((wx) => <rect key={wx} x={wx} y={-32} width={18} height={18} rx={3} fill="#ffe28a" />)}
      <rect x={-32} y={-72} width={28} height={16} rx={3} fill="#ffe28a" />
    </g>
  );
  return (
    <g>
      <defs>
        <linearGradient id="bg-night" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0c1233" />
          <stop offset="0.6" stopColor="#26397a" />
          <stop offset="1" stopColor="#5470b8" />
        </linearGradient>
        <linearGradient id="bg-sea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#4a86c4" />
          <stop offset="1" stopColor="#2a5a94" />
        </linearGradient>
      </defs>
      <rect width={1080} height={800} fill="url(#bg-night)" />
      {Array.from({length: 46}).map((_, i) => (
        <circle key={i} cx={(i * 197) % 1080} cy={40 + ((i * 113) % 640)} r={2 + (i % 3)} fill="#fff" opacity={0.45 + 0.45 * Math.sin(t * 2 + i * 1.7)} />
      ))}
      <circle cx={236} cy={478} r={98} fill="#fdf3c8" opacity={0.12} />
      <circle cx={236} cy={478} r={62} fill="#fdf3c8" {...O} strokeWidth={5} />
      {[[214, 460, 13], [256, 492, 9], [226, 506, 6]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#e9dba0" />)}
      {/* sea */}
      <rect y={790} width={1080} height={560} fill="url(#bg-sea)" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={236 - 58 + i * 5 + Math.sin(t * 2 + i) * 8} y={812 + i * 34} width={116 - i * 10} height={9} rx={5} fill="#fdf3c8" opacity={0.55 - i * 0.07} />
      ))}
      {ship(880, 756, 0.95, -1, 0)}
      {ship(92, 772, 0.6, 1, 2)}
      {[{y: 850, a: 12, v: 16, l: 220}, {y: 940, a: 15, v: -22, l: 260}, {y: 1050, a: 18, v: 28, l: 300}, {y: 1180, a: 22, v: -34, l: 340}].map((w) => {
        const {d, dx} = wave(w.y, w.a, w.v, w.l);
        return <path key={w.y} d={d} transform={`translate(${dx} 0)`} stroke="#8fc0ec" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.6} />;
      })}
      {/* lighthouse: lamp dead, sign says so */}
      <g transform="translate(556 0)">
        <path d="M -150 1064 Q -130 984 -74 992 Q -30 950 24 976 Q 84 962 104 1010 Q 150 1018 158 1064 Z" fill="#59636f" {...O} />
        <path d="M -62 992 L -38 612 L 38 612 L 62 992 Z" fill="#fbf7ee" {...O} />
        {[[664, 728, 41.3, 45.3], [792, 856, 49.4, 53.4], [920, 974, 57.5, 60.9]].map(([y0, y1, w0, w1]) => (
          <path key={y0} d={`M ${-w0} ${y0} L ${w0} ${y0} L ${w1} ${y1} L ${-w1} ${y1} Z`} fill="#d6282f" />
        ))}
        <rect x={-56} y={594} width={112} height={20} rx={5} fill="#2b2f3a" {...O} strokeWidth={5} />
        <rect x={-34} y={520} width={68} height={76} fill="#39435a" {...O} strokeWidth={5} />
        <path d="M -20 532 l 16 24 l -12 6 l 22 26" stroke="#aebad0" strokeWidth={4} fill="none" />
        <path d="M -46 522 Q 0 446 46 522 Z" fill="#d6282f" {...O} strokeWidth={5} />
        <circle cx={0} cy={474} r={9} fill="#e8c14a" {...O} strokeWidth={4} />
        {[0, 1, 2].map((i) => {
          const p = (t * 0.45 + i / 3) % 1;
          return <circle key={i} cx={30 + p * 34 + Math.sin(p * 9) * 6} cy={530 - p * 130} r={9 + p * 20} fill="#8d97a8" opacity={0.55 * (1 - p)} />;
        })}
        <g transform="rotate(-7 0 760)">
          <rect x={-104} y={716} width={208} height={92} rx={8} fill="#ffd400" {...O} />
          <text x={0} y={758} textAnchor="middle" fontFamily="Anton" fontSize={38} letterSpacing={1} fill="#1d1b24">BULB</text>
          <text x={0} y={797} textAnchor="middle" fontFamily="Anton" fontSize={36} letterSpacing={1} fill="#d6282f">BROKEN</text>
        </g>
      </g>
      {/* pier */}
      <rect y={1330} width={1080} height={590} fill="#8a6142" />
      {Array.from({length: 9}).map((_, i) => (
        <g key={i}>
          <rect y={1330 + i * 68} width={1080} height={60} fill={i % 2 ? '#94694a' : '#835b3d'} />
          <rect y={1390 + i * 68} width={1080} height={8} fill="#4d3423" />
          {[70 + (i % 2) * 90, 520 - (i % 3) * 60, 960 - (i % 2) * 80].map((x) => <circle key={x} cx={x} cy={1360 + i * 68} r={5} fill="#4d3423" />)}
        </g>
      ))}
      <rect y={1312} width={1080} height={24} fill="#5c3f2a" {...O} strokeWidth={5} />
      {[34, 1046].map((x) => (
        <g key={x}>
          <rect x={x - 34} y={1130} width={68} height={210} rx={10} fill="#6f4c33" {...O} />
          <rect x={x - 40} y={1118} width={80} height={26} rx={8} fill="#8a6142" {...O} strokeWidth={5} />
          <path d={`M ${x - 36} 1190 h 72 M ${x - 36} 1208 h 72`} stroke="#e3d3ae" strokeWidth={11} />
        </g>
      ))}
    </g>
  );
};

const Airport: React.FC<{t: number; landed?: boolean}> = ({t, landed}) => (
  <g>
    <rect width={1080} height={1920} fill="#dfe6ee" />
    <rect width={1080} height={1330} fill="#e9eef4" />
    {/* glass wall with plane */}
    <rect x={40} y={180} width={1000} height={620} fill="#a9d6f5" {...O} />
    {Array.from({length: 5}).map((_, i) => (
      <line key={i} x1={40 + i * 250} y1={180} x2={40 + i * 250} y2={800} {...O} />
    ))}
    <g transform={`translate(${((t * 60) % 1400) - 300} 420) scale(1.1)`}>
      <path d="M 0 0 L 260 -10 Q 300 0 260 12 L 0 14 Z" fill="#fff" {...O} strokeWidth={4} />
      <path d="M 120 0 L 60 -70 L 90 -70 L 170 0 Z M 120 10 L 70 70 L 100 70 L 170 10 Z M 10 0 L -10 -40 L 10 -40 L 40 0 Z" fill="#c0283a" {...O} strokeWidth={4} />
    </g>
    {/* arrivals board */}
    <rect x={160} y={880} width={760} height={330} rx={16} fill="#1b1f2a" {...O} />
    <rect x={190} y={905} width={260} height={40} rx={6} fill="#ffd400" />
    {[0, 1, 2, 3].map((i) => (
      <g key={i}>
        <rect x={190} y={970 + i * 56} width={420} height={36} rx={4} fill="#2c3242" />
        <rect x={640} y={970 + i * 56} width={250} height={36} rx={4} fill={i === 0 ? '#2fd27a' : '#2c3242'} opacity={i === 0 ? 0.9 : 1} />
      </g>
    ))}
    {landed && (
      <g fontFamily="Anton" letterSpacing={2}>
        <text x={320} y={938} textAnchor="middle" fontSize={34} fill="#111">ARRIVALS</text>
        {[['PARIS', 'LANDED'], ['ROME', 'ON TIME'], ['OSLO', 'LOST'], ['TOKYO', 'ON TIME']].map(([a, b], i) => (
          <g key={a} fontSize={32}>
            <text x={206} y={1000 + i * 56} fill={i ? '#c9d1e0' : '#ffffff'}>{a}</text>
            <text x={765} y={1000 + i * 56} textAnchor="middle" fill={i ? '#c9d1e0' : '#0d2d1a'}>{b}</text>
          </g>
        ))}
      </g>
    )}
    <rect y={1330} width={1080} height={590} fill="#c7cfd8" />
    {Array.from({length: 6}).map((_, i) => (
      <rect key={i} x={0} y={1360 + i * 100} width={1080} height={6} fill="#b3bcc7" />
    ))}
    <rect y={1318} width={1080} height={20} fill="#9aa6b4" />
  </g>
);

const Clinic: React.FC<{t: number; trashed: boolean; hiring?: boolean}> = ({t, trashed, hiring}) => {
  const buzz = Math.sin(t * 29) > 0.9 || Math.sin(t * 7.3) > 0.97 ? 0.35 : 1; // neon flicker
  const bulb = trashed ? 0.25 : Math.sin(t * 17) > 0.95 ? 0.5 : 1;
  const sway = Math.sin(t * 1.6) * (trashed ? 14 : 4);
  return (
    <g>
      <defs>
        <filter id="neon" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="9" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="bg-bulb" cx="0.5" cy="0.3" r="0.6">
          <stop offset="0" stopColor="#fff1b8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff1b8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* grimy walls */}
      <rect width={1080} height={1920} fill="#2f3d3a" />
      <rect width={1080} height={1330} fill="#3d4f4a" />
      {Array.from({length: 14}).map((_, i) => (
        <ellipse key={i} cx={(i * 173) % 1080} cy={200 + ((i * 311) % 1000)} rx={40 + (i % 4) * 22} ry={20 + (i % 3) * 14} fill="#2a3532" opacity={0.35} />
      ))}
      <path d="M 0 960 L 1080 960" stroke="#2a3532" strokeWidth={8} />
      {/* pipes */}
      <path d="M 0 110 L 1080 110 M 960 110 L 960 600" stroke="#5c615e" strokeWidth={26} fill="none" />
      <circle cx={960} cy={110} r={22} fill="#4a4e4b" {...O} strokeWidth={4} />
      {/* neon sign */}
      <g opacity={trashed ? 0.9 : 1}>
        <rect x={150} y={190} width={780} height={250} rx={28} fill="#151a1a" {...O} />
        <text x={540} y={330} textAnchor="middle" fontFamily="Anton" fontSize={120} letterSpacing={6} fill="#ff4fd8" filter="url(#neon)" opacity={buzz}>
          {trashed ? 'LOOKS' : 'LOOKSMAXX'}
        </text>
        {trashed && (
          <text x={765} y={330} fontFamily="Anton" fontSize={120} letterSpacing={6} fill="#4a2a44">
            MAXX
          </text>
        )}
        <text x={540} y={410} textAnchor="middle" fontFamily="Anton" fontSize={52} letterSpacing={14} fill="#4ff0ff" filter="url(#neon)">
          UNDERGROUND
        </text>
      </g>
      {/* JAWLINES ONLY sign */}
      <g transform={trashed ? 'rotate(14 250 560)' : 'rotate(-3 250 560)'}>
        <rect x={90} y={500} width={320} height={150} rx={10} fill="#f4e04d" {...O} />
        <text x={250} y={562} textAnchor="middle" fontFamily="Anton" fontSize={50} fill="#111">JAWLINES</text>
        <text x={250} y={622} textAnchor="middle" fontFamily="Anton" fontSize={50} fill="#d62839">ONLY!</text>
      </g>
      {/* jawline poster */}
      <g transform={trashed ? 'rotate(-28 820 620) translate(0 40)' : 'rotate(2 820 620)'}>
        <rect x={680} y={490} width={280} height={330} fill="#e9e2d0" {...O} />
        <path d="M 760 560 Q 820 520 880 560 L 890 650 L 850 720 L 790 720 L 750 650 Z" fill="#d6a37e" {...O} strokeWidth={4} />
        <path d="M 750 650 L 790 720 M 890 650 L 850 720" stroke="#ff3b4e" strokeWidth={6} />
        <path d="M 700 690 l 40 -10 M 940 690 l -40 -10" stroke="#ff3b4e" strokeWidth={5} markerEnd="" />
        <text x={820} y={790} textAnchor="middle" fontFamily="Anton" fontSize={34} fill="#111">BEFORE / AFTER</text>
        {trashed && <path d="M 680 490 L 800 640 L 700 820" stroke="#3d4f4a" strokeWidth={30} fill="none" />}
      </g>
      {/* CASH ONLY */}
      <g transform="rotate(4 560 560)">
        <rect x={460} y={520} width={190} height={90} rx={8} fill="#2fbf71" {...O} strokeWidth={4} />
        <text x={555} y={580} textAnchor="middle" fontFamily="Anton" fontSize={40} fill="#0d2d1a">CASH ONLY</text>
      </g>
      {/* hanging bulb */}
      <g transform={`rotate(${sway} 540 0)`}>
        {!hiring && <line x1={540} y1={0} x2={540} y2={700} stroke="#111" strokeWidth={4} />}
        {!hiring && <circle cx={540} cy={720} r={26} fill={trashed ? '#666' : '#fff1b8'} opacity={bulb} {...O} strokeWidth={4} />}
        <ellipse cx={540} cy={900} rx={420} ry={360} fill="url(#bg-bulb)" opacity={bulb} />
      </g>
      {hiring && (
        <g transform={`rotate(${Math.sin(t * 1.4) * 2.5} 555 606)`}>
          <path d="M 500 606 L 470 652 M 610 606 L 640 652" stroke="#111" strokeWidth={5} />
          <rect x={424} y={650} width={262} height={140} rx={10} fill="#ffffff" {...O} />
          <text x={555} y={716} textAnchor="middle" fontFamily="Anton" fontSize={56} letterSpacing={1} fill="#d62839">NOW HIRING</text>
          <text x={555} y={766} textAnchor="middle" fontFamily="Anton" fontSize={32} letterSpacing={2} fill="#1d1b24">MUST HAVE A JAW</text>
        </g>
      )}
      {/* operating chair */}
      <g transform={trashed ? 'translate(120 1250) rotate(-78)' : 'translate(120 1250)'}>
        <rect x={-40} y={-40} width={300} height={50} rx={25} fill="#7a1f2b" {...O} />
        <rect x={210} y={-200} width={50} height={190} rx={25} fill="#7a1f2b" {...O} />
        <rect x={90} y={10} width={26} height={90} fill="#8a8f96" {...O} strokeWidth={4} />
        <rect x={40} y={94} width={130} height={20} rx={8} fill="#5e636a" {...O} strokeWidth={4} />
      </g>
      {/* tool tray */}
      {!trashed && (
        <g>
          <rect x={860} y={1030} width={18} height={300} fill="#8a8f96" />
          <rect x={790} y={1010} width={170} height={26} rx={6} fill="#c7ccd2" {...O} strokeWidth={4} />
          <g transform="rotate(-14 860 990)">
            <rect x={810} y={982} width={120} height={22} rx={6} fill="#e8f4ff" {...O} strokeWidth={3} />
            <rect x={930} y={988} width={40} height={10} fill="#8a8f96" />
            <rect x={780} y={986} width={30} height={14} fill="#8a8f96" />
          </g>
          <path d="M 820 1004 l 30 -26 l 6 6 l -30 26 Z" fill="#8a8f96" {...O} strokeWidth={3} />
        </g>
      )}
      {/* door */}
      <rect x={-20} y={720} width={0} height={0} />
      {/* floor */}
      <rect y={1330} width={1080} height={590} fill="#54605c" />
      {Array.from({length: 9}).map((_, i) => (
        <line key={i} x1={i * 140 - 40} y1={1330} x2={i * 140 - 260} y2={1920} stroke="#46514d" strokeWidth={5} />
      ))}
      <ellipse cx={300} cy={1700} rx={120} ry={22} fill="#46514d" opacity={0.7} />
      <rect y={1318} width={1080} height={20} fill="#26302d" />
      {trashed && (
        <g>
          {/* scattered tools, papers, cash, broken glass */}
          <g transform="rotate(32 760 1500)">
            <rect x={700} y={1490} width={120} height={22} rx={6} fill="#e8f4ff" {...O} strokeWidth={3} />
          </g>
          <rect x={860} y={1420} width={170} height={26} rx={6} fill="#c7ccd2" {...O} strokeWidth={4} transform="rotate(-22 945 1433)" />
          {[
            [140, 1480, 12],
            [420, 1560, -18],
            [620, 1440, 30],
            [960, 1620, -8],
            [260, 1820, 20],
          ].map(([x, y, r], i) => (
            <rect key={i} x={x} y={y} width={90} height={60} fill={i % 2 ? '#f5f2ea' : '#9fe3a5'} {...O} strokeWidth={3} transform={`rotate(${r} ${x + 45} ${y + 30})`} />
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M ${520 + i * 60} ${1650 + (i % 2) * 40} l 16 -26 l 12 22 Z`} fill="#bfe8ff" {...O} strokeWidth={3} />
          ))}
          <path d="M 520 1760 q 120 -40 240 0 q -110 40 -240 0 Z" fill="#7fb7d6" opacity={0.6} />
        </g>
      )}
      {/* grime vignette */}
      <rect width={1080} height={1920} fill="#0b1210" opacity={trashed ? 0.28 : 0.15} />
    </g>
  );
};

const Garage: React.FC<{t: number}> = ({t}) => (
  <g>
    <rect width={1080} height={1920} fill="#4a4f57" />
    <rect width={1080} height={1330} fill="#c9b994" />
    {/* corrugated wall */}
    {Array.from({length: 27}).map((_, i) => (
      <rect key={i} x={i * 40} y={0} width={18} height={1330} fill="#b9a983" />
    ))}
    {/* sign */}
    <rect x={170} y={150} width={740} height={170} rx={16} fill="#e2483d" {...O} />
    <text x={540} y={262} textAnchor="middle" fontFamily="Anton" fontSize={96} letterSpacing={4} fill="#fff">TONY'S AUTO</text>
    <text x={540} y={306} textAnchor="middle" fontFamily="Anton" fontSize={30} letterSpacing={6} fill="#ffd400">BRAKES · TIRES · TEETH?</text>
    {/* pegboard with tools */}
    <rect x={60} y={400} width={560} height={420} rx={8} fill="#a57e52" {...O} />
    {Array.from({length: 9}).map((_, r) =>
      Array.from({length: 13}).map((__, c) => <circle key={`${r}${c}`} cx={90 + c * 42} cy={430 + r * 44} r={4} fill="#6e5234" />),
    )}
    <g stroke={OUTLINE} strokeWidth={4}>
      <rect x={110} y={460} width={20} height={150} rx={6} fill="#a9b0b8" />
      <circle cx={120} cy={460} r={24} fill="#a9b0b8" />
      <rect x={190} y={470} width={70} height={30} rx={8} fill="#2b2d36" />
      <rect x={215} y={500} width={22} height={110} rx={6} fill="#e2483d" />
      <rect x={310} y={460} width={18} height={170} rx={6} fill="#a9b0b8" />
      <path d="M 400 470 l 60 0 l 0 30 l -20 0 l 0 120 l -20 0 l 0 -120 l -20 0 Z" fill="#ffd400" />
      <circle cx={540} cy={530} r={50} fill="none" strokeWidth={12} />
    </g>
    {/* car on a lift */}
    <g transform={`translate(0 ${Math.sin(t * 0.8) * 2})`}>
      <rect x={720} y={760} width={20} height={570} fill="#ffd400" {...O} strokeWidth={4} />
      <rect x={1040} y={760} width={20} height={570} fill="#ffd400" {...O} strokeWidth={4} />
      <path d="M 660 720 L 720 620 L 980 620 L 1060 720 L 1100 730 L 1100 790 L 640 790 L 640 730 Z" fill="#2f7cf6" {...O} />
      <path d="M 735 630 L 790 700 L 960 700 L 975 630 Z" fill="#bfe8ff" {...O} strokeWidth={4} />
      <circle cx={730} cy={800} r={46} fill="#222" {...O} />
      <circle cx={1010} cy={800} r={46} fill="#222" {...O} />
      <circle cx={730} cy={800} r={16} fill="#a9b0b8" />
      <circle cx={1010} cy={800} r={16} fill="#a9b0b8" />
    </g>
    {/* tire stack */}
    {[0, 1, 2].map((i) => (
      <ellipse key={i} cx={980} cy={1290 - i * 60} rx={90} ry={34} fill="#222" {...O} />
    ))}
    {/* floor: concrete with oil stains */}
    <rect y={1330} width={1080} height={590} fill="#8f9399" />
    <ellipse cx={320} cy={1520} rx={170} ry={40} fill="#5d6166" opacity={0.7} />
    <ellipse cx={760} cy={1760} rx={120} ry={28} fill="#5d6166" opacity={0.6} />
    {Array.from({length: 5}).map((_, i) => (
      <line key={i} x1={i * 260} y1={1330} x2={i * 260 - 140} y2={1920} stroke="#7f838a" strokeWidth={5} />
    ))}
    <rect y={1318} width={1080} height={20} fill="#3b3f46" />
  </g>
);

const Gym: React.FC<{t: number}> = ({t}) => (
  <g>
    <rect width={1080} height={1920} fill="#3a4152" />
    <rect width={1080} height={1330} fill="#d9dde3" />
    <rect y={0} width={1080} height={120} fill="#2b303c" />
    {[180, 540, 900].map((x) => (
      <g key={x}>
        <rect x={x - 120} y={110} width={240} height={18} rx={9} fill="#f6fbff" />
        <ellipse cx={x} cy={180} rx={260} ry={90} fill="#ffffff" opacity={0.25} />
      </g>
    ))}
    {/* accent stripe */}
    <rect y={860} width={1080} height={70} fill="#ff5a3c" />
    <rect y={930} width={1080} height={16} fill="#ffd400" />
    {/* mirror wall */}
    <rect x={40} y={250} width={600} height={560} rx={8} fill="#bcd8e6" {...O} strokeWidth={8} />
    {[200, 380].map((x) => <line key={x} x1={x} y1={250} x2={x} y2={810} stroke="#9cbccc" strokeWidth={5} />)}
    <path d="M 90 320 L 190 290 M 90 370 L 240 320 M 420 330 L 520 300" stroke="#fff" strokeWidth={12} opacity={0.55} strokeLinecap="round" />
    {/* poster */}
    <g transform="rotate(3 850 470)">
      <rect x={700} y={270} width={300} height={400} fill="#1d1b24" {...O} />
      <text x={850} y={380} textAnchor="middle" fontFamily="Anton" fontSize={70} fill="#ffd400">NO PAIN</text>
      <text x={850} y={470} textAnchor="middle" fontFamily="Anton" fontSize={70} fill="#ffffff">NO</text>
      <text x={850} y={560} textAnchor="middle" fontFamily="Anton" fontSize={70} fill="#ff5a3c">GAIN</text>
      <path d="M 760 610 h 180" stroke="#ffd400" strokeWidth={10} />
    </g>
    {/* dumbbell rack */}
    <rect x={60} y={1080} width={460} height={24} rx={8} fill="#555c68" {...O} strokeWidth={4} />
    <rect x={80} y={1100} width={20} height={230} fill="#555c68" />
    <rect x={480} y={1100} width={20} height={230} fill="#555c68" />
    {[0, 1, 2, 3, 4].map((i) => (
      <g key={i}>
        <rect x={100 + i * 80} y={1050} width={60} height={14} fill="#8a8f96" />
        <rect x={92 + i * 80} y={1034 - i * 3} width={18} height={46 + i * 6} rx={5} fill="#2b2d36" {...O} strokeWidth={3} />
        <rect x={150 + i * 80} y={1034 - i * 3} width={18} height={46 + i * 6} rx={5} fill="#2b2d36" {...O} strokeWidth={3} />
      </g>
    ))}
    {/* water cooler */}
    <rect x={900} y={1000} width={110} height={330} rx={10} fill="#eef2f6" {...O} />
    <path d="M 915 1000 Q 915 900 955 890 Q 995 900 995 1000 Z" fill="#8fd3ff" opacity={0.85} {...O} strokeWidth={4} />
    <rect x={940} y={1080} width={30} height={14} rx={4} fill="#2f7cf6" />
    {/* rubber floor */}
    <rect y={1330} width={1080} height={590} fill="#3a4152" />
    {Array.from({length: 6}).map((_, i) => (
      <line key={i} x1={0} y1={1400 + i * 100} x2={1080} y2={1400 + i * 100} stroke="#323848" strokeWidth={6} />
    ))}
    {Array.from({length: 6}).map((_, i) => (
      <line key={`v${i}`} x1={i * 200 + 60} y1={1330} x2={i * 200 - 60} y2={1920} stroke="#323848" strokeWidth={6} />
    ))}
    {/* kettlebell + plate */}
    <g transform="translate(980 1560)">
      <path d="M -30 -40 Q 0 -80 30 -40" stroke="#2b2d36" strokeWidth={14} fill="none" />
      <circle r={46} fill="#2b2d36" {...O} strokeWidth={4} />
    </g>
    <ellipse cx={90} cy={1600} rx={70} ry={26} fill="#1f232d" {...O} strokeWidth={4} />
    <rect y={1318} width={1080} height={20} fill="#2b303c" />
  </g>
);

export const Background: React.FC<{name: BackgroundName; t: number; variant?: BackgroundVariant}> = ({name, t, variant}) => (
  <g>
    <Defs />
    {name === 'clinic' && <Clinic t={t} trashed={variant === 'trashed'} hiring={variant === 'hiring'} />}
    {name === 'burger' && <Burger t={t} />}
    {name === 'harbor' && <Harbor t={t} />}
    {name === 'gym' && <Gym t={t} />}
    {name === 'garage' && <Garage t={t} />}
    {name === 'bedroom' && <Bedroom t={t} crashed={variant === 'crashed'} />}
    {name === 'lot' && <Lot t={t} />}
    {name === 'bay' && <Bay t={t} show={variant === 'show'} />}
    {name === 'nightDrive' && <NightDrive t={t} />}
    {name === 'bathroom' && <Bathroom t={t} />}
    {name === 'cafe' && <Cafe t={t} />}
    {name === 'street' && <Street t={t} />}
    {name === 'airport' && (variant === 'delayed' ? <AirportDelayed t={t} /> : <Airport t={t} landed={variant === 'landed'} />)}
    {name === 'yard' && <Yard t={t} mode={variant === 'timelapse' || variant === 'evening' ? variant : 'day'} />}
    {name === 'workshop' && <Workshop t={t} />}
    {name === 'fusebox' && <FuseBox t={t} mode={variant === 'zap' || variant === 'burnt' ? variant : 'normal'} />}
  </g>
);

/** Soft top/bottom shading laid over the whole frame (keeps the flat art from looking clip-arty). */
export const SceneShade: React.FC = () => <rect width={1080} height={1920} fill="url(#bg-vignette)" />;
