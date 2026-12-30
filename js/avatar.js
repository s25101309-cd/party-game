/* Draws every player: simple faces, characters (from characters.js), hats and glasses.
   A look is one string: "face number~character~hat~glasses", for example "1564~captain-kazoo~cowboy~shades". */
const Avatar = (() => {
  const K = '#1a1a1a';
  const COLORS = { pale: '#FFE6D5', peach: '#FFD0AC', tan: '#E3A877', brown: '#A9683C', dark: '#74452A', black: '#2B2B33', white: '#FFFFFF', cream: '#FFF3D6', gray: '#9AA1AB', silver: '#CBD2DA', steel: '#66707D', red: '#D7263D', maroon: '#7E1F2E', crimson: '#A3122A', orange: '#F47B20', amber: '#E9A21B', yellow: '#FFD338', gold: '#E2AF2B', blond: '#F6D77A', lime: '#A5D63F', green: '#3E9B45', forest: '#23613A', mint: '#8FE0C0', teal: '#1B998B', cyan: '#57CDEB', sky: '#8CCBF5', blue: '#2466C2', navy: '#1D2E5C', indigo: '#43389A', purple: '#7B45B0', lilac: '#C5A6EC', violet: '#5B2E91', pink: '#F78FB9', rose: '#FFC2D6', hot: '#EC3A8B', chestnut: '#6A3E25', cocoa: '#4A2C1D', auburn: '#94402A', ginger: '#D8662B', sand: '#DCC08E', olive: '#74803B', none: 'none' };
  const col = (c, d = '#FFFFFF') => !c ? d : COLORS[c] || (/^#[0-9a-f]{3,6}$/i.test(c) ? c : d);
  const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
  const L = (d, c = K, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const C = (x, y, r, f, z = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${z}/>`;
  const E = (x, y, a, b, f, z = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${z}/>`;
  const both = s => s + `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
  const NS = 'stroke="none"';

  const HEADS = {
    round: 'M17 58a33 33 0 1 0 66 0a33 33 0 1 0-66 0z', square: 'M25 26h50q8 0 8 8v48q0 8-8 8h-50q-8 0-8-8v-48q0-8 8-8z', block: 'M18 26h64v64h-64z',
    tall: 'M24 46q0-24 26-24t26 24v18q0 28-26 28t-26-28z', wide: 'M10 62q0-34 40-34t40 34-40 29-40-29z', point: 'M18 48q0-24 32-24t32 24q0 24-32 45q-32-21-32-45z',
    egg: 'M50 18q20 0 28 38t-28 36-28-36 28-38z', jaw: 'M20 44q0-20 30-20t30 20v22l-16 25h-28l-16-25z', star: 'M50 12q6 0 11 24l27 6q6 6-14 22l5 28q-7 3-29-12-22 15-29 12l5-28q-20-16-14-22l27-6q5-24 11-24z',
    ghost: 'M18 91v-35q0-32 32-32t32 32v35l-11-9-10 9-11-9-11 9-10-9z', bird: 'M50 22q34 10 36 42-6 28-36 28t-36-28q2-32 36-42z',
    triangle: 'M50 16q6 0 10 8l28 57q4 10-8 10h-60q-12 0-8-10l28-57q4-8 10-8z', flame: 'M50 8q4 16 18 27 16 13 14 29-4 28-32 28t-32-28q0-14 10-22 4 6 8 6-2-20 14-40z', box: 'M12 38h76v42h-76z', cloud: 'M20 84q-14-6-8-20-8-14 6-22 2-16 18-14 14-12 28 0 16-2 18 14 14 8 6 22 6 14-8 20-30 12-60 0z'
  };
  const LONG = 'M12 94q-3-22 0-46 4-32 38-32t38 32q3 24 0 46z', CURTAIN = 'M16 60q-4-42 34-42t34 42q-4-18-34-33-28 15-34 33z', FRINGE = 'M15 60q-5-43 35-43t35 43q-4-2-6-14h-58q-2 12-6 14z', SHORT = 'M15 56q-4-39 35-39t35 39q-7-4-9-16-12 4-26 2-16 2-26-2-2 12-9 16z';
  const SPIKE = 'M14 58q-7-43 36-43t36 43q-6-2-8-13l-7 9-5-14-8 12-8-14-8 14-8-12-5 14-7-9q-2 11-8 13z';
  const HAIR = {
    short: c => ({ f: P(SHORT, c) }), anime: c => ({ f: P(SPIKE, c) }),
    side: c => ({ f: P('M15 58q-7-41 37-42 35 1 33 42-6-4-9-15-24 2-38-14-4 14-14 18-5 2-9 11z', c) }),
    spiky: c => ({ f: P('M14 56l-8-20 13 3-5-20 15 8 4-20 14 13 12-14 5 18 15-9-3 19 14-2-8 24q-6-3-8-13l-10 7-6-9-8 11-8-11-8 9-8-7q-2 11-8 13z', c) }),
    wild: c => ({ b: P('M20 66q-20-4-20-26l12 2-10-24 20 8-3-23 23 13 16-15 5 17 23-9-6 20 20 0-12 15 12 5q-6 14-22 17z', c), f: P('M17 56q-3-34 33-34t33 34l-9-12-9 11-6-13-11 14-9-14-8 11-6-9z', c) }),
    long: c => ({ b: P(LONG, c), f: P(CURTAIN, c) }), bangs: c => ({ b: P(LONG, c), f: P(FRINGE, c) }), longspiky: c => ({ b: P(LONG, c), f: P(SPIKE, c) }), longside: c => ({ b: P(LONG, c), f: HAIR.side(c).f }),
    wavy: c => ({ b: P('M14 95q-11-8-5-18-8-8-2-18-4-10 4-18 6-26 39-26t39 26q8 8 4 18 6 10-2 18 6 10-5 18z', c), f: P(CURTAIN, c) }),
    bob: c => ({ b: P('M12 84q-4-22 0-38 4-29 38-29t38 29q4 16 0 38-8 4-16 0h-44q-8 4-16 0z', c), f: P(SHORT, c) }), bobbangs: c => ({ b: HAIR.bob(c).b, f: P(FRINGE, c) }),
    bun: c => ({ b: C(50, 12, 12, c), f: P(CURTAIN, c) }), buns: c => ({ b: both(C(20, 22, 13, c)), f: P(SHORT, c) }),
    twin: c => ({ b: both(P('M20 32q-24 2-18 58 9-5 15-4 4-24 12-40z', c)), f: P(SPIKE, c) }), pony: c => ({ b: P('M62 12q40-6 36 68-8-6-16-3 2-38-24-48z', c), f: P(CURTAIN, c) }), highpony: c => ({ b: P('M44 18q0-20 24-18 34 6 30 72-10-4-14 0 2-40-26-46z', c), f: P('M17 54q-4-36 33-36t33 36q-6-17-33-20-27 3-33 20z', c) }),
    curly: c => ({ f: P('M14 58q-11-6-5-17-6-11 6-17 0-13 15-12 6-11 19-4 13-8 21 3 14-2 14 13 11 6 5 17 8 10-4 18-6-6-9-15-6 5-12-2-6 6-14 0-8 6-14 0-6 6-12 2-4 9-10 14z', c) }),
    longcurly: c => ({ b: P('M12 92q-12-6-7-16-8-8-2-18-5-12 6-20-1-14 13-18 8-14 28-14t28 14q14 4 13 18 11 8 6 20 6 10-2 18 5 10-7 16-38 10-76 0z', c), f: P(CURTAIN, c) }),
    afro: c => ({ b: C(50, 42, 41, c), f: P('M18 54q2-26 32-26t32 26q-8-12-32-12t-32 12z', c, NS) }), mohawk: c => ({ f: P('M37 34q-8-33 13-34 21 1 13 34-13-7-26 0z', c) }),
    slick: c => ({ f: P('M17 54q-4-36 33-36t33 36q-6-17-33-20-27 3-33 20z', c) }), widow: c => ({ f: P('M17 56q-4-38 33-38t33 38q-4-16-16-21-8 0-17 10-9-10-17-10-12 5-16 21z', c) }),
    buzz: c => ({ f: P('M18 50q2-26 32-26t32 26q-6-9-12-11h-40q-6 2-12 11z', c) }), pomp: c => ({ f: P('M16 60q-5-20 4-30 4-24 36-24 31 2 27 26-2 8-6 10l7 18q-7-2-9-16-26 4-40-11-11 6-12 27z', c) }),
    bowl: c => ({ f: P('M13 64q-4-49 37-49t37 49h-8q0-12-2-18h-54q-2 6-2 18z', c) }), sides: c => ({ f: both(P('M17 68q-9-15 1-29 5 4 5 14t-6 15z', c)) }),
    tuft: c => ({ f: P('M40 29q-8-17 5-26 0 10 6 13 0-9 11-11-6 11 0 24-10-5-22 0z', c) }), flame: c => ({ b: P('M14 54q-10-22 6-38 0 10 6 12 0-18 17-30 0 14 7 18 4-10 2-18 19 8 19 28 6-4 6-10 14 16 9 38z', c), f: P('M17 54q-2-30 33-30t33 30l-9-10-9 6-7-10-8 10-9-10-8 9-8-6z', c) }),
    braids: c => ({ b: both([54, 66, 78, 90].map(y => E(12, y, 8, 8, c)).join('')), f: P(CURTAIN, c) }), braid: c => ({ b: P(CURTAIN, c), f: P('M15 58q-7-41 37-42 35 1 33 42-6-4-9-15-24 2-38-14-4 14-14 18-5 2-9 11z', c) + [58, 70, 82, 93].map(y => E(86, y, 8, 8, c)).join('') }),
    middle: c => ({ f: P('M15 58q-3-41 35-41t35 41q-6-4-8-12-20-2-27-20-7 18-27 20-2 8-8 12z', c) }), over: c => ({ f: P('M15 64q-7-48 35-48t35 44q-6-4-9-15-10-2-19-11-3 26-25 31-11 2-17-1z', c) }),
    dreads: c => ({ b: both([[4, 74], [12, 86], [20, 80]].map(([x, y]) => `<rect x="${x}" y="30" width="9" height="${y - 26}" rx="4.500" fill="${c}"/>`).join('')), f: P(SHORT, c) }), topdreads: c => ({ f: [18, 28, 38, 48, 58, 68].map((x, i) => `<rect x="${x}" y="${[20, 10, 5, 4, 9, 18][i]}" width="11" height="30" rx="5" fill="${c}"/>`).join('') }),
    flat: c => ({ f: P('M18 24h64v22h-9v-8h-46v8h-9z', c) }), quills: c => ({ b: P('M34 22l-28 2 12 14-18 6 14 12-14 14 20 0-6 16 26-6h20l26 6-6-16 20 0-14-14 14-12-18-6 12-14-28-2z', c) }),
    streak: (c, d) => ({ f: P(SPIKE, c) + P('M50 16q10 2 12 8l-6 16-6-12z', d || c) }), halves: (c, d) => ({ f: P(SPIKE, c) + P('M50 15q43 0 36 43-6-2-8-13l-7 9-5-14-8 12-8-14z', d || c) })
  };
  const EARS = {
    cat: (c, d) => ({ b: both(P('M18 48l-4-39 27 20z', c) + P('M23 38l-3-19 14 11z', d, NS)) }), bunny: (c, d) => ({ b: both(P('M36 32q-22-26-14-36 14-4 24 30z', c) + P('M36 26q-14-18-10-24 6 0 13 20z', d, NS)) }),
    mouse: (c, d) => ({ b: both(C(17, 30, 17, c) + C(17, 30, 10, d, NS)) }), bear: (c, d) => ({ b: both(C(22, 30, 11, c) + C(22, 30, 5, d, NS)) }), elf: c => ({ b: both(P('M20 50l-21-10 18 30z', c)) }),
    dog: c => ({ f: both(P('M27 30q-26 0-23 40 11 9 17-8z', c)) }), fox: (c, d) => ({ b: both(P('M17 52l-11-45 37 21z', c) + P('M20 40l-6-22 17 11z', d, NS)) }), pig: c => ({ b: both(P('M20 42l-6-20 22 6z', c)) }),
    tube: c => ({ b: both(P('M26 42l-20-8 4-12 24 12z', c) + E(8, 28, 4, 7, c, 'transform="rotate(20 8 28)"')) }), horns: c => ({ b: both(P('M27 34q-16-6-14-32 9 15 26 22z', c)) }), bull: c => ({ b: both(P('M22 46q-27-2-23-36 9 18 29 18z', c)) }),
    ram: c => ({ f: both(P('M27 34q-28-10-26 14 3 20 17 13 5-6-2-10-6 0-5-7 4-6 14 0z', c)) }), antenna: c => ({ b: both(L('M38 28q-4-14-12-20') + C(25, 7, 5, c)) }), fins: c => ({ b: both(P('M20 56l-21-16 6 20-4 16z', c)) }), human: c => ({ b: both(C(16, 60, 7, c)) }), little: c => ({ b: both(P('M32 32l-6-20 16 12z', c)) })
  };
  const at = (fn) => fn(38, 57) + fn(62, 57);
  const EYES = {
    dot: () => at((x, y) => E(x, y, 4, 5.5, K, NS)), big: c => at((x, y) => E(x, y, 8, 9, '#fff', 'stroke-width="2.500"') + C(x, y + 1, 4.500, c, NS) + C(x, y + 1, 2.200, K, NS)),
    anime: c => at((x, y) => E(x, y, 6.500, 8.500, K, NS) + E(x, y + 1.500, 5, 6, c, NS) + C(x + 2, y - 3, 2.300, '#fff', NS)), lash: c => EYES.anime(c) + L('M30 51l-5-4M29 56l-5-1M70 51l5-4M71 56l5-1', K, 2.500),
    angry: c => at((x, y) => E(x, y + 1, 4.500, 5, c === '#FFFFFF' ? K : c, NS)) + L('M29 46l14 6M71 46l-14 6', K, 4.500), glow: c => both(P('M28 52l18 7q-4 7-11 5-6-3-7-12z', c, 'stroke-width="2"')), mask: () => both(P('M26 47q14 0 20 15-18 6-20-15z', '#fff')), slit: c => at((x, y) => E(x, y, 7, 7, c, 'stroke-width="2.500"') + E(x, y, 1.800, 5.500, K, NS)),
    closed: () => L('M31 57q7 6 14 0M55 57q7 6 14 0'), happy: () => L('M31 59q7-9 14 0M55 59q7-9 14 0'), sleepy: c => at((x, y) => E(x, y, 7, 7, '#fff', 'stroke-width="2.500"') + C(x, y + 2, 3, K, NS) + P(`M${x - 8} ${y}a8 8 0 0 1 16 0z`, c, 'stroke-width="2.500"')),
    tired: () => at((x, y) => E(x, y, 8, 8, '#fff', 'stroke-width="2"') + C(x, y, 3, K, NS)) + L('M31 69q7 4 13 0M56 69q7 4 13 0', '#8c7f8f', 2.500), one: c => C(50, 52, 15, '#fff') + C(50, 53, 7, c, NS) + C(50, 53, 3.500, K, NS), goggle: c => C(38, 53, 13, '#fff') + C(62, 53, 13, '#fff') + C(41, 54, 5.500, c, NS) + C(59, 54, 5.500, c, NS) + C(41, 54, 2.500, K, NS) + C(59, 54, 2.500, K, NS),
    square: () => at((x, y) => `<rect x="${x - 7}" y="${y - 4}" width="14" height="8" fill="#fff" stroke="none"/><rect x="${x - 2}" y="${y - 4}" width="6" height="8" fill="${K}" stroke="none"/>`), none: () => '',
    huge: c => at((x, y) => E(x + (x < 50 ? -4 : 4), y, 12, 14, '#fff') + C(x + (x < 50 ? -3 : 3), y + 1, 8, c, NS) + C(x + (x < 50 ? -3 : 3), y + 1, 4, K, NS) + C(x, y - 4, 2.500, '#fff', NS)), four: () => at((x, y) => E(x, y - 6, 5, 4, '#FFD338', 'stroke-width="2.500"') + E(x, y + 7, 5, 4, '#FFD338', 'stroke-width="2.500"')), hollow: () => at((x, y) => E(x, y, 8, 9, K, NS))
  };
  const MOUTHS = {
    smile: () => L('M38 74q12 10 24 0'), flat: () => L('M40 77h20'), frown: () => L('M38 79q12-9 24 0'), smirk: () => L('M40 77q12 3 20-5'), small: () => L('M45 76q5 4 10 0', K, 3.500), open: () => P('M36 71h28q-2 15-14 15t-14-15z', '#8E1B2B', 'stroke-width="3"') + P('M41 81q9-6 18 0-9 9-18 0z', '#FF7C8A', NS), grin: () => P('M33 70q17 5 34 0-2 15-17 15t-17-15z', '#fff'),
    teeth: () => P('M34 70h32v12h-32z', '#fff') + L('M34 76h32M42 70v12M50 70v12M58 70v12', K, 2), fang: () => L('M38 74q12 9 24 0') + P('M42 77l2 7 4-5z', '#fff', 'stroke-width="2"'), fangs: () => P('M32 70q18 6 36 0-4 17-18 17t-18-17z', '#5B0F1B') + P('M37 72l3 8 4-7zM63 72l-3 8-4-7z', '#fff', NS), lips: c => P('M39 76q6-6 11-3 5-3 11 3-5 7-11 7t-11-7z', c, 'stroke-width="2"'), o: () => E(50, 77, 5, 6, '#5B0F1B'), tongue: () => L('M37 73q13 10 26 0') + P('M46 78h11v7q-5 6-11 0z', '#FF7C8A', 'stroke-width="2.500"'), jagged: () => P('M28 72l6 5 5-5 5 5 6-5 6 5 5-5 5 5 6-5q-6 16-22 16t-22-16z', '#fff', 'stroke-width="2.500"'), buck: () => L('M34 73q16 10 32 0') + P('M43 78h14v8h-14z', '#fff', 'stroke-width="2.500"') + L('M50 78v8', K, 2), none: () => ''
  };

  const band = (d, c, x) => P(d, c, x);
  const HATS = {
    cowboy: ['Cowboy', 'chestnut', c => P('M26 42q0-37 12-38 6 0 12 6 6-6 12-6 12 1 12 38-24 6-48 0z', c) + band('M26 32q24 6 48 0v9q-24 6-48 0z', K, NS) + P('M0 32q16 9 50 9t50-9q-4 18-50 18t-50-18z', c)],
    crown: ['Crown', 'gold', c => P('M22 40l-5-32 18 13 15-20 15 20 18-13-5 32q-28 7-56 0z', c) + C(50, 33, 4, '#D7263D', NS) + C(34, 32, 3, '#2466C2', NS) + C(66, 32, 3, '#2466C2', NS)],
    party: ['Party hat', 'hot', c => P('M50-4l22 42q-22 7-44 0z', c) + C(47, 18, 3, '#FFD338', NS) + C(56, 30, 3, '#57CDEB', NS) + C(40, 32, 3, '#fff', NS) + C(50, -3, 6, '#FFD338')],
    tophat: ['Top hat', 'black', c => P('M27 40v-40h46v40z', c) + P('M27 27h46v9h-46z', '#D7263D', NS) + P('M10 37q40 8 80 0v8q-40 8-80 0z', c)],
    cap: ['Cap', 'blue', c => P('M17 44q-1-32 33-32t33 32q-33-8-66 0z', c) + P('M48 36q38-4 50 10-22 6-50 0z', c) + C(50, 12, 3, c)],
    beanie: ['Beanie', 'teal', c => P('M18 40q0-30 32-30t32 30z', c) + P('M15 33q35-7 70 0v13q-35-7-70 0z', c, 'filter="brightness(.8)"') + C(50, 8, 7, '#fff')],
    wizard: ['Wizard hat', 'indigo', c => P('M24 40q14-20 18-38 20-8 30 8-12-4-14 2 10 12 18 28-26 8-52 0z', c) + P('M4 38q46 10 92 0-4 13-46 13t-46-13z', c) + P('M44 20l2 5 5 0-4 4 2 5-5-3-5 3 2-5-4-4 5 0z', '#FFD338', NS)],
    chef: ['Chef hat', 'white', c => P('M28 42v-14q-16-4-10-18 8-10 18-4 6-10 14-8t14 8q10-6 18 4 6 14-10 18v14q-22 5-44 0z', c) + L('M30 34q20 5 40 0', '#9AA1AB', 2.500)],
    santa: ['Santa hat', 'red', c => P('M20 38q8-34 38-34 26 4 34 34-10-2-16-12l0 12z', c) + P('M15 34q35-8 70 0v12q-35-8-70 0z', '#fff') + C(91, 40, 7, '#fff')],
    pirate: ['Pirate hat', 'black', c => P('M4 42q4-34 46-38 42 4 46 38-20-11-46-11t-46 11z', c) + C(50, 18, 6, '#fff', NS) + C(48, 17, 1.500, K, NS) + C(52, 17, 1.500, K, NS) + P('M47 23h6v4h-6z', '#fff', NS)],
    sombrero: ['Sombrero', 'amber', c => P('M32 40q0-38 18-38t18 38z', c) + P('M-8 28q14 14 58 14t58-14q2 22-58 22t-58-22z', c) + L('M-2 38q52 14 104 0', '#D7263D', 3) + L('M34 28q16 5 32 0', '#23613A', 4)],
    headphones: ['Headphones', 'black', c => L('M15 58q-4-42 35-42t35 42', K, 9) + L('M15 58q-4-42 35-42t35 42', c, 4) + both(`<rect x="7" y="48" width="14" height="25" rx="7" fill="${c === '#2B2B33' ? '#D7263D' : c}"/>`)],
    halo: ['Halo', 'yellow', c => E(50, 9, 25, 6, 'none', `stroke="${K}" stroke-width="9"`) + E(50, 9, 25, 6, 'none', `stroke="${c}" stroke-width="4.500"`)],
    propeller: ['Propeller', 'yellow', c => P('M18 42q0-29 32-29t32 29q-32-8-64 0z', c) + P('M39 38q0-20 11-25 11 5 11 25-11-2-22 0z', '#D7263D') + L('M50 13v-8') + E(38, 4, 12, 4, '#57CDEB') + E(62, 4, 12, 4, '#3E9B45')],
    flowers: ['Flower crown', 'pink', c => L('M16 44q34-26 68 0', '#3E9B45', 6) + [[20, 38], [35, 28], [50, 24], [65, 28], [80, 38]].map(([x, y], i) => [0, 72, 144, 216, 288].map(a => C((x + 5.5 * Math.cos(a / 57.3)).toFixed(1), (y + 5.5 * Math.sin(a / 57.3)).toFixed(1), 4, i % 2 ? '#fff' : c, 'stroke-width="1.500"')).join('') + C(x, y, 3.500, '#FFD338', NS)).join('')],
    grad: ['Graduation cap', 'black', c => P('M26 22v18q24 9 48 0v-18z', c) + P('M50 2l48 18-48 18-48-18z', c) + L('M50 20l34 8v14', '#FFD338', 3) + C(84, 44, 4, '#FFD338')],
    bunny: ['Bunny ears', 'white', c => EARS.bunny(c, '#F78FB9').b + L('M18 40q32-22 64 0', K, 7) + L('M18 40q32-22 64 0', c, 3)],
    cat: ['Cat ears', 'black', c => EARS.cat(c, '#F78FB9').b + L('M18 42q32-24 64 0', K, 6)],
    viking: ['Viking', 'steel', c => EARS.bull('#FFF3D6').b + P('M17 44q0-32 33-32t33 32q-33-8-66 0z', c) + P('M45 12h10v28h-10z', '#E2AF2B')],
    hardhat: ['Hard hat', 'yellow', c => P('M18 42q0-30 32-30t32 30z', c) + P('M43 12q7-4 14 0v28h-14z', c) + P('M10 38h80q4 8-4 8h-72q-8 0-4-8z', c)],
    straw: ['Straw hat', 'blond', c => P('M24 38q0-26 26-26t26 26z', c) + P('M24 29q26 6 52 0v9h-52z', '#1B998B', NS) + E(50, 40, 47, 7, c)],
    laurel: ['Laurel', 'gold', c => both([[16, 46, -70], [17, 36, -50], [23, 27, -35], [32, 21, -15], [42, 18, 0]].map(([x, y, r]) => E(x, y, 7, 3.500, c, `transform="rotate(${r} ${x} ${y})" stroke-width="2"`)).join(''))],
    bow: ['Big bow', 'red', c => P('M50 20l-26-16q-6 16 0 32zM50 20l26-16q6 16 0 32z', c) + C(50, 20, 7, c)],
    frog: ['Frog hat', 'green', c => both(C(30, 14, 11, c) + C(30, 13, 6, '#fff') + C(31, 14, 3, K, NS)) + P('M16 46q-2-32 34-32t34 32q-34-12-68 0z', c)],
    sprout: ['Sprout', 'lime', c => L('M50 26q-2-10 0-16', '#3E9B45', 5) + P('M50 10q-22 4-24-10 18-6 24 10zM50 10q22 4 24-10-18-6-24 10z', c)],
    tiara: ['Tiara', 'silver', c => P('M22 40l2-14 13 5 13-20 13 20 13-5 2 14q-28-12-56 0z', c) + C(50, 25, 4, '#F78FB9', 'stroke-width="2"')],
    witch: ['Witch hat', 'violet', c => P('M26 40q10-18 24-44 14 26 24 44z', c) + P('M27 31q23 6 46 0v8h-46z', '#F47B20', NS) + P('M2 38q48 10 96 0-4 12-48 12t-48-12z', c)]
  };
  const lens = (d, f, x = '') => P(d, f, `stroke-width="4" ${x}`), bridge = L('M47 56h6M25 55l-9-3M75 55l9-3', K, 4);
  const GLASSES = {
    round: ['Round', c => at((x, y) => C(x, y, 11, '#FFFFFF55', `stroke="${c || K}" stroke-width="4"`)) + (c ? L('M48 56h4', c, 4) : bridge)], square: ['Square', c => bridge + at((x, y) => `<rect x="${x - 12}" y="${y - 9}" width="21" height="18" rx="3" transform="translate(${x < 50 ? 0 : 3} 0)" fill="#FFFFFF55" stroke="${c || K}" stroke-width="4.500"/>`)],
    shades: ['Shades', () => bridge + both(lens('M25 49h23q0 18-12 18t-11-18z', K) + L('M31 54l5 5', '#ffffff99', 2.500))], aviator: ['Aviators', c => bridge + both(lens('M25 49h23q0 19-11 20t-12-20z', c || '#E9A21B', 'stroke="#C99A1E"'))],
    heart: ['Hearts', () => bridge + both(lens('M37 71q-15-9-14-18 4-8 14-1 10-7 13 1 0 9-13 18z', '#EC3A8B'))], star: ['Stars', () => at((x, y) => lens(`M${x} ${y - 14}l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z`, '#FFD338', 'stroke-linejoin="round"'))],
    cateye: ['Cat eye', () => bridge + both(lens('M20 45q18 1 28 6-1 16-12 16-12 0-12-14z', '#D7263D') + P('M29 53q9 0 14 3-2 7-8 7-6-1-6-10z', '#FFFFFFCC', NS))], threed: ['3D', () => P('M20 46h60v20h-24l-6-8-6 8h-24z', '#fff') + P('M25 50h19v12h-19z', '#D7263D', NS) + P('M56 50h19v12h-19z', '#57CDEB', NS)],
    monocle: ['Monocle', () => C(62, 57, 12, '#FFFFFF55', 'stroke="#C99A1E" stroke-width="4.500"') + L('M73 62q8 14 2 30', '#C99A1E', 2.500)], pixel: ['Pixel shades', () => P('M14 48h72v5h-4v6h-4v6h-18v-6h-4v-6h-12v6h-4v6h-18v-6h-4v-6h-4z', K, NS) + P('M28 53h4v4h-4zM32 57h4v4h-4zM60 53h4v4h-4zM64 57h4v4h-4z', '#fff', NS)],
    ski: ['Ski goggles', () => L('M14 56h72', '#2466C2', 11) + P('M22 45h56q6 0 6 8v6q0 11-10 11h-16l-8-6-8 6h-16q-10 0-10-11v-6q0-8 6-8z', '#F47B20') + L('M28 53l8-3M56 53l10-3', '#fff', 3)], patch: ['Eye patch', () => L('M18 40l66 24', K, 3.500) + P('M50 48q12-3 24 4 0 18-12 18t-12-22z', K)],
    disguise: ['Disguise', () => at((x, y) => C(x, y, 11, '#FFFFFF55', 'stroke-width="4.500"')) + bridge + P('M50 56q9 6 7 13-7 5-14 0-2-7 7-13z', '#FFB08A') + P('M50 72q-8-5-21 5 12 7 21 1 9 6 21-1-13-10-21-5z', '#4A2C1D')], visor: ['Future visor', c => P('M17 49q33-8 66 0l-4 14q-29 5-58 0z', c || '#57CDEB') + L('M26 54q14-4 24-3', '#fff', 3)]
  };

  /* Every word you can use in characters.js. b = behind, m = painted on the head, f = in front, t = headgear (a chosen hat replaces it), g = eyewear (chosen glasses replace it). */
  const PARTS = {
    hair: a => (HAIR[a[0]] || HAIR.short)(col(a[1], '#4A2C1D'), a[2] && col(a[2])), ears: a => (EARS[a[0]] || EARS.cat)(col(a[1]), col(a[2], '#F78FB9')),
    hat: a => { const h = HATS[a[0]]; return h ? { t: h[2](col(a[1] || h[1])) } : {}; }, glass: a => { const g = GLASSES[a[0]]; return g ? { g: g[1](a[1] && col(a[1])) } : {}; },
    mask: a => ({ m: P('M8 47q42-6 84 0v20q-24 5-42-3-18 8-42 3z', col(a[0])) }), half: a => ({ m: P('M8 67q42-6 84 0v40h-84z', col(a[0])) }), cowl: a => ({ m: P('M8 6h84v60l-20 1-22-6-22 6-20-1z', col(a[0])) }), split: a => ({ m: P('M50 0h54v104h-54z', col(a[0])) }),
    top: a => ({ m: P('M8 6h84v36q-42-8-84 0z', col(a[0])) }), bottom: a => ({ m: P('M8 78q42-8 84 0v26h-84z', col(a[0])) }), plate: a => ({ m: P('M50 30q24 2 24 26t-14 32h-20q-14-8-14-32t24-26z', col(a[0])) }), hood: a => ({ f: P('M50 12q42 2 42 50v32h-84v-32q0-48 42-50zM50 34q-26 2-26 28t26 27 26-27-26-28z', col(a[0]), 'fill-rule="evenodd"') }),
    face: a => ({ m: P('M50 48q8-12 20-6 12 8 8 26-6 20-28 21-22-1-28-21-4-18 8-26 12-6 20 6z', col(a[0])) }), muzzle: a => ({ m: E(50, 76, 21, 15, col(a[0]), 'stroke-width="2.500"') }), patches: a => ({ m: at((x, y) => E(x + (x < 50 ? -1 : 1), y, 12, 13, col(a[0]), NS)) }), patch1: a => ({ m: E(63, 56, 14, 16, col(a[0]), NS) }),
    stripes: a => ({ m: L('M50 24v14M40 25l2 10M60 25l-2 10M17 58l12 2M18 70l11-2M83 58l-12 2M82 70l-11-2', col(a[0], K), 4) }), spots: a => ({ m: [[28, 38], [72, 40], [64, 32], [26, 78], [74, 80]].map(([x, y]) => C(x, y, 4.500, col(a[0]), NS)).join('') }), cracks: a => ({ m: L('M20 46l14-4 6-14M80 46l-14-4-8-16M18 72l14 2 6 14M82 72l-14 2-6 14M34 42l-4 12M66 42l4 12', col(a[0], '#8A3E12'), 3) }),
    stubble: a => ({ m: P('M8 66q20 6 30 2 12-5 24 0 10 4 30-2v40h-84z', col(a[0], '#4A2C1D'), 'stroke="none" opacity=".35"') }), beard: a => ({ m: P('M8 56l16 6q8 8 14 6 12-5 24 0 6 2 14-6l16-6v50h-84z', col(a[0])) }), beardlong: a => ({ f: P('M17 58q8 10 20 10 13-5 26 0 12 0 20-10 4 34-33 46-37-12-33-46z', col(a[0])) }), goatee: a => ({ f: P('M41 84q9-4 18 0l-9 13z', col(a[0]), 'stroke-width="2.500"') }), tache: a => ({ f: P('M50 68q-8-6-22 5 13 7 22 1 9 6 22-1-14-11-22-5z', col(a[0]), 'stroke-width="2.500"') }), handlebar: a => ({ f: P('M50 68q-10-5-17 1l-4 20 6 0 3-13h24l3 13 6 0-4-20q-7-6-17-1z', col(a[0]), 'stroke-width="2.500"') }),
    brows: a => ({ f: L('M29 45q8-5 15-1M71 45q-8-5-15-1', col(a[0], K), 5) }), mono: a => ({ f: L('M30 46q20-5 40 0', col(a[0], K), 5) }), nose: a => ({ f: E(50, 66, 5.500, 4.500, col(a[0]), 'stroke-width="2.500"') }), bignose: a => ({ f: E(50, 65, 10, 8, col(a[0])) }), longnose: a => ({ f: P('M46 58q-6 14 0 18 8 2 9-4-1-8-3-14z', col(a[0])) }),
    snout: a => ({ f: E(50, 72, 17, 12, col(a[0])) + E(50, 65, 6, 4.500, col(a[1], K), NS) }), pignose: a => ({ f: E(50, 68, 12, 9, col(a[0])) + E(45, 68, 2.500, 4, K, NS) + E(55, 68, 2.500, 4, K, NS) }), beak: a => ({ f: P('M33 66q17-13 34 0l-17 19z', col(a[0])) + L('M36 69q14 5 28 0', K, 2.500) }), pea: a => ({ f: E(50, 76, 17, 13, col(a[0])) + E(50, 76, 10, 7, K, NS) }),
    whiskers: () => ({ f: L('M30 70l-20-4M30 75l-20 4M70 70l20-4M70 75l20 4', K, 2.500) }), marks: a => ({ f: L('M22 66l10 2M22 72l10 0M24 79l9-3M78 66l-10 2M78 72l-10 0M76 79l-9-3', col(a[0], K), 2.500) }), cheeks: a => ({ f: both(C(26, 71, 5.500, col(a[0], '#F78FB9'), NS)) }), freckles: () => ({ f: both(C(27, 69, 1.500, '#B5651D', NS) + C(32, 72, 1.500, '#B5651D', NS) + C(32, 67, 1.500, '#B5651D', NS)) }), war: a => ({ m: L('M20 68l14-2M20 75l14-2M80 68l-14-2M80 75l-14-2', col(a[0]), 4) }), tears: a => ({ f: both(L('M37 65v16', col(a[0]), 3.500)) }),
    scar: a => ({ f: L('M32 42l10 30', col(a[0], '#B23A48'), 3.500) }), scars: a => ({ f: L('M28 72l12 6M31 79l6-9M50 62l6 0', col(a[0], '#B23A48'), 3) }), burn: a => ({ m: P('M8 42q22-4 30 8 6 14-6 20-14 4-24 0z', col(a[0], '#C0503F'), NS) }), mark: a => ({ f: P('M50 34l4 6-4 6-4-6z', col(a[0]), 'stroke-width="2"') }), gem: a => ({ f: C(50, 40, 4, col(a[0]), 'stroke-width="2"') }), sigil: a => ({ f: L('M42 34q8 6 16 0M50 32v12M28 66l6 4M72 66l-6 4', col(a[0], K), 3) }), painted: a => ({ m: at((x, y) => E(x, y, 11, 12, col(a[0]), NS)) }),
    band: a => ({ f: P('M14 41q36-9 72 0v11q-36-9-72 0z', col(a[0])) + (a[1] ? `<rect x="35" y="35" width="30" height="12" rx="3" fill="${col(a[1])}" stroke-width="2.500"/>` : '') }), bandana: a => ({ t: P('M14 47q-2-31 36-31t36 31q-36-13-72 0z', col(a[0])) }), circlet: a => ({ t: L('M17 45q33-9 66 0', K, 7) + L('M17 45q33-9 66 0', col(a[0]), 3.500) + P('M50 32l5 8-5 8-5-8z', col(a[1], '#2466C2'), 'stroke-width="2"') }), wings: a => ({ t: both(P('M22 42q-26-8-22-36 6 12 26 20z', col(a[0]))) }), helm: a => ({ t: P('M14 60q-6-46 36-46t36 46l-10 0q0-10-4-14h-44q-4 4-4 14z', col(a[0])) }), crest: a => ({ t: P('M44 18q-10-20 14-20 38 4 38 50-8-16-20-18z', col(a[0])) }),
    earrings: a => ({ f: both(C(16, 74, 4, col(a[0]), 'stroke-width="2"')) }), tassels: a => ({ f: both(`<rect x="10" y="68" width="10" height="18" rx="2" fill="${col(a[0])}" stroke-width="2.500"/>` + C(15, 74, 3, col(a[1], '#D7263D'), NS)) }), bow: a => ({ t: P('M76 24l-15-9v18zM76 24l15-9v18z', col(a[0])) + C(76, 24, 5, col(a[0])) }), flower: a => ({ t: [0, 72, 144, 216, 288].map(q => C((22 + 7 * Math.cos(q / 57.3)).toFixed(1), (32 + 7 * Math.sin(q / 57.3)).toFixed(1), 5.500, col(a[0]), 'stroke-width="2"')).join('') + C(22, 32, 4, '#FFD338', NS) }), clip: a => ({ f: `<rect x="66" y="32" width="14" height="6" rx="3" fill="${col(a[0])}" stroke-width="2.500" transform="rotate(30 73 35)"/>` }),
    tusks: () => ({ f: both(P('M37 82l-2-12 8 9z', '#fff', 'stroke-width="2.500"')) }), petals: a => ({ b: Array.from({ length: 12 }, (_, i) => E(50, 20, 10, 16, col(a[0]), `transform="rotate(${i * 30} 50 58)"`)).join('') }), leaves: a => ({ b: P('M50 30q-30 4-34-20 26-8 34 20zM50 30q30 4 34-20-26-8-34 20z', col(a[0])) }), tail: a => ({ b: P('M80 40q20-6 18-34-26 4-28 26z', col(a[0])) }), visor: a => ({ f: P('M20 47q30-7 60 0v14q-30-7-60 0z', col(a[0])) }), slot: a => ({ f: P('M22 46h56v13h-21v28h-14v-28h-21z', col(a[0], K)) }), grill: a => ({ f: P('M50 66l16 20h-32z', col(a[0], '#66707D')) + L('M45 77v8M50 72v13M55 77v8', K, 2) }), skull: a => ({ m: at((x, y) => E(x, y, 11, 11, K, NS)) + P('M50 64l4 8h-8z', K, NS) + L('M32 82h36M38 77v10M46 77v10M54 77v10M62 77v10', K, 2.500) }), tie: a => ({ f: P('M44 90h12l3 12h-18z', col(a[0])) }),
    buzz: a => ({ m: P('M8 6h84v46l-12-10h-60l-12 10z', col(a[0]), 'stroke="none" opacity=".75"') }), streak: a => ({ f: P('M48 18q12 4 14 10l-6 14-8-12z', col(a[0]), 'stroke-width="2.500"') }), dreads: a => ({ ...HAIR.dreads(col(a[0])) }), topdreads: a => HAIR.topdreads(col(a[0])), tuft: a => HAIR.tuft(col(a[0])), fins: a => EARS.fins(col(a[0])),
    spikes: () => ({ b: both(P('M30 32l-8-18 18 10zM18 50l-16-10 18-6zM18 70l-16 0 14-12z', '#E9A21B')) }), tentacles: a => ({ f: [26, 37, 48, 59, 70].map((x, i) => P(`M${x - 1} 72q-3 14 0 ${20 + (i % 2) * 6}q6 6 8-2 0-10-2-24z`, col(a[0]))).join('') }),
    mane: a => ({ b: P('M50 8l12 10 15-5 4 15 15 3-3 15 11 11-11 11 4 15-16 2-6 14-15-5-10 9-10-9-15 5-6-14-16-2 4-15-11-11 11-11-3-15 15-3 4-15 15 5z', col(a[0])) }), wrinkles: () => ({ f: L('M34 40q16-5 32 0M36 46q14-4 28 0M26 66l6 3M74 66l-6 3', '#6A3E25', 2) }), sideburns: a => ({ f: both(P('M17 48h8l2 22-7 3q-4-10-3-25z', col(a[0]), 'stroke-width="2"')) })
  };
  const DEFS = Object.entries(HEADS).map(([k, d]) => `<clipPath id="hd-${k}"><path d="${d}"/></clipPath>`).join('') + '<clipPath id="hd-photo"><circle cx="50" cy="58" r="37"/></clipPath>';
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${DEFS}</defs></svg>`);

  /* The faces everyone starts with, drawn from one number. mood: '' | 'happy' | 'sad' */
  function doodle(seed, mood) {
    const skin = ['#FF8FA3', '#FFD166', '#7BD389', '#74C0FC', '#C3A6FF', '#FFA94D', '#63E6BE', '#F4F4F4'][seed % 8];
    const shape = ['<circle cx="50" cy="50" r="44"/>', '<rect x="8" y="8" width="84" height="84" rx="24"/>', '<path d="M50 5C80 5 95 32 93 60S72 95 50 95 9 88 7 60 20 5 50 5z"/>', '<path d="M50 4l14 10 17-2 4 17 12 13-7 16 3 17-16 6-9 14-18-4-18 4-9-14-16-6 3-17-7-16 12-13 4-17 17 2z"/>', '<path d="M12 30Q12 8 50 8t38 22v52q-9 14-19 0-9 14-19 0-9 14-19 0-10 14-19 0z"/>'][(seed >> 3) % 5];
    const eyes = mood === 'sad' ? '<path d="M27 42l12-6M73 42l-12-6" stroke="#1a1a1a" stroke-width="5" stroke-linecap="round"/><circle cx="35" cy="48" r="4.500"/><circle cx="65" cy="48" r="4.500"/>'
      : ['<circle cx="35" cy="43" r="6"/><circle cx="65" cy="43" r="6"/>', '<circle cx="35" cy="43" r="11" fill="#fff"/><circle cx="65" cy="43" r="11" fill="#fff"/><circle cx="37" cy="44" r="5"/><circle cx="67" cy="44" r="5"/>', '<path d="M26 45q9-12 18 0M56 45q9-12 18 0" fill="none" stroke="#1a1a1a" stroke-width="5" stroke-linecap="round"/>', '<rect x="22" y="34" width="25" height="17" rx="6"/><rect x="53" y="34" width="25" height="17" rx="6"/><path d="M45 39h10" stroke="#1a1a1a" stroke-width="5"/>', '<ellipse cx="35" cy="43" rx="5" ry="9"/><ellipse cx="65" cy="43" rx="5" ry="9"/>', '<circle cx="50" cy="40" r="16" fill="#fff"/><circle cx="52" cy="41" r="7"/>'][(seed >> 6) % 6];
    const mouth = mood === 'sad' ? L('M36 72q14-12 28 0', K, 5) : mood === 'happy' ? '<path d="M31 61h38q-3 20-19 20T31 61z"/><path d="M41 76q9-8 18 0-9 8-18 0z" fill="#E5383B"/>'
      : [L('M36 64q14 12 28 0', K, 5), L('M38 68h24', K, 5), '<ellipse cx="50" cy="68" rx="7" ry="8"/>', L('M35 66q8 8 15 0t15 0', K, 5), '<path d="M34 62h32q-2 14-16 14T34 62z"/>'][(seed >> 9) % 5];
    return `<g fill="${skin}" stroke="#1a1a1a" stroke-width="4" stroke-linejoin="round">${shape}</g><g fill="#1a1a1a">${eyes}${mouth}</g>`;
  }
  function character(def, mood, hat, glasses) {
    const layer = { b: '', m: '', f: '', t: '', g: '' }; let head = 'round', skin = COLORS.peach, eyes = ['dot'], mouth = 'smile', lip, photo = null;
    for (const [w, ...a] of def.parts) {
      if (w === 'image') photo = a[0]; else if (w === 'head') head = HEADS[a[0]] ? a[0] : head; else if (w === 'skin') skin = col(a[0], skin); else if (w === 'eyes') eyes = a; else if (w === 'mouth') { mouth = a[0]; lip = a[1]; }
      else if (PARTS[w]) for (const [k, v] of Object.entries(PARTS[w](a))) if (v) layer[k] += v;
    }
    if (photo) return `<image href="characters/${encodeURIComponent(photo)}" x="13" y="21" width="74" height="74" preserveAspectRatio="xMidYMid slice" clip-path="url(#hd-photo)"/><circle cx="50" cy="58" r="37" fill="none" stroke="${K}" stroke-width="3.500"/>`;
    const shut = mouth === 'none', lips = shut ? '' : mood === 'sad' ? MOUTHS.frown() : mood === 'happy' ? MOUTHS.open() : (MOUTHS[mouth] || MOUTHS.smile)(col(lip, '#D7263D'));
    const look = (EYES[eyes[0]] || EYES.dot)(col(eyes[1], ['anime', 'lash', 'big', 'goggle', 'huge'].includes(eyes[0]) ? '#6A3E25' : '#FFFFFF'));
    const sad = mood === 'sad' ? P('M74 62q8 10 0 14-8-4 0-14z', '#57CDEB', 'stroke-width="2"') : '';
    return `<g stroke="${K}" stroke-width="3.500" stroke-linejoin="round">${layer.b}<path d="${HEADS[head]}" fill="${skin}"/><g clip-path="url(#hd-${head})">${layer.m}</g><path d="${HEADS[head]}" fill="none"/>${look}${lips}${layer.f}${sad}${glasses ? '' : layer.g}${hat ? '' : layer.t}</g>`;
  }
  const wear = (hat, glasses, m = '') => { const s = (glasses ? GLASSES[glasses][1]() : '') , h = hat ? HATS[hat][2](col(HATS[hat][1])) : ''; return s || h ? `<g stroke="${K}" stroke-width="3.500" stroke-linejoin="round" ${m}>${s}${h}</g>` : ''; };

  const split = look => { const [f, c, h, g] = String(look ?? 0).split('~'); return { f: Math.abs(parseInt(f, 10) || 0) % 4096, c: Characters.get(c) ? c : '', h: Object.hasOwn(HATS, h || '') ? h : '', g: Object.hasOwn(GLASSES, g || '') ? g : '' }; };
  const join = o => [o.f, o.c, o.h, o.g].join('~');
  const cache = new Map();
  function draw(look, mood = '') {
    const key = look + '|' + mood; let s = cache.get(key); if (s) return s;
    const o = split(look); let inner;
    if (o.c) inner = character(Characters.get(o.c), mood, o.h, o.g) + wear(o.h, o.g);
    else if (o.h) inner = `<g transform="translate(10 21.500) scale(.8)">${doodle(o.f, mood)}</g>` + wear(o.h, o.g);
    else inner = doodle(o.f, mood) + wear('', o.g, 'transform="translate(-12.500 -28.250) scale(1.25)"');
    s = `<svg class="face" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
    if (cache.size > 1500) cache.clear(); cache.set(key, s); return s;
  }
  const words = { hair: HAIR, ears: EARS, eyes: EYES, mouth: MOUTHS, head: HEADS, hat: HATS, glass: GLASSES };
  function check(parts) { const bad = []; for (const [w, a, ...r] of parts) { if (w === 'image' || w === 'skin') { if (w === 'skin' && !(a in COLORS) && !a.startsWith('#')) bad.push(a); continue; } if (words[w]) { if (!words[w][a]) bad.push(w + ' ' + a); r.forEach(c => c in COLORS || c.startsWith('#') || bad.push(c)); } else if (!PARTS[w]) bad.push(w); else [a, ...r].forEach(c => !c || c in COLORS || c.startsWith('#') || bad.push(c)); } return bad; }
  return { draw, split, join, clean: l => join(split(l)), HATS, GLASSES, check };
})();
const face = (look, mood) => Avatar.draw(look, mood);
const randomFace = () => Math.floor(Math.random() * 4096);
