/* The main screen. It runs the game: phones only send taps and draw what it tells them. */
const Host = (() => {
  let S, cats, G, room, app, live = 0, tension = null, dirty = true, lastSend = 0, seq = 0, ids = {}, shown = -1, muted = false;
  const boot = Date.now(), $ = q => app.querySelector(q), now = () => Date.now();
  const site = () => (CONFIG.siteUrl || location.href.split('#')[0].split('?')[0]).replace(/index\.html$/, '');
  const playerUrl = () => `${site()}#join=${G.code}`, adminUrl = () => `${site()}#admin=${G.code}-${G.secret}`;
  const theme = () => getTheme(S.theme, S.custom);
  const all = () => Object.values(G.players), inPlay = () => all().filter(p => !p.out), online = p => now() - p.last < 16000;
  const adminOn = () => G.admin && now() - G.admin.last < 16000;
  const human = () => S.who !== 'computer', who = () => human() ? 'the admin' : 'the computer';
  const survival = () => S.mode === 'survival';
  const save = () => store.set('game', G);
  const fresh = (code = randomCode(5), secret = randomCode(12)) => ({ code, secret, admin: null, ph: 'lobby', step: 1, round: 0, deck: [], cat: null, pick: null, players: {}, banned: [], endsAt: 0, ten: null, final: null, made: now() });

  /* ---------- rules ---------- */
  function phase(ph) {
    G.ph = ph; G.step++; dirty = true;
    const gap = G.cat && ph === 'pick' && human() ? 0 : S.trans === 'off' ? 0 : 500;
    G.endsAt = ph === 'pick' ? now() + S.pickTime * 1000 + gap : S.advance === 'auto' && (ph === 'reveal' || ph === 'scores') ? now() + S.advSec * 1000 + (ph === 'reveal' ? 1000 : Stage.TABLE_MS) : 0;
    save(); draw(); music();
  }
  function begin() {
    if (!all().length) return toast('Wait for at least one player to join.');
    if (!cats.some(c => c.on)) return toast('Turn on at least one category in Settings.');
    if (S.who === 'admin' && !G.admin) toast('No admin phone yet. You can also pick with this keyboard.');
    all().forEach(p => Object.assign(p, { score: 0, before: 0, lives: S.lives, out: false, pick: null, delta: 0 }));
    G.round = 0; G.deck = []; G.final = null; Sound.go(); nextRound();
  }
  function nextRound() { G.round++; newCategory(); }
  function newCategory() {
    all().forEach(p => { p.pick = null; p.n = 0; p.delta = 0; }); G.pick = null;
    if (S.order === 'choose' && human()) { G.cat = null; return phase('choose'); }
    const on = cats.filter(c => c.on); if (!on.length) { toast('Turn on at least one category in Settings.'); return phase('lobby'); }
    G.deck = G.deck.filter(n => on.some(c => c.name === n));
    if (!G.deck.length) { G.deck = on.map(c => c.name); if (S.order !== 'list') for (let i = G.deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [G.deck[i], G.deck[j]] = [G.deck[j], G.deck[i]]; } }
    const name = G.deck.shift(); setCategory(on.find(c => c.name === name));
  }
  function setCategory(c) {
    G.cat = { name: c.name, opts: [...c.opts] };
    if (S.who === 'computer') { G.pick = Math.floor(Math.random() * c.opts.length); return phase('pick'); }
    phase('admin');
  }
  function adminPick(i) { if (G.ph !== 'admin' || !G.cat.opts[i]) return; G.pick = i; Sound.go(); phase('pick'); }
  function closePicks() {
    const types = Object.keys(TENSION), a = S.anim; let type = a.type;
    if (type === 'random') do type = types[Math.floor(Math.random() * types.length)]; while (type === G.lastType);
    G.lastType = type; G.ten = { type, dur: a.dur * 1000, fast: a.fast, slow: a.slow, seed: Math.floor(Math.random() * 1e9), at: now() + (S.trans === 'off' ? 0 : 520) };
    phase('tension');
  }
  function reveal() {
    inPlay().forEach(p => {
      p.before = p.score; p.was = p.lives; const none = p.pick === null || p.pick === undefined, same = p.pick === G.pick;
      if (survival()) { if (none || same) { p.delta = -1; if (--p.lives <= 0) { p.out = true; p.outRound = G.round; } } else { p.delta = 1; p.score++; } }
      else { p.delta = none ? 0 : same ? (S.mode === 'minus' ? -S.penalty : 0) : S.points; p.score += p.delta; if (!S.allowNeg && p.score < 0) p.score = 0; p.delta = p.score - p.before; }
    });
    G.final = winners(); phase('reveal'); Sound.reveal();
  }
  function winners() {
    const P = all(); if (!P.length) return null;
    if (survival()) {
      const alive = inPlay(); if (alive.length > 1 || (alive.length === 1 && P.length === 1)) return null;
      return (alive.length ? alive : P.filter(p => p.outRound === G.round)).map(p => p.id);
    }
    const top = Math.max(...P.map(p => p.score)), lead = P.filter(p => p.score === top), byScore = S.mode === 'race' || (S.mode === 'minus' && S.minusEnd === 'race');
    if (byScore ? top < S.target : G.round < S.rounds) return null;
    if (S.tie && lead.length > 1) return null;
    return lead.map(p => p.id);
  }
  function next() {
    switch (G.ph) {
      case 'lobby': return begin();
      case 'pick': return closePicks();
      case 'tension': return reveal();
      case 'reveal': return G.final ? announce() : phase('scores');
      case 'award': return phase('over');
      case 'scores': return nextRound();
      case 'over': return toLobby();
    }
  }
  const nextLabel = () => ({ lobby: 'Start game', pick: 'Lock picks now', tension: 'Reveal now', reveal: G.final ? 'Announce the winners' : 'Show scores', scores: 'Next category', award: 'Skip to the results', over: 'Back to lobby' })[G.ph] || null;
  // The last round goes straight to the announcement, so no score table gives the winner away.
  let stopAward = null;
  function announce() { phase('award'); const k = G.step; setTimeout(() => { if (G.step === k) phase('over'); }, Stage.COVER + 400 + Award.length(standings())); }
  const atEnd = () => G.final && (G.ph === 'reveal' || G.ph === 'award');
  // The top three places, winners first. In Survival, whoever lasted longer ranks higher.
  function standings() {
    const w = (G.final || []).map(i => G.players[i]).filter(Boolean), note = p => survival() ? (w.includes(p) ? `Lasted ${G.round} ${G.round === 1 ? 'round' : 'rounds'}` : `Out in round ${p.outRound || G.round}`) : `${p.score} points`;
    const by = new Map(); all().forEach(p => { const n = finalPlace(p); by.has(n) ? by.get(n).push(p) : by.set(n, [p]); });
    return [...by].sort((a, b) => a[0] - b[0]).filter(([n]) => n < 4).map(([place, people]) => ({ place, note: note(people[0]), people }));
  }
  // Tied players share a place and the next place still follows, so there is a 1st, 2nd and 3rd to announce.
  const finalPlace = p => { const key = q => (G.final || []).includes(q.id) ? 1e9 : survival() ? (q.out ? q.outRound || 0 : 1e8) : q.score; return 1 + new Set(all().map(key).filter(v => v > key(p))).size; };
  function toLobby() { G.final = null; G.cat = null; G.pick = null; G.round = 0; all().forEach(p => Object.assign(p, { score: 0, before: 0, out: false, pick: null, delta: 0, lives: S.lives })); phase('lobby'); }
  const skip = () => { if (['admin', 'pick', 'choose'].includes(G.ph)) newCategory(); };
  const kick = id => { if (G.players[id]) { delete G.players[id]; G.banned.push(id); dirty = true; save(); refresh(); } };

  /* ---------- characters ---------- */
  // Each character belongs to one player. Someone gone for a minute loses theirs if another player wants it.
  function claim(p, look) {
    const o = Avatar.split(look), holder = o.c && all().find(q => q !== p && Avatar.split(q.face).c === o.c);
    if (holder && now() - holder.last > 60000 && G.ph === 'lobby') { const h = Avatar.split(holder.face); h.c = ''; holder.face = Avatar.join(h); }
    else if (holder) return null;
    if (!o.c) { const same = () => all().some(q => { const x = q !== p && Avatar.split(q.face); return x && !x.c && x.f === o.f; }); for (let i = 0; i < 200 && same(); i++) o.f = randomFace(); }
    return Avatar.join(o);
  }

  /* ---------- messages ---------- */
  async function receive(chan, m) {
    if (!['h', 'a'].includes(chan) || typeof m.tok !== 'string' || m.tok.length > 40) return;
    const id = ids[m.tok] || (ids[m.tok] = await publicId(m.tok));
    if (chan === 'a') return fromAdmin(id, m);
    if (G.banned.includes(id)) { dirty = true; return; }
    let p = G.players[id];
    if (m.t === 'bye') { if (p) { delete G.players[id]; dirty = true; save(); refresh(); } return; }
    if (m.t === 'hi') {
      if (!p) {
        if (all().length >= 100) return;
        let base = cleanText(m.name || 'Player', 14) || 'Player', name = base, k = 2; while (all().some(x => x.name.toLowerCase() === name.toLowerCase())) name = `${base} ${k++}`;
        const alive = inPlay().map(x => x.lives), playing = G.ph !== 'lobby';
        p = G.players[id] = { id, name, face: claim(null, m.face) || claim(null, Avatar.join({ ...Avatar.split(m.face), c: '' })), ln: 0, score: 0, before: 0, delta: 0, pick: null, n: 0, out: false, lives: playing && survival() && alive.length ? Math.min(...alive) : S.lives, last: now() };
        dirty = true; save(); Sound.pop(); refresh();
      }
      const was = online(p); p.last = now(); if (!was) { dirty = true; refresh(); }
      if (m.b !== boot) dirty = true;
      return;
    }
    if (m.t === 'look' && p && G.ph === 'lobby' && m.n > (p.ln || 0)) { const l = claim(p, m.look); p.last = now(); if (l) { p.face = l; p.ln = m.n; Sound.pop(); } dirty = true; save(); refresh(); return; }
    if (m.t === 'pick' && p && G.ph === 'pick' && m.at === G.step && !p.out && G.cat.opts[m.i] !== undefined && m.n > (p.n || 0) && now() < G.endsAt + 700) {
      p.last = now(); if (p.pick !== null && !S.change) return;
      if (p.pick === null) Sound.pop(); p.pick = m.i; p.n = m.n; dirty = true; save(); refresh();
    }
  }
  function fromAdmin(id, m) {
    if (!G.admin || G.admin.id === id) { if (!adminOn()) { dirty = true; } const isNew = !G.admin; G.admin = { id, last: now() }; if (isNew) { save(); const d = document.getElementById('adminqr'); if (d.open) d.close(); toast('Admin phone connected.'); draw(); } }
    else { dirty = true; return; }
    if (m.b !== boot) dirty = true;
    if (m.t === 'kick') return kick(m.p);
    if (m.at !== G.step) return;
    if (m.t === 'pick') adminPick(m.i);
    if (m.t === 'next' && nextLabel()) next();
    if (m.t === 'skip') skip();
    if (m.t === 'end' && G.ph !== 'lobby') toLobby();
    if (m.t === 'cat' && G.ph === 'choose') { const c = cats.filter(c => c.on)[m.i]; if (c && c.name === m.name) setCategory(c); }
  }
  function broadcast() {
    dirty = false; lastSend = now();
    const t = theme(), done = ['reveal', 'scores', 'over'].includes(G.ph), P = all();
    const s = { b: boot, q: ++seq, k: G.step, ph: G.ph, rd: G.round, goal: goalText(S), sv: survival(), chg: S.change, hu: human(),
      cat: G.cat && { n: G.cat.name, o: G.cat.opts }, rem: G.ph === 'pick' ? Math.min(S.pickTime * 1000, Math.max(0, G.endsAt - now())) : 0, tot: S.pickTime * 1000,
      th: { bg: t.bg, ink: t.ink, panel: t.panel, accent: t.accent, decor: t.decor, tiles: t.tiles },
      pl: P.map(p => [p.id, p.name, p.face, atEnd() ? p.before : p.score, atEnd() ? p.was ?? p.lives : p.lives, p.out && !(atEnd() && p.outRound === G.round) ? 1 : 0, online(p) ? 1 : 0, p.ln || 0]), kk: G.banned.slice(-30) };
    if (G.ph === 'pick' || G.ph === 'tension') s.an = Object.fromEntries(P.filter(p => p.pick !== null).map(p => [p.id, p.n]));
    if (atEnd()) s.fin = 1;
    if (done && G.cat && atEnd()) s.rv = G.pick;
    else if (done && G.cat) { s.rv = G.pick; s.d = Object.fromEntries(P.map(p => [p.id, [p.pick, p.delta]])); }
    if (G.ph === 'over') { s.win = G.final; s.fp = Object.fromEntries(P.map(p => [p.id, finalPlace(p)])); }
    room.send('s', s);
    if (G.admin) room.send('x', { b: boot, q: seq, k: G.step, adm: G.admin.id, pick: G.pick, nx: nextLabel(), who: S.who, cats: G.ph === 'choose' ? cats.filter(c => c.on).map(c => [c.name, c.opts.join(', ')]) : null });
  }

  /* ---------- clock ---------- */
  let lastCount = 0;
  function tick() {
    const t = now();
    if (G.ph === 'pick') {
      const left = G.endsAt - t, need = inPlay().filter(online);
      if (S.early && need.length && need.every(p => p.pick !== null) && left > 600) { G.endsAt = t + 600; dirty = true; }
      const s = Math.ceil(left / 1000); if (s !== lastCount && s > 0 && s <= 5) Sound.count(); lastCount = s;
      if (left < -700) closePicks(); else paintTimer();
    } else if (G.ph === 'tension') { if (t - G.ten.at >= G.ten.dur) reveal(); else if (document.hidden && tension) tension(t - G.ten.at); }
    else if (G.endsAt && t >= G.endsAt && !document.querySelector('dialog[open]')) next();
    if (t - lastSend > (dirty ? 120 : 2000)) { broadcast(); refresh(); }
  }
  function paint() { if (G && G.ph === 'tension' && tension) tension(now() - G.ten.at); requestAnimationFrame(paint); }
  function paintTimer() { const el = $('.timer'); if (!el) return; const left = Math.min(S.pickTime * 1000, Math.max(0, G.endsAt - now())); el.firstElementChild.textContent = Math.ceil(left / 1000); el.classList.toggle('low', left < 5500); el.style.setProperty('--f', Math.min(1, left / (S.pickTime * 1000))); }
  const track = v => v === 'theme' ? theme().music || 'bounce' : v;
  function music() { Sound.volumes(muted ? 0 : S.music.vol, muted ? 0 : S.music.sfx); Sound.play(G.ph === 'award' ? 'none' : track(G.ph === 'tension' ? S.music.tension : G.ph === 'lobby' || G.ph === 'over' ? S.music.lobby : S.music.round)); }

  /* ---------- drawing ---------- */
  const chip = (p, extra = '', mood = '') => `<div class="chip ${extra}">${face(p.face, mood)}<span>${esc(p.name)}</span></div>`;
  const colors = () => tileColors(G.cat.opts, theme().tiles);
  const tiles = (inner = () => '', cls = () => '') => { const c = colors(); return `<div class="tiles n${c.length}">${G.cat.opts.map((o, i) => `<div class="tile${longWord(G.cat.opts)} ${cls(i)}" style="--i:${i};--t:${c[i]};--on:${inkOn(c[i])}"><b>${i + 1}</b><span>${esc(o)}</span>${inner(i)}</div>`).join('')}</div>`; };
  const ranked = (key = 'score') => all().slice().sort((a, b) => survival() ? (a.out - b.out) || (b.lives - a.lives) || (b.score - a.score) : b[key] - a[key]);
  // Last round's order, so the table can show who moved.
  const lastOrder = () => { if (!survival()) return ranked('before'); const was = p => p.was ?? p.lives, outBefore = p => p.out && p.outRound !== G.round; return ranked().sort((a, b) => outBefore(a) - outBefore(b) || was(b) - was(a)); };
  const placeOf = p => 1 + all().filter(q => survival() ? (p.out && !q.out) || (p.out === q.out && q.lives > p.lives) : q.score > p.score).length;
  const placeBefore = p => { const was = q => q.was ?? q.lives, gone = q => q.out && q.outRound !== G.round; return 1 + all().filter(q => survival() ? (gone(p) && !gone(q)) || (gone(p) === gone(q) && was(q) > was(p)) : q.before > p.before).length; };
  const LOBBY_NOTE = 'Pick a character, hat and glasses on your phone.';
  const views = {
    lobby: () => `<section class="lobby"><div class="joinbox"><h1>Scan to join</h1><div class="qrwrap">${QR.svg(playerUrl())}</div><p class="addr">or open <strong>${esc(site().replace(/^https?:\/\//, '').replace(/\/$/, ''))}</strong> and type</p><p class="code">${G.code}</p></div><div class="crowd"><h2 class="count"></h2><p class="tip">${LOBBY_NOTE}</p><div class="people"></div><div class="goal"><strong>${MODES[S.mode][0]}</strong><span>${esc(goalText(S))}</span></div><div class="row"><button class="btn main big" data-do="next">Start game</button>${human() ? `<button class="btn big" data-do="admin">${G.admin ? 'Change admin' : 'Connect admin phone'}</button>` : ''}</div><p class="adminline"></p></div></section>`,
    choose: () => `<section class="center"><h1>The admin is choosing a category</h1><div class="catlist">${cats.map((c, i) => c.on ? `<button class="btn small" data-do="cat" data-i="${i}">${esc(c.name)}</button>` : '').join('')}</div><button class="btn main" data-do="randomcat">Pick one at random</button></section>`,
    admin: () => `<section class="round"><h1 class="cat">${esc(G.cat.name)}</h1>${tiles()}<div class="under"><p class="say">The admin is making a secret pick</p><p class="hint">${G.admin && S.who === 'admin' ? '' : `Admin: press a key from 1 to ${G.cat.opts.length} on this keyboard. Your pick stays hidden.`}</p><button class="btn small" data-do="random">Let the computer pick</button></div></section>`,
    pick: () => `<section class="round"><h1 class="cat">${esc(G.cat.name)}</h1>${tiles()}<div class="under"><div class="timer"><b></b><i></i></div><div class="people small"></div></div></section>`,
    tension: () => `<section class="round"><h1 class="cat">What did ${who()} pick?</h1><div class="tense"></div></section>`,
    reveal: () => { if (G.final) return `<section class="round shown"><h1 class="cat">${human() ? 'The admin' : 'The computer'} picked ${esc(G.cat.opts[G.pick])}</h1>${tiles(() => '', i => i === G.pick ? 'picked' : 'other')}<p class="say">That was the last round. Who won? Time for the announcement.</p></section>`;
      const who = i => all().filter(p => p.pick === i), same = who(G.pick), none = all().filter(p => p.pick === null && !(p.out && p.outRound !== G.round));
      return `<section class="round shown"><h1 class="cat">${human() ? 'The admin' : 'The computer'} picked ${esc(G.cat.opts[G.pick])}</h1>${tiles(i => `<div class="who">${who(i).slice(0, 14).map(p => chip(p, '', i === G.pick ? 'sad' : 'happy')).join('')}${who(i).length > 14 ? `<em>+${who(i).length - 14}</em>` : ''}</div>`, i => i === G.pick ? 'picked' : 'other')}<p class="say">${same.length ? `${same.length === 1 ? esc(same[0].name) : `${same.length} players`} thought the same` : 'Nobody thought the same'}${none.length ? `. ${none.length === 1 ? esc(none[0].name) : none.length + ' players'} ran out of time` : ''}</p></section>`; },
    scores: () => { const r = ranked(), old = lastOrder(), top = Math.max(1, ...r.map(p => p.score)), max = 8;
      return `<section class="scores"><h1>${survival() ? 'Still standing' : 'Scores'}</h1><p class="say">${esc(goalText(S))}</p><ol>${r.slice(0, max).map((p, i) => { const up = placeBefore(p) - placeOf(p); return `<li class="${p.out ? 'gone' : ''}" style="--to:${i}"><span class="place">${placeOf(p)}</span>${face(p.face, i ? '' : 'happy')}<span class="nm">${esc(p.name)}${up > 0 && G.round > 1 ? `<small class="climb">up ${up}</small>` : ''}</span><i style="--w:${Math.max(0, p.score) / top}"></i>${!survival() && p.delta ? `<em class="${p.delta < 0 ? 'bad' : ''}">${p.delta > 0 ? '+' : ''}${p.delta}</em>` : ''}<b>${survival() ? (p.out ? 'Out' : `${p.lives} ${p.lives === 1 ? 'life' : 'lives'}`) : p.score}</b></li>`; }).join('')}</ol>${r.length > max ? `<p class="say">and ${r.length - max} more on their phones</p>` : ''}</section>`; },
    award: () => Award.stage(standings(), all()),
    over: () => { const top = standings(), seen = new Set(top.flatMap(g => g.people)); return Award.result(top, ranked().filter(p => !seen.has(p)).map(p => ({ ...p, place: finalPlace(p) })).sort((a, b) => a.place - b.place)); }
  };
  // Which screen change goes with which moment. Admin pick to player pick keeps the same tiles, so it only fades in.
  function wipeFor(from) {
    const ph = G.ph; if (!from || S.trans === 'off') return null;
    if (ph === 'reveal' || ph === 'over' || (ph === 'pick' && from === 'admin') || (ph === 'admin' && from === 'choose' && S.trans !== 'mix')) return null;
    return S.trans !== 'mix' ? S.trans : ph === 'tension' || ph === 'award' ? 'iris' : ph === 'scores' || ph === 'lobby' ? 'slide' : 'bars';
  }
  let onScreen = null;
  function draw() {
    tension = null; if (shown === G.step) return render(false);
    Stage.swap(wipeFor(onScreen), theme().tiles || TILES, () => render(true));
  }
  function render(fresh) {
    const from = onScreen; onScreen = G.ph; shown = G.step; tension = null;
    const mid = G.ph !== 'lobby', nx = nextLabel();
    stopAward?.(); stopAward = null;
    app.className = 'host ph-' + G.ph + (fresh && from && S.trans !== 'off' ? ' enter' : '') + (from === 'admin' && G.ph === 'pick' ? ' same' : '');
    app.innerHTML = `<header class="bar"><strong>${mid ? `Round ${G.round}${S.mode === 'rounds' || (S.mode === 'minus' && S.minusEnd === 'rounds') ? ` of ${Math.max(S.rounds, G.round)}` : ''}` : "Don't think the same as me"}</strong><span class="joincode">${mid ? `Join: <b>${G.code}</b>` : ''}</span><span class="net"></span><div class="tools">${mid ? '<button class="btn small" data-do="end">End game</button>' : '<button class="btn small" data-do="close">Close room</button>'}<button class="btn small" data-do="mute">${muted ? 'Sound on' : 'Mute'}</button><button class="btn small" data-do="full">Full screen</button><button class="btn small" data-do="settings">Settings</button></div></header><main>${views[G.ph]()}</main>${mid ? `<footer>${['admin', 'pick', 'choose'].includes(G.ph) ? '<button class="btn small" data-do="skip">Skip category</button>' : ''}${mid && human() ? `<button class="btn small" data-do="admin">Admin phone</button>` : ''}${nx ? `<button class="btn ${G.ph === 'pick' || G.ph === 'tension' ? 'small' : 'main'}" data-do="next">${nx}</button>` : ''}</footer>` : ''}`;
    if (G.ph === 'tension') { tension = Tension.mount($('.tense'), { ...G.ten, opts: G.cat.opts, colors: colors(), pick: G.pick }); tension(now() - G.ten.at); }
    if (G.ph === 'award') stopAward = Award.play(app, standings(), () => app.classList.add('lights'));
    if (G.ph === 'scores' && fresh && S.trans !== 'off') { const old = lastOrder(); Stage.table($('.scores ol'), ranked().slice(0, 8).map(p => ({ from: old.indexOf(p), before: p.before, score: p.score, count: !survival() }))); }
    refresh(); if (G.ph === 'pick') paintTimer();
  }
  const setHTML = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
  function refresh() {
    if (!app || shown !== G.step) return;
    setHTML($('.net'), live ? '' : 'Connecting to the internet relay');
    if (G.ph === 'lobby') {
      const P = all(); setHTML($('.count'), P.length ? `${P.length} ${P.length === 1 ? 'player' : 'players'} in` : 'Waiting for players');
      setHTML($('.people'), P.map(p => `<button class="chip${online(p) ? '' : ' off'}" data-do="kick" data-id="${p.id}" title="Remove ${esc(p.name)}">${face(p.face)}<span>${esc(p.name)}</span></button>`).join(''));
      setHTML($('.adminline'), S.who === 'computer' ? 'The computer makes a random secret pick each round.' : S.who === 'keys' && !G.admin ? 'The admin picks on this keyboard with keys 1 to 9.' : adminOn() ? 'Admin phone connected.' : G.admin ? 'Admin phone is asleep or offline.' : 'The admin gets a separate QR code.');
    }
    if (G.ph === 'pick') setHTML($('.people'), inPlay().map(p => chip(p, (p.pick !== null ? 'done' : '') + (online(p) ? '' : ' off'))).join(''));
  }
  function showAdmin() {
    const d = document.getElementById('adminqr');
    d.innerHTML = `<h2>Admin only</h2><p>This code shows the secret pick, so players should not scan it. It closes once the admin's phone connects.</p><div class="qrwrap">${QR.svg(adminUrl())}</div><div class="row middle"><a class="btn" href="${esc(adminUrl())}" target="_blank" rel="noopener">Open admin on this device</a><button class="btn main" data-close>Close</button></div>`;
    d.onclick = e => { if (e.target.closest('[data-close]')) d.close(); }; d.showModal();
  }
  const actions = {
    next: () => next(), skip: () => skip(), kick: b => arm(b.querySelector('span'), 'Remove?', () => kick(b.dataset.id)),
    random: () => adminPick(Math.floor(Math.random() * G.cat.opts.length)),
    cat: b => cats[b.dataset.i] && setCategory(cats[b.dataset.i]),
    randomcat: () => { const on = cats.filter(c => c.on); setCategory(on[Math.floor(Math.random() * on.length)]); },
    end: b => arm(b, 'End it?', toLobby),
    close: b => arm(b, 'Close for everyone?', () => { store.del('game'); location.hash = ''; location.reload(); }),
    mute: b => { muted = !muted; b.textContent = muted ? 'Sound on' : 'Mute'; music(); },
    full: () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); },
    settings: () => Settings.open(S, cats, G.ph !== 'lobby', () => { applyTheme(theme()); Sound.volumes(muted ? 0 : S.music.vol, muted ? 0 : S.music.sfx); dirty = true; }, () => { if (G.ph === 'lobby') all().forEach(p => p.lives = S.lives); music(); dirty = true; if (!human() && G.ph === 'admin') return adminPick(Math.floor(Math.random() * G.cat.opts.length)); if (!human() && G.ph === 'choose') return newCategory(); if (!['tension', 'award', 'over'].includes(G.ph)) draw(); }),
    async admin(b) { if (G.admin) return arm(b, 'Disconnect the current admin?', async () => { G.admin = null; G.secret = randomCode(12); await room.setSecret(G.code, G.secret); save(); dirty = true; draw(); showAdmin(); }); showAdmin(); }
  };
  async function start(el, saved) {
    app = el; S = loadSettings(); cats = loadCategories();
    G = saved || fresh(); ids = {};
    if (saved && G.ph === 'award') { G.ph = 'over'; G.step++; }
    if (saved) { all().forEach(p => p.last = 0); if (G.admin) G.admin.last = 0; if (G.ph === 'tension') G.ten.at = now(); if (G.ph === 'pick') G.endsAt = now() + S.pickTime * 1000; else if (G.endsAt) G.endsAt = now() + 5000; }
    history.replaceState(null, '', '#host'); save(); applyTheme(theme());
    room = await Room.open(G.code, G.secret, receive, n => { live = n; dirty = true; refresh(); });
    await Songs.load();
    app.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && shown === G.step && actions[b.dataset.do]) actions[b.dataset.do](b); });
    addEventListener('keydown', e => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return;
      const d = digit(e);
      if (d && G.ph === 'admin' && human() && shown === G.step) return adminPick(d - 1);
      if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('button,a,input') && shown === G.step && ['lobby', 'reveal', 'scores', 'over'].includes(G.ph)) { e.preventDefault(); next(); }
    });
    addEventListener('beforeunload', save);
    draw(); music(); setInterval(tick, 100); requestAnimationFrame(paint); stayAwake();
    if (/^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:') toast('Phones cannot open this address. Put the game on GitHub Pages first.', 9000);
  }
  return { start };
})();
