/* Color themes, answer colors and falling decorations. */
const TILES = ['#D7263D', '#1B6CA8', '#F4B41A', '#2E933C', '#6A3FA0', '#F46B27', '#1B998B', '#E85D9E', '#5C6B7A'];
const THEMES = {
  party:     { name: 'Block Party',    bg: '#FFC72C', ink: '#1A1A1A', panel: '#FFFFFF', accent: '#D1002C', decor: 'none' },
  midnight:  { name: 'Midnight',       bg: '#10162F', ink: '#F3F5FF', panel: '#1F2A56', accent: '#FFD23F', decor: 'stars' },
  ocean:     { name: 'Ocean',          bg: '#005F73', ink: '#FFFFFF', panel: '#00424F', accent: '#FFB703', decor: 'bubbles' },
  sunset:    { name: 'Sunset',         bg: '#FF7A4D', ink: '#2B0A05', panel: '#FFE3D3', accent: '#7A1E48', decor: 'none' },
  forest:    { name: 'Forest',         bg: '#1F3D2B', ink: '#F4F1DE', panel: '#142A1D', accent: '#E9C46A', decor: 'leaves' },
  candy:     { name: 'Candy',          bg: '#FFB3D1', ink: '#4A0D2E', panel: '#FFF1F7', accent: '#B0125B', decor: 'none' },
  mono:      { name: 'Black and White',bg: '#F2F2F2', ink: '#111111', panel: '#FFFFFF', accent: '#111111', decor: 'none' },
  christmas: { name: 'Christmas',      bg: '#0F4C2F', ink: '#FFFFFF', panel: '#0A3420', accent: '#FFD166', decor: 'snow', holiday: 1, music: 'jingle', tiles: ['#C81D25', '#2E933C', '#E0A526', '#F1FAEE', '#7A4B2A', '#1B6CA8', '#8C1C4B', '#7FC8A9', '#5C6B7A'] },
  newyear:   { name: 'New Year',       bg: '#14131F', ink: '#FFF6DD', panel: '#2A2740', accent: '#F2C14E', decor: 'fireworks', holiday: 1, music: 'arcade' },
  valentine: { name: "Valentine's",    bg: '#A80F35', ink: '#FFF0F3', panel: '#7D0826', accent: '#FFC2D1', decor: 'hearts', holiday: 1, music: 'lounge' },
  lunar:     { name: 'Lunar New Year', bg: '#B5121B', ink: '#FFF1C9', panel: '#850A12', accent: '#FFC93C', decor: 'lanterns', holiday: 1, music: 'bounce' },
  easter:    { name: 'Easter',         bg: '#CDEAC0', ink: '#24372A', panel: '#FFFFFF', accent: '#6C3FA8', decor: 'eggs', holiday: 1, music: 'bounce' },
  halloween: { name: 'Halloween',      bg: '#1D1226', ink: '#FFE8D1', panel: '#38224A', accent: '#FF8A1F', decor: 'bats', holiday: 1, music: 'spooky' },
  fiesta:    { name: 'Fiesta',         bg: '#0077B6', ink: '#FFFFFF', panel: '#00527F', accent: '#FFD166', decor: 'bunting', holiday: 1, music: 'bounce' }
};
const DECOR = { none: 'Nothing', confetti: 'Confetti', stars: 'Stars', snow: 'Snow', hearts: 'Hearts', leaves: 'Leaves', bubbles: 'Bubbles', bats: 'Bats', eggs: 'Eggs', lanterns: 'Lanterns', fireworks: 'Fireworks', bunting: 'Party flags' };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const inkOn = h => contrast(h, '#FFFFFF') >= contrast(h, '#141414') ? '#FFFFFF' : '#141414';
const isHex = c => /^#[0-9a-f]{6}$/i.test(c);
const getTheme = (id, custom) => id === 'custom' ? { name: 'My colors', ...custom, ink: inkOn(custom.bg) } : THEMES[id] || THEMES.party;
function applyTheme(t) {
  if (![t.bg, t.ink, t.panel, t.accent].every(isHex)) return;
  const s = document.documentElement.style;
  s.setProperty('--bg', t.bg); s.setProperty('--ink', t.ink); s.setProperty('--panel', t.panel);
  s.setProperty('--panel-ink', contrast(t.ink, t.panel) >= 4.5 ? t.ink : inkOn(t.panel));
  s.setProperty('--accent', t.accent); s.setProperty('--accent-ink', inkOn(t.accent));
  document.querySelector('meta[name=theme-color]').content = t.bg;
  Decor.set(t);
}
// "Red" should be red. Answers that are colors get that color, the rest get theme colors.
const NAMED = { red: '#D7263D', yellow: '#F6C915', blue: '#1F5FBF', green: '#2E933C', orange: '#F57C1F', purple: '#6A3FA0', violet: '#6A3FA0', pink: '#F078AE', black: '#1C1C1C', white: '#FAFAFA', brown: '#7A4B2A', gray: '#8A8F98', grey: '#8A8F98', gold: '#D9A520', silver: '#C3C8CE', teal: '#1B998B', indigo: '#3F3D9E' };
function tileColors(opts, tiles) {
  const pal = Array.isArray(tiles) && tiles.every(isHex) && tiles.length > 7 ? tiles : TILES;
  const named = opts.map(o => NAMED[o.toLowerCase()]);
  const isColors = named.filter(Boolean).length >= Math.ceil(opts.length / 2);
  return opts.map((o, i) => (isColors && named[i]) || pal[i % pal.length]);
}
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Falling decorations and confetti on one canvas behind the page. */
const Decor = (() => {
  let cv, c, W, H, kind = 'none', colors = TILES, bits = [], burst = [], raf = 0, last = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const count = { snow: 70, stars: 60, bubbles: 22, leaves: 20, hearts: 20, bats: 10, eggs: 12, lanterns: 9, confetti: 45, fireworks: 0, bunting: 0, none: 0 };
  const paths = {
    heart: 'M0-3C-4-10-13-6-10 2-8 7 0 12 0 12S8 7 10 2C13-6 4-10 0-3z',
    bat: 'M0-3L2-6 4-3Q10-10 18-6 14-3 14 2 10-1 7 3 4 1 0 7-4 1-7 3-10-1-14 2-14-3-18-6-10-10-4-3L-2-6z',
    leaf: 'M0-11Q10-4 0 11-10-4 0-11z', egg: 'M0-10C6-10 9 0 7 5S2 10 0 10-5 9-7 5-6-10 0-10z'
  };
  const P = {}; const path = k => P[k] || (P[k] = new Path2D(paths[k]));
  const make = any => ({ x: R(0, W), y: any ? R(0, H) : kind === 'bubbles' || kind === 'lanterns' ? H + 40 : -40, s: R(.6, 1.6), v: R(18, 55), p: R(0, 6.3), r: R(-1, 1), col: colors[Math.floor(R(0, colors.length))] });
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  function drawBit(b, t) {
    c.save(); c.translate(b.x, b.y); c.scale(b.s, b.s); c.globalAlpha = .75;
    const k = kind;
    if (k === 'snow') { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 3.5, 0, 7); c.fill(); }
    else if (k === 'stars') { c.globalAlpha = .35 + .35 * Math.sin(t * 1.5 + b.p); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 1.6, 0, 7); c.fill(); }
    else if (k === 'bubbles') { c.globalAlpha = .4; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 12, 0, 7); c.stroke(); }
    else if (k === 'hearts') { c.fillStyle = '#FF7C9C'; c.rotate(Math.sin(t + b.p) * .4); c.fill(path('heart')); }
    else if (k === 'bats') { c.fillStyle = '#6B4A86'; c.scale(1.5 * (1 - .25 * Math.sin(t * 9 + b.p)), 1.5); c.fill(path('bat')); }
    else if (k === 'leaves') { c.fillStyle = ['#7FA650', '#C9A227', '#B5651D'][b.col.charCodeAt(1) % 3]; c.rotate(t * b.r + b.p); c.fill(path('leaf')); }
    else if (k === 'eggs') { c.fillStyle = ['#F7A9C4', '#9AD0F5', '#FFE08A', '#C5A3F0'][b.col.charCodeAt(2) % 4]; c.rotate(Math.sin(t + b.p) * .5); c.scale(1.5, 1.5); c.fill(path('egg')); }
    else if (k === 'lanterns') { c.fillStyle = '#FF5A3C'; c.beginPath(); c.ellipse(0, 0, 17, 14, 0, 0, 7); c.fill(); c.fillStyle = '#FFC93C'; c.fillRect(-7, -17, 14, 4); c.fillRect(-7, 13, 14, 4); c.fillRect(-1, 17, 2, 14); }
    else if (k === 'confetti') { c.fillStyle = b.col; c.rotate(t * 2 * b.r + b.p); c.fillRect(-5, -3, 10, 6); }
    c.restore();
  }
  function bunting() {
    const n = Math.ceil(W / 46); c.globalAlpha = 1;
    for (let i = 0; i < n; i++) { const x = i * 46, sag = q => 8 + 16 * Math.sin(((q % 460) / 460) * Math.PI); c.fillStyle = ['#FFD166', '#EF476F', '#06D6A0', '#F78C2B', '#FFFFFF'][i % 5]; c.beginPath(); c.moveTo(x + 2, sag(x)); c.lineTo(x + 44, sag(x + 42)); c.lineTo(x + 23, sag(x + 21) + 30); c.fill(); }
  }
  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0), t = now / 1000; last = now;
    c.clearRect(0, 0, W, H);
    bits.forEach((b, i) => {
      const up = kind === 'bubbles' || kind === 'lanterns';
      if (kind !== 'stars') { b.y += (up ? -1 : 1) * b.v * dt; b.x += Math.sin(t + b.p) * 14 * dt; if (kind === 'bats') { b.x += b.r * 60 * dt; b.y -= b.v * dt * .7; } }
      if (b.y > H + 45 || b.y < -45 || b.x < -60 || b.x > W + 60) bits[i] = make(false);
      drawBit(b, t);
    });
    if (kind === 'bunting') bunting();
    if (kind === 'fireworks' && Math.random() < dt * .7) spray(R(W * .1, W * .9), R(H * .08, H * .45), 34, 150, 2.5);
    burst = burst.filter(b => (b.life -= dt) > 0 && b.y < H + 30);
    burst.forEach(b => { b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - dt * .8; c.save(); c.globalAlpha = Math.min(1, b.life); c.translate(b.x, b.y); c.rotate(b.p + t * b.r); c.fillStyle = b.col; b.dot ? (c.beginPath(), c.arc(0, 0, 2.5, 0, 7), c.fill()) : c.fillRect(-6, -4, 12, 8); c.restore(); });
    if ((bits.length || burst.length || kind === 'fireworks') && !(reducedMotion() && !burst.length)) run();
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function spray(x, y, n, v, dot) { for (let i = 0; i < n; i++) { const a = R(0, 6.283), q = R(.3, 1) * v; burst.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: 60, life: R(.8, 1.7), p: 0, r: 0, dot, col: colors[Math.floor(R(0, colors.length))] }); } }
  return {
    init(el) { cv = el; c = cv.getContext('2d'); size(); addEventListener('resize', () => { size(); run(); }); },
    set(t) {
      const next = t.decor in DECOR ? t.decor : 'none'; colors = Array.isArray(t.tiles) && t.tiles.every(isHex) ? t.tiles : TILES;
      if (next !== kind || !bits.length) { kind = next; const n = Math.round(count[kind] * Math.min(1, W / 1100 + .25)); bits = Array.from({ length: n }, () => make(true)); }
      run();
    },
    burst() { if (reducedMotion()) return; for (let i = 0; i < 130; i++) { const left = i % 2; burst.push({ x: left ? -10 : W + 10, y: H * .75, vx: (left ? 1 : -1) * R(150, W * .75), vy: -R(300, H * 1.05), g: 620, life: R(2, 4), p: R(0, 6), r: R(-6, 6), col: colors[i % colors.length] }); } run(); }
  };
})();
