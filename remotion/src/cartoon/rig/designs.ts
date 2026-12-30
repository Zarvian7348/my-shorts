// Character designs: pure data, so a new character is a new entry here (or inline in episode.json).

export type HairStyle = 'messy' | 'long' | 'bob' | 'short' | 'bun' | 'bald' | 'slick' | 'fade' | 'frizz'; // frizz: hair after an electric shock
export type TopStyle = 'hoodie' | 'tee' | 'stripes' | 'blazer' | 'dress' | 'labcoat' | 'tank';
export type BodyType = 'slim' | 'average' | 'chubby' | 'muscular';

export type CharacterDesign = {
  id: string;
  name: string;
  body: BodyType;
  jaw?: 'round' | 'chiseled'; // chiseled = looksmaxxed jawline (square jaw, pointed cleft chin)
  teeth?: string; // teeth colour (default white); e.g. '#e3cf6a' for yellow teeth
  skin: string;
  skinShade: string;
  eye: string;
  hair: {style: HairStyle; color: string; shade: string; greasy?: boolean};
  top: {style: TopStyle; color: string; shade: string; accent?: string};
  bottom: {color: string; shade: string; style?: 'pants' | 'shorts'};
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
    mustache?: string; // mustache colour
    headMirror?: boolean; // doctor's head mirror
    bandage?: boolean; // plaster on the cheek
    sparkleJaw?: boolean; // little shine sparkle on the jawline
    sweatband?: string; // headband colour
    whistle?: boolean; // coach whistle on a cord
    cap?: string; // backwards baseball cap colour
    overalls?: string; // mechanic overalls (bib + straps) colour
    grease?: boolean; // grease smudges on the face
    teethGlow?: boolean; // blinding ultra-white teeth: glow + sparkles when the mouth opens
    eyeBags?: boolean; // permanent eye bags (lack of sleep), regardless of expression
    shinyFace?: boolean; // tire-shine gloss: glossy highlights on the face, glinting eyes
    noBlink?: boolean; // can't blink (waterproof tire shine)
    abs?: boolean; // pecs + six-pack lines on the torso (subtler under a tee)
    teethBeam?: boolean; // the teeth throw a sweeping lighthouse beam whenever they glow
    watch?: string; // wristwatch colour
    beard?: string; // full beard colour
    captainHat?: boolean;
    goldButtons?: boolean; // double-breasted buttons (pair with a blazer)
    visor?: string; // fast-food visor colour
    apron?: string; // apron colour
    nameTag?: string; // text on the chest tag
    sunglasses?: boolean;
    soot?: boolean; // smudged after an explosion
    dizzy?: boolean; // stars circling the head
    hardHat?: string; // builder's helmet colour
    toolBelt?: boolean;
    plaid?: string; // second colour of a checked shirt
    smoke?: boolean; // smoke curling off the hair
    xray?: boolean; // being electrocuted: flickers between the character and their skeleton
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
  // Mike after the underground clinic: chiseled jawline on the same chud body (Part 2)
  mikeJaw: {
    id: 'mikeJaw',
    name: 'Mike',
    body: 'chubby',
    jaw: 'chiseled',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'messy', color: '#3a2a20', shade: '#241912', greasy: true},
    top: {style: 'hoodie', color: '#6b7a5a', shade: '#4f5c41', accent: '#3f4934'},
    bottom: {color: '#3b4252', shade: '#2b303c'},
    shoes: '#e9e4da',
    extras: {stain: true, stink: true, bandage: true, sparkleJaw: true},
  },
  // Part 3 gym stages. Teeth are yellow from years of energy drinks (the Part 3 cliffhanger).
  mikeGym: {
    id: 'mikeGym',
    name: 'Mike',
    body: 'chubby',
    jaw: 'chiseled',
    teeth: '#e6cf4f',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'messy', color: '#3a2a20', shade: '#241912', greasy: true},
    top: {style: 'tank', color: '#9aa3ad', shade: '#7b848e'},
    bottom: {color: '#2b2f3a', shade: '#1e212a', style: 'shorts'},
    shoes: '#e9e4da',
    extras: {stink: true, sweatband: '#e2483d', stain: true},
  },
  // Day 21: slimmer, hair washed, stink gone, stubble shaved. Still yellow teeth.
  mikeFit: {
    id: 'mikeFit',
    name: 'Mike',
    body: 'average',
    jaw: 'chiseled',
    teeth: '#e6cf4f',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'messy', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tank', color: '#2f7cf6', shade: '#2361c4'},
    bottom: {color: '#2b2f3a', shade: '#1e212a', style: 'shorts'},
    shoes: '#f4f4f4',
    extras: {sweatband: '#ffffff', sparkleJaw: true},
  },
  // Part 4: Tony buffed the teeth blinding white. Stress has given him eye bags.
  mikeTeeth: {
    id: 'mikeTeeth',
    name: 'Mike',
    body: 'average',
    jaw: 'chiseled',
    teeth: '#ffffff',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'messy', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tee', color: '#2f7cf6', shade: '#2361c4'},
    bottom: {color: '#3b4252', shade: '#2b303c'},
    shoes: '#f4f4f4',
    extras: {teethGlow: true, eyeBags: true},
  },
  // Part 5: tire-shine eye cream. Eye bags gone, but his face is glossy and he can't blink.
  mikeEyes: {
    id: 'mikeEyes',
    name: 'Mike',
    body: 'average',
    jaw: 'chiseled',
    teeth: '#ffffff',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'messy', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tee', color: '#2f7cf6', shade: '#2361c4'},
    bottom: {color: '#3b4252', shade: '#2b303c'},
    shoes: '#f4f4f4',
    extras: {teethGlow: true, shinyFace: true, noBlink: true},
  },
  // Part 6: protein shakes + heavy lifting. Muscular V-taper, biceps, six-pack. Tire shine finally wore off.
  mikeBuff: {
    id: 'mikeBuff',
    name: 'Mike',
    body: 'muscular',
    jaw: 'chiseled',
    teeth: '#ffffff',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'messy', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tank', color: '#2f7cf6', shade: '#2361c4'},
    bottom: {color: '#2b2f3a', shade: '#1e212a', style: 'shorts'},
    shoes: '#f4f4f4',
    extras: {teethGlow: true, abs: true, sweatband: '#ffffff', sparkleJaw: true},
  },
  // Part 7 stages. Same muscles as mikeBuff, in everyday clothes.
  mikeBuffTee: {
    id: 'mikeBuffTee',
    name: 'Mike',
    body: 'muscular',
    jaw: 'chiseled',
    teeth: '#ffffff',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'messy', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tee', color: '#2f7cf6', shade: '#2361c4'},
    bottom: {color: '#3b4252', shade: '#2b303c'},
    shoes: '#f4f4f4',
    extras: {teethGlow: true, abs: true},
  },
  // First job: the burger place (fired within the day)
  mikeBurger: {
    id: 'mikeBurger',
    name: 'Mike',
    body: 'muscular',
    jaw: 'chiseled',
    teeth: '#ffffff',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'messy', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tee', color: '#e2483d', shade: '#b8362d'},
    bottom: {color: '#2b2f3a', shade: '#1e212a'},
    shoes: '#f4f4f4',
    extras: {visor: '#ffd400', apron: '#fff3d6', nameTag: 'MIKE'},
  },
  // Payday: first proper haircut, gold chain, watch, black tee. The money upgrade.
  mikeRich: {
    id: 'mikeRich',
    name: 'Mike',
    body: 'muscular',
    jaw: 'chiseled',
    teeth: '#ffffff',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'fade', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tee', color: '#2a2d38', shade: '#1b1d26'},
    bottom: {color: '#4a6a94', shade: '#3a5478'},
    shoes: '#ffffff',
    extras: {teethGlow: true, abs: true, chain: true, watch: '#e8c14a'},
  },
  // Part 8: showing off the car, then climbing out of it
  mikeCool: {
    id: 'mikeCool',
    name: 'Mike',
    body: 'muscular',
    jaw: 'chiseled',
    teeth: '#ffffff',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'fade', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tee', color: '#2a2d38', shade: '#1b1d26'},
    bottom: {color: '#4a6a94', shade: '#3a5478'},
    shoes: '#ffffff',
    extras: {teethGlow: true, abs: true, chain: true, watch: '#e8c14a', sunglasses: true},
  },
  mikeCrash: {
    id: 'mikeCrash',
    name: 'Mike',
    body: 'muscular',
    jaw: 'chiseled',
    teeth: '#ffffff',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'fade', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tee', color: '#2a2d38', shade: '#1b1d26'},
    bottom: {color: '#4a6a94', shade: '#3a5478'},
    shoes: '#ffffff',
    extras: {teethGlow: true, abs: true, chain: true, watch: '#e8c14a', soot: true, dizzy: true},
  },
  // Part 9: rebuilding the house from a YouTube tutorial
  mikeBuilder: {
    id: 'mikeBuilder',
    name: 'Mike',
    body: 'muscular',
    jaw: 'chiseled',
    teeth: '#ffffff',
    skin: '#f2c19d',
    skinShade: '#d99c78',
    eye: '#5b3b22',
    hair: {style: 'fade', color: '#3a2a20', shade: '#241912'},
    top: {style: 'tee', color: '#2a2d38', shade: '#1b1d26'},
    bottom: {color: '#4a6a94', shade: '#3a5478'},
    shoes: '#b9793c',
    extras: {teethGlow: true, abs: true, chain: true, watch: '#e8c14a', hardHat: '#ffc21a', toolBelt: true},
  },
  // Handy Hank: the man in the tutorial. Makes everything look easy.
  hank: {
    id: 'hank',
    name: 'Handy Hank',
    body: 'average',
    skin: '#f3bd98',
    skinShade: '#d99a75',
    eye: '#3f6b4a',
    hair: {style: 'slick', color: '#cf6a2e', shade: '#9a4717'},
    top: {style: 'tee', color: '#e2483d', shade: '#b8362d'},
    bottom: {color: '#4a6a94', shade: '#3a5478'},
    shoes: '#b9793c',
    extras: {beard: '#cf6a2e', plaid: '#7d1f1a', toolBelt: true},
  },
  // Barb: runs the burger place, has seen it all
  barb: {
    id: 'barb',
    name: 'Barb',
    body: 'average',
    skin: '#e9b795',
    skinShade: '#cc9270',
    eye: '#3f5a4a',
    hair: {style: 'bun', color: '#8c4a2f', shade: '#5f2f1c'},
    top: {style: 'tee', color: '#e2483d', shade: '#b8362d'},
    bottom: {color: '#2b2f3a', shade: '#1e212a'},
    shoes: '#2b2d36',
    extras: {visor: '#ffd400', apron: '#fff3d6', nameTag: 'BARB', lashes: true, lipstick: '#b0384a'},
  },
  // The harbor captain who needs a new lighthouse
  captain: {
    id: 'captain',
    name: 'Captain',
    body: 'chubby',
    skin: '#e6a988',
    skinShade: '#c78565',
    eye: '#2f6d8f',
    hair: {style: 'short', color: '#eceae4', shade: '#a19e92'},
    top: {style: 'blazer', color: '#24345c', shade: '#182544', accent: '#f4f1ea'},
    bottom: {color: '#1b2236', shade: '#121828'},
    shoes: '#1a1a1a',
    extras: {beard: '#eceae4', captainHat: true, goldButtons: true},
  },
  // Tony: Dev's cousin, a mechanic who "also does teeth"
  tony: {
    id: 'tony',
    name: 'Tony',
    body: 'chubby',
    skin: '#e0a984',
    skinShade: '#c2876a',
    eye: '#3a2a1a',
    hair: {style: 'short', color: '#2a211c', shade: '#17120f'},
    top: {style: 'tee', color: '#9aa3ad', shade: '#7b848e'},
    bottom: {color: '#2f5d8a', shade: '#244a6e'},
    shoes: '#3b2a1e',
    extras: {stubble: true, overalls: '#2f5d8a', cap: '#e2483d', grease: true},
  },
  devCoach: {
    id: 'devCoach',
    name: 'Dev',
    body: 'average',
    skin: '#a8714f',
    skinShade: '#8a5a3d',
    eye: '#2a1a10',
    hair: {style: 'short', color: '#16110e', shade: '#0b0807'},
    top: {style: 'tee', color: '#e2483d', shade: '#b8362d'},
    bottom: {color: '#2f5d8a', shade: '#244a6e', style: 'shorts'},
    shoes: '#f4f4f4',
    extras: {glasses: true, whistle: true},
  },
  // Dr. Max, the "Looksmaxx Underground" clinic doctor
  doc: {
    id: 'doc',
    name: 'Dr. Max',
    body: 'average',
    skin: '#e8b48f',
    skinShade: '#c98f6b',
    eye: '#3b2a1a',
    hair: {style: 'slick', color: '#1c1c22', shade: '#0e0e12'},
    top: {style: 'labcoat', color: '#f3f1ea', shade: '#d3cfc2', accent: '#8fb3c9'},
    bottom: {color: '#2d3a4a', shade: '#202a36'},
    shoes: '#1a1a1a',
    extras: {mustache: '#1c1c22', headMirror: true, stain: true},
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

// On the job as a lighthouse: same clothes, but a grin throws a beam
DESIGNS.mikeLight = {...DESIGNS.mikeBuffTee, id: 'mikeLight', extras: {...DESIGNS.mikeBuffTee.extras, teethBeam: true}};

// Part 9: he cut the red wire
DESIGNS.mikeZap = {...DESIGNS.mikeBuilder, id: 'mikeZap', extras: {...DESIGNS.mikeBuilder.extras, xray: true}};
DESIGNS.mikeFried = {
  ...DESIGNS.mikeBuilder,
  id: 'mikeFried',
  hair: {...DESIGNS.mikeBuilder.hair, style: 'frizz'},
  extras: {...DESIGNS.mikeBuilder.extras, soot: true, smoke: true},
};

// headLift raises the head to show a neck (the other bodies sit their head right on the shoulders)
export const BODY = {
  slim: {sw: 92, ww: 78, hw: 92, legGap: 46, headRx: 112, headRy: 124, chin: 0, headLift: 0},
  average: {sw: 106, ww: 100, hw: 104, legGap: 52, headRx: 116, headRy: 126, chin: 0, headLift: 0},
  chubby: {sw: 114, ww: 152, hw: 128, legGap: 62, headRx: 126, headRy: 126, chin: 1, headLift: 0},
  muscular: {sw: 138, ww: 92, hw: 100, legGap: 56, headRx: 116, headRy: 126, chin: 0, headLift: 38},
} as const;
