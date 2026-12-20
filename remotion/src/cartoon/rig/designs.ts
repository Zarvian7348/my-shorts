// Character designs: pure data, so a new character is a new entry here (or inline in episode.json).

export type HairStyle = 'messy' | 'long' | 'bob' | 'short' | 'bun' | 'bald';
export type TopStyle = 'hoodie' | 'tee' | 'stripes' | 'blazer' | 'dress';
export type BodyType = 'slim' | 'average' | 'chubby';

export type CharacterDesign = {
  id: string;
  name: string;
  body: BodyType;
  skin: string;
  skinShade: string;
  eye: string;
  hair: {style: HairStyle; color: string; shade: string; greasy?: boolean};
  top: {style: TopStyle; color: string; shade: string; accent?: string};
  bottom: {color: string; shade: string};
  shoes: string;
  extras?: {
    stubble?: boolean;
    stain?: boolean; // food stain on the shirt
    stink?: boolean; // animated stink lines (messy / "chud" state)
    beret?: string; // beret colour
    glasses?: boolean;
    lipstick?: string;
    lashes?: boolean;
    earrings?: string;
    freckles?: boolean;
    chain?: boolean; // glow-up gold chain
  };
};

export const OUTLINE = '#1d1b24';

export const DESIGNS: Record<string, CharacterDesign> = {
  // Mike, "Day 1" state: messy, greasy, stained hoodie
  mike: {
    id: 'mike',
    name: 'Mike',
    body: 'chubby',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'messy', color: '#3a2a20', shade: '#241912', greasy: true},
    top: {style: 'hoodie', color: '#6b7a5a', shade: '#4f5c41', accent: '#3f4934'},
    bottom: {color: '#3b4252', shade: '#2b303c'},
    shoes: '#e9e4da',
    extras: {stubble: true, stain: true, stink: true},
  },
  // Mike after a glow-up (for later parts)
  mikeGlowUp: {
    id: 'mikeGlowUp',
    name: 'Mike',
    body: 'average',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'short', color: '#3a2a20', shade: '#241912'},
    top: {style: 'blazer', color: '#1f2433', shade: '#141824', accent: '#f4f1ea'},
    bottom: {color: '#1f2433', shade: '#141824'},
    shoes: '#2a1d14',
    extras: {chain: true},
  },
  chloe: {
    id: 'chloe',
    name: 'Chloé',
    body: 'slim',
    skin: '#f7d6c1',
    skinShade: '#e3b49a',
    eye: '#2f6d8f',
    hair: {style: 'long', color: '#c98b4e', shade: '#a26a36'},
    top: {style: 'stripes', color: '#f5f2ea', shade: '#dcd6c8', accent: '#1f3c78'},
    bottom: {color: '#272b3a', shade: '#1b1e29'},
    shoes: '#a31d2b',
    extras: {beret: '#c0283a', lipstick: '#c22c45', lashes: true, earrings: '#e9c45a'},
  },
  dev: {
    id: 'dev',
    name: 'Dev',
    body: 'average',
    skin: '#a8714f',
    skinShade: '#8a5a3d',
    eye: '#2a1a10',
    hair: {style: 'short', color: '#16110e', shade: '#0b0807'},
    top: {style: 'tee', color: '#e2483d', shade: '#b8362d'},
    bottom: {color: '#2f5d8a', shade: '#244a6e'},
    shoes: '#f4f4f4',
    extras: {glasses: true},
  },
};

export const BODY = {
  slim: {sw: 92, ww: 78, hw: 92, legGap: 46, headRx: 112, headRy: 124, chin: 0},
  average: {sw: 106, ww: 100, hw: 104, legGap: 52, headRx: 116, headRy: 126, chin: 0},
  chubby: {sw: 114, ww: 152, hw: 128, legGap: 62, headRx: 126, headRy: 126, chin: 1},
} as const;
