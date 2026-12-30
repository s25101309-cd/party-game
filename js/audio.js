/* Built-in music (played note by note, no files), your own music, and sound effects. */
const TRACKS = {
  bounce:   { name: 'Party bounce', bpm: 118, wave: 'triangle', drums: 'k.h.s.h.k.k.s.hh', bass: 'C2 . C3 . A1 . A2 . F1 . F2 . G1 . G2 .', lead: 'E4 G4 C5 . D5 C5 A4 . A4 C5 F4 . G4 A4 B4 G4 E4 G4 C5 . E5 D5 C5 A4 F4 A4 C5 D5 B4 . G4 .' },
  arcade:   { name: 'Arcade', bpm: 140, wave: 'square', drums: 'k.hhs.hhk.hks.hh', bass: 'A1 A2 A1 A2 F1 F2 F1 F2 C2 C3 C2 C3 G1 G2 G1 G2', lead: 'A4 C5 E5 A5 G5 E5 C5 E5 F5 A5 C5 F5 E5 C5 A4 C5 G4 C5 E5 G5 E5 C5 G4 E4 G4 B4 D5 G5 D5 B4 G4 B4' },
  lounge:   { name: 'Slow lounge', bpm: 84, wave: 'sine', drums: 'k..hs..h.k.hs.h.', bass: 'D2 . . A2 . . C3 . G1 . . D2 . . F2 . C2 . . G2 . . B2 . A1 . . E2 . . G2 .', lead: 'F4 . A4 C5 . E5 . . D5 . B4 . G4 . . . E4 . G4 B4 . D5 . . C5 . A4 . E4 . . .' },
  suspense: { name: 'Suspense', bpm: 126, wave: 'sawtooth', drums: 'k.....k.k.....kk', bass: 'E1 E2 E1 E1 E1 E2 E1 F1 E1 E2 E1 E1 G1 F1 E1 D#1', lead: '. . . . B3 . . . . . . . C4 . . . . . . . B3 . A#3 . . . . . . . . .' },
  spooky:   { name: 'Spooky steps', bpm: 104, wave: 'triangle', drums: 'k..h..s..h..k.h.', bass: 'A1 . E2 . A1 . E2 . F1 . C2 . E1 . B1 .', lead: 'A4 . C5 . B4 . G#4 . A4 . E4 . F4 E4 D#4 E4 A4 . C5 . E5 . D#5 . C5 . B4 . G#4 . . .' },
  jingle:   { name: 'Jingle Bells', bpm: 108, wave: 'triangle', drums: 'h.h.h.h.h.h.h.h.', bass: 'C2 . G2 . C2 . G2 . C2 . G2 . C2 . G2 . F2 . C3 . C2 . G2 . D2 . A2 . G1 . D2 . C2 . G2 . C2 . G2 . C2 . G2 . C2 . G2 . F2 . C3 . C2 . G2 . G1 . D2 . C2 . G2 .', lead: 'E5 . E5 . E5 . . . E5 . E5 . E5 . . . E5 . G5 . C5 . . D5 E5 . . . . . . . F5 . F5 . F5 . . F5 F5 . E5 . E5 . E5 E5 E5 . D5 . D5 . E5 . D5 . . . G5 . . . E5 . E5 . E5 . . . E5 . E5 . E5 . . . E5 . G5 . C5 . . D5 E5 . . . . . . . F5 . F5 . F5 . . F5 F5 . E5 . E5 . E5 E5 G5 . G5 . F5 . D5 . C5 . . . . . . .' }
};
// Jingle Bells is written in eighth notes, so its bass and lead run at the same length.
const Sound = (() => {
  let ctx, out, noise, timer, cur = null, vol = .5, sfx = .8;
  const files = {}; let element = null, wanted = null;
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = n => { const m = /^([A-G])(#?)(\d)$/.exec(n); return m ? 440 * 2 ** ((N[m[1]] + (m[2] ? 1 : 0) + (+m[3] + 1) * 12 - 69) / 12) : 0; };
  function wake() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
      const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b;
    }
    const go = () => { if (wanted) { const w = wanted; wanted = null; play(w); } else if (element && element.paused) element.play().catch(() => {}); };
    ctx.state === 'running' ? go() : ctx.resume().then(go).catch(() => {});
  }
  function tone(f, at, len, type, g, dest, slide) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + .006); a.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(a).connect(dest); o.start(at); o.stop(at + len + .02); }
  function hiss(at, len, g, hp, dest) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = hp; a.gain.setValueAtTime(g, at); a.gain.exponentialRampToValueAtTime(.0008, at + len); s.connect(f).connect(a).connect(dest); s.start(at, Math.random() * .5, len + .02); }
  function schedule() {
    if (!cur) return; const T = cur.t, step = 30 / T.bpm;
    const until = ctx.currentTime + (document.hidden ? 1.6 : .3);
    if (cur.at < ctx.currentTime - .3) cur.at = ctx.currentTime + .05;
    while (cur.at < until) {
      const i = cur.i++, at = cur.at, b = freq(cur.bass[i % cur.bass.length]), l = freq(cur.lead[i % cur.lead.length]), d = T.drums[i % 16];
      if (b) tone(b, at, step * 1.8, T.wave === 'sine' ? 'triangle' : T.wave === 'triangle' ? 'triangle' : 'sawtooth', T.wave === 'sawtooth' ? .16 : .2, cur.low);
      if (l) tone(l, at, step * (T.wave === 'square' ? 1 : 2), T.wave, T.wave === 'square' ? .055 : T.wave === 'sawtooth' ? .06 : .15, cur.low);
      if (d === 'k') tone(140, at, .18, 'sine', .5, cur.g, 42);
      if (d === 's') hiss(at, .13, .17, 1500, cur.g);
      if (d === 'h') hiss(at, .04, .06, 7000, cur.g);
      cur.at += step;
    }
  }
  function stop() {
    if (cur) { const c = cur; cur = null; c.g.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => c.g.disconnect(), 900); }
    clearInterval(timer); if (element) { element.pause(); element = null; }
  }
  let playing = null;
  function play(id) {
    if (id === playing && (cur || element || wanted === id)) return;
    playing = id;
    if (!ctx || ctx.state !== 'running') { wanted = id; return; }
    stop(); wanted = null;
    if (files[id]) { const el = element = new Audio(files[id]); el.loop = true; el.volume = vol; el.play().catch(() => {}); return; }
    const t = TRACKS[id]; if (!t) return;
    const g = ctx.createGain(), low = ctx.createBiquadFilter(); g.gain.value = vol * .8; low.type = 'lowpass'; low.frequency.value = 2400; low.connect(g); g.connect(out);
    cur = { t, g, low, i: 0, at: ctx.currentTime + .08, bass: t.bass.split(' '), lead: t.lead.split(' ') };
    schedule(); timer = setInterval(schedule, 90);
  }
  const fx = fn => (...a) => { if (!ctx || ctx.state !== 'running' || !sfx) return; const g = ctx.createGain(); g.gain.value = sfx; g.connect(out); fn(ctx.currentTime, g, ...a); setTimeout(() => g.disconnect(), 3500); };
  return {
    wake, play, files, now: () => playing,
    volumes(m, s) { vol = m; sfx = s; if (cur) cur.g.gain.setTargetAtTime(m * .8, ctx.currentTime, .05); if (element) element.volume = m; },
    tick: fx((t, g, p = 0) => { tone(520 + p * 620, t, .07, 'square', .13, g); hiss(t, .025, .12, 4000, g); }),
    knock: fx((t, g) => { tone(210, t, .22, 'square', .2, g, 60); hiss(t, .12, .2, 900, g); }),
    beat: fx((t, g) => { tone(75, t, .16, 'sine', .75, g, 42); tone(62, t + .2, .18, 'sine', .55, g, 38); }),
    whoosh: fx((t, g) => { hiss(t, .32, .12, 700, g); tone(190, t, .3, 'sine', .1, g, 520); }),
    pop: fx((t, g) => tone(420, t, .1, 'sine', .25, g, 900)),
    count: fx((t, g) => tone(880, t, .09, 'triangle', .3, g)),
    go: fx((t, g) => [392, 523, 659].forEach((f, i) => tone(f, t + i * .07, .22, 'triangle', .25, g))),
    reveal: fx((t, g) => { hiss(t, 1.1, .28, 2500, g); tone(65, t, .9, 'sine', .8, g, 35); [262, 330, 392, 523, 659].forEach(f => tone(f, t + .02, 1.3, 'sawtooth', .07, g)); }),
    // A snare roll that swells. Returns a function that cuts it off.
    roll(sec) {
      if (!ctx || ctx.state !== 'running' || !sfx) return () => {};
      const g = ctx.createGain(), t = ctx.currentTime; g.connect(out); g.gain.setValueAtTime(sfx * .25, t); g.gain.linearRampToValueAtTime(sfx, t + sec);
      for (let x = 0, i = 0; x < sec; x += .045, i++) { hiss(t + x, .06, i % 2 ? .16 : .22, 1300, g); if (i % 2) tone(180, t + x, .05, 'triangle', .12, g, 130); }
      let off = false; const stop = () => { if (off) return; off = true; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .015); setTimeout(() => g.disconnect(), 200); };
      setTimeout(stop, sec * 1000 + 100); return stop;
    },
    crash: fx((t, g) => { hiss(t, 1.5, .38, 3200, g); hiss(t, .2, .3, 900, g); tone(95, t, .5, 'sine', .8, g, 38); }),
    win: fx((t, g) => [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => tone(f, t + [0, .13, .26, .39, .65, .91, 1.04, 1.17][i], i === 7 ? 1 : .22, 'triangle', .28, g)))
  };
})();

/* Your own songs: files added in Settings stay in this browser, files in the music folder go to everyone. */
const Songs = (() => {
  let list = [];
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('dtsam', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const tx = d.transaction('songs', mode), q = f(tx.objectStore('songs')); tx.oncomplete = () => { d.close(); ok(q.result); }; tx.onerror = tx.onabort = () => { d.close(); no(tx.error); }; }); };
  return {
    list: () => list,
    async load() {
      try { (await run('readonly', s => s.getAll())).forEach(s => { Sound.files[s.id] = URL.createObjectURL(s.blob); list.push({ id: s.id, name: s.name, mine: true }); }); } catch {}
      try { const r = await fetch('music/playlist.json', { cache: 'no-cache' }); if (r.ok) (await r.json()).forEach(f => { const id = 'file:' + f; Sound.files[id] = 'music/' + encodeURIComponent(f); list.push({ id, name: f.replace(/\.\w+$/, '') }); }); } catch {}
    },
    async add(file) { const s = { id: 'my:' + Date.now() + randomCode(3), name: file.name.replace(/\.\w+$/, '').slice(0, 60), blob: file }; await run('readwrite', st => st.put(s)); Sound.files[s.id] = URL.createObjectURL(file); list.push({ id: s.id, name: s.name, mine: true }); return s.id; },
    async remove(id) { await run('readwrite', st => st.delete(id)); URL.revokeObjectURL(Sound.files[id]); delete Sound.files[id]; list = list.filter(s => s.id !== id); }
  };
})();
