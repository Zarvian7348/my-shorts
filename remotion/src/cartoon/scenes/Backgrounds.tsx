import React from 'react';
import {OUTLINE} from '../rig/designs';

// All backgrounds are drawn in a 1080x1920 world. Floor/ground line is around y=1330,
// characters stand with their feet around y=1700-1760.
export type BackgroundName = 'bedroom' | 'bathroom' | 'cafe' | 'street' | 'airport' | 'clinic' | 'gym' | 'garage';
export type BackgroundVariant = 'normal' | 'trashed';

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

const Bedroom: React.FC<{t: number}> = ({t}) => {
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
      <g transform="rotate(4 820 420)">
        <rect x={700} y={290} width={240} height={320} fill="#ff6b5b" {...O} />
        <circle cx={820} cy={410} r={70} fill="#ffd35b" />
        <rect x={730} y={520} width={180} height={22} fill="#1d1b24" />
        <rect x={760} y={556} width={120} height={14} fill="#1d1b24" />
      </g>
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

const Airport: React.FC<{t: number}> = ({t}) => (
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
    <rect y={1330} width={1080} height={590} fill="#c7cfd8" />
    {Array.from({length: 6}).map((_, i) => (
      <rect key={i} x={0} y={1360 + i * 100} width={1080} height={6} fill="#b3bcc7" />
    ))}
    <rect y={1318} width={1080} height={20} fill="#9aa6b4" />
  </g>
);

const Clinic: React.FC<{t: number; trashed: boolean}> = ({t, trashed}) => {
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
        <line x1={540} y1={0} x2={540} y2={700} stroke="#111" strokeWidth={4} />
        <circle cx={540} cy={720} r={26} fill={trashed ? '#666' : '#fff1b8'} opacity={bulb} {...O} strokeWidth={4} />
        <ellipse cx={540} cy={900} rx={420} ry={360} fill="url(#bg-bulb)" opacity={bulb} />
      </g>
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
    {name === 'clinic' && <Clinic t={t} trashed={variant === 'trashed'} />}
    {name === 'gym' && <Gym t={t} />}
    {name === 'garage' && <Garage t={t} />}
    {name === 'bedroom' && <Bedroom t={t} />}
    {name === 'bathroom' && <Bathroom t={t} />}
    {name === 'cafe' && <Cafe t={t} />}
    {name === 'street' && <Street t={t} />}
    {name === 'airport' && <Airport t={t} />}
  </g>
);

/** Soft top/bottom shading laid over the whole frame (keeps the flat art from looking clip-arty). */
export const SceneShade: React.FC = () => <rect width={1080} height={1920} fill="url(#bg-vignette)" />;
