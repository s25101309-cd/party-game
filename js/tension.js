/* The build-up before the reveal. Every animation is a function of time, so it always lands on the pick. */
const TENSION = {
  highlight: { name: 'Highlight roulette', about: 'A light runs across the answers in order and slows down.' },
  wheel:     { name: 'Circle roulette', about: 'A big wheel spins and stops at the pointer.' },
  chaos:     { name: 'Chaotic roulette', about: 'Answers scatter and light up at random.' },
  knockout:  { name: 'Knockout', about: 'Wrong answers get knocked out one at a time.' },
  slot:      { name: 'Slot machine', about: 'Answers roll past like a slot reel.' },
  spotlight: { name: 'Searchlight', about: 'Lights out. A searchlight hunts for the pick.' }
};
// One text size per category, set by its longest answer.
const longWord = opts => { const n = Math.max(...opts.map(o => o.length)); return n > 18 ? ' xlong' : n > 9 ? ' long' : ''; };
const Tension = (() => {
  const HOLD = 700;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const tilesHTML = p => `<div class="tiles n${p.opts.length}">${p.opts.map((o, i) => `<div class="tile${longWord(p.opts)}" style="--t:${p.colors[i]};--on:${inkOn(p.colors[i])}"><b>${i + 1}</b><span>${esc(o)}</span></div>`).join('')}</div>`;
  // Times of each step: gaps grow smoothly from "fast" to "slow".
  function steps(p) {
    const T = p.dur - HOLD, a = p.fast, b = Math.max(p.slow, p.fast), out = [0]; let t = 0;
    for (;;) { t += a * (b / a) ** Math.min(1, (t / T) ** 1.4); if (t >= T || out.length > 2000) break; out.push(t); }
    while (out.length < p.opts.length + 1) out.push(out[out.length - 1] + 1);
    const k = T / out[out.length - 1]; return out.map(x => x * k);
  }
  // Smooth position for the wheel and slot reel, counted in answers.
  function glide(p, jitter) {
    const T = p.dur - HOLD, a = p.fast, b = Math.max(p.slow, p.fast), n = p.opts.length, M = 600, sum = [0];
    for (let i = 0; i < M; i++) { const x = (i + .5) / M; sum.push(sum[i] + T / M / (a * (b / a) ** (x ** 1.4)) * Math.min(1, (1 - x) / .16)); }
    const raw = sum[M], end = Math.max(1, Math.round((raw - p.pick) / n)) * n + p.pick + jitter;
    return t => { const x = Math.min(1, Math.max(0, t / T)) * M, i = Math.min(M - 1, Math.floor(x)); return (sum[i] + (sum[i + 1] - sum[i]) * (x - i)) / raw * end; };
  }
  const indexAt = (S, t) => { let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; S[m] <= t ? lo = m : hi = m - 1; } return lo; };
  const mod = (a, n) => ((a % n) + n) % n;
  const kinds = {
    highlight(el, p) {
      el.innerHTML = tilesHTML(p); const T = [...el.querySelectorAll('.tile')], S = steps(p), n = T.length; el.firstChild.classList.add('run');
      return t => { const i = indexAt(S, t), h = mod(p.pick - (S.length - 1) + i, n); T.forEach((e, k) => e.classList.toggle('hot', k === h)); return i; };
    },
    chaos(el, p, R) {
      el.innerHTML = tilesHTML(p); const T = [...el.querySelectorAll('.tile')], S = steps(p), n = T.length, L = S.length; el.firstChild.classList.add('run', 'chaos');
      const seq = Array(L); seq[L - 1] = p.pick; for (let i = L - 2; i >= 0; i--) { do seq[i] = Math.floor(R() * n); while (seq[i] === seq[i + 1]); }
      const calm = reducedMotion(), pos = S.map((_, i) => T.map(() => { const k = calm || i === L - 1 ? 0 : .25 + .75 * (1 - i / L); return `translate(${((R() - .5) * 90 * k).toFixed(1)}%,${((R() - .5) * 70 * k).toFixed(1)}%) rotate(${((R() - .5) * 46 * k).toFixed(1)}deg)`; }));
      const twin = S.map((_, i) => i < L * .7 && n > 2 ? Math.floor(R() * n) : -1); let was = -1;
      return t => { const i = indexAt(S, t); if (i !== was) { was = i; const hop = i < L * .55 ? i - i % 3 : i; T.forEach((e, k) => { e.classList.toggle('hot', k === seq[i] || k === twin[i]); e.style.transform = pos[hop][k]; }); } return i; };
    },
    knockout(el, p, R) {
      el.innerHTML = tilesHTML(p); const T = [...el.querySelectorAll('.tile')], S = steps(p), n = T.length, L = S.length; el.firstChild.classList.add('run');
      const order = T.map((_, i) => i).filter(i => i !== p.pick); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const span = p.dur - HOLD, outAt = order.map((_, k) => span * (.3 + .7 * (k + 1) / order.length));
      const seq = []; let h = 0; for (let i = 0; i < L; i++) { const dead = new Set(order.filter((_, k) => S[i] >= outAt[k] - 1)); do h = (h + 1) % n; while (dead.has(h)); seq.push(h); } seq[L - 1] = p.pick;
      let gone = 0;
      return t => { const i = indexAt(S, t); let g = 0; T.forEach((e, k) => { const o = order.indexOf(k), out = o >= 0 && t >= outAt[o] - 1; if (out) g++; e.classList.toggle('gone', out); e.classList.toggle('hot', !out && k === seq[i]); }); if (g > gone) { gone = g; p.silent || Sound.knock(); } return i; };
    },
    spotlight(el, p, R) {
      el.innerHTML = tilesHTML(p) + '<div class="dark"></div>'; const T = [...el.querySelectorAll('.tile')], dark = el.lastChild, n = T.length;
      const S = steps({ ...p, fast: Math.max(p.fast * 3, 260), slow: Math.max(p.slow * 1.3, 500) }), L = S.length, seq = Array(L); seq[L - 1] = p.pick;
      for (let i = L - 2; i >= 0; i--) { do seq[i] = Math.floor(R() * n); while (seq[i] === seq[i + 1]); }
      return t => {
        const i = indexAt(S, t), j = Math.min(i + 1, L - 1), box = dark.getBoundingClientRect(), at = k => { const r = T[seq[k]].getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top, r.height]; };
        const A = at(i), B = at(j); let f = j === i ? 1 : (t - S[i]) / (S[j] - S[i]); f = Math.max(0, Math.min(1, (f - .25) / .75)); f = f * f * (3 - 2 * f);
        dark.style.setProperty('--x', A[0] + (B[0] - A[0]) * f + 'px'); dark.style.setProperty('--y', A[1] + (B[1] - A[1]) * f + 'px'); dark.style.setProperty('--r', Math.max(70, A[2] * .72) + 'px'); return i;
      };
    },
    wheel(el, p, R) {
      const n = p.opts.length, seg = 360 / n, pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`; };
      el.innerHTML = `<div class="wheelbox"><svg viewBox="-108 -116 216 224"><circle r="104" fill="var(--ink)"/><g class="wheel">${p.opts.map((o, i) => {
        const size = Math.min(n > 5 ? 11 : 14, 118 / Math.max(5, o.length)); return `<path d="M0 0L${pt((i - .5) * seg, 100)}A100 100 0 ${seg > 180 ? 1 : 0} 1 ${pt((i + .5) * seg, 100)}z" fill="${p.colors[i]}" stroke="var(--ink)" stroke-width="1.500"/><text transform="rotate(${i * seg - 90}) translate(94 0)" text-anchor="end" dominant-baseline="central" font-size="${size.toFixed(1)}" fill="${inkOn(p.colors[i])}">${esc(o)}</text>`; }).join('')}</g><circle r="13" fill="var(--panel)" stroke="var(--ink)" stroke-width="3"/><path d="M-11-114h22L0-88z" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.500" stroke-linejoin="round"/></svg></div>`;
      const g = el.querySelector('.wheel'), pos = glide(p, (R() - .5) * .76);
      return t => { const x = pos(t); g.setAttribute('transform', `rotate(${(-x * seg).toFixed(2)})`); return Math.floor(x + .5); };
    },
    slot(el, p, R) {
      const n = p.opts.length, cell = k => { const i = mod(k, n); return `<div style="--t:${p.colors[i]};--on:${inkOn(p.colors[i])}">${esc(p.opts[i])}</div>`; };
      el.innerHTML = `<div class="slot"><div class="reel"></div></div>`; const reel = el.querySelector('.reel'), pos = glide(p, 0); let base = null;
      return t => { const x = pos(t), b = Math.floor(x + .5); if (b !== base) { base = b; reel.innerHTML = [-2, -1, 0, 1, 2].map(d => cell(b + d)).join(''); } reel.style.transform = `translateY(${(-(1 + x - b) * 100 / 5).toFixed(3)}%)`; return b; };
    }
  };
  /* plan: {type, opts, colors, pick, dur, fast, slow, seed, silent} */
  function mount(el, plan) {
    const kind = kinds[plan.type] || kinds.highlight, step = kind(el, plan, rng(plan.seed)); let last = null, lastBeat = 0, wasT = 0;
    el.dataset.kind = plan.type;
    return t => {
      t = Math.max(0, Math.min(t, plan.dur)); const s = step(t), x = t / plan.dur;
      if (last !== null && s !== last && !plan.silent) Sound.tick(x);
      last = s;
      if (!plan.silent && x > .55 && t < plan.dur - 200 && t - lastBeat > 1050 - 450 * x) { lastBeat = t; Sound.beat(); }
      wasT = t;
    };
  }
  return { mount, tilesHTML, steps, glide };
})();
