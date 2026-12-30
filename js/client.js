/* Phones and tablets: the player screen and the admin screen. */
const Client = (() => {
  let app, room, role, code, token, me, st = null, ax = null, live = 0, name = '', myFace = 0, joined = false, endsAt = 0, mine = null, pending = null, sig = '', buzzed = -1;
  const $ = q => app.querySelector(q), now = () => Date.now(), buzz = p => { try { navigator.vibrate?.(p); } catch {} };
  const my = () => st && st.pl.find(p => p[0] === me);
  // A new screen slides in. Redrawing the same screen (after a tap, say) does not.
  let lastShell = ''; const shell = (body, cls = '') => { const key = st ? st.b + '.' + st.k + '.' + joined + '.' + cls : body, fresh = key !== lastShell; lastShell = key; app.className = 'phone ' + cls + (fresh ? ' enter' : ''); app.innerHTML = body; };
  const wait = (title, text = '') => `<main class="center"><h1>${title}</h1>${text ? `<p class="say">${text}</p>` : ''}</main>`;

  function receive(chan, m) {
    if (chan === 's' && Array.isArray(m.pl)) {
      if (st && (m.b < st.b || (m.b === st.b && m.q <= st.q))) return;
      const newStep = !st || st.b !== m.b || st.k !== m.k; st = m;
      if (newStep) { mine = null; if (pending && pending.at !== m.k) pending = null; }
      endsAt = m.ph === 'pick' ? now() + m.rem : 0;
      applyTheme(m.th);
      if (mine && m.an && m.an[me] === mine.n) mine.ok = true;
      if (role === 'player' && joined && m.kk.includes(me)) { joined = false; localStorage.removeItem(slotKey); store.del('in.' + slotKey); return shell(wait('You were removed', 'The host took you out of this game.')); }
      if (role === 'player' && joined && !my()) hello();
      draw();
    }
    if (chan === 'x' && role === 'admin') { if (ax && (m.b < ax.b || (m.b === ax.b && m.q <= ax.q))) return; ax = m; draw(); }
  }
  const hello = () => role === 'admin' ? room.send('a', { t: 'hello', tok: token, b: st?.b }) : joined && room.send('h', { t: 'hi', tok: token, name, face: myFace, b: st?.b });
  // Buttons keep sending until the main screen moves on, so a lost message does not stall the game.
  function command(msg) { pending = { ...msg, tok: token, at: st.k, b: st.b }; room.send('a', pending); }
  function resend() {
    if (role === 'admin' && pending) room.send('a', pending);
    if (role === 'player' && want && st?.ph === 'lobby') sendLook();
    if (role === 'player' && mine && !mine.ok && st?.ph === 'pick') room.send('h', { t: 'pick', tok: token, at: st.k, i: mine.i, n: mine.n });
  }
  function choose(i) {
    if (!st || st.ph !== 'pick' || (mine && !st.chg)) return;
    mine = { i, n: now(), ok: false }; buzz(20); resend(); draw();
  }

  /* ---------- player ---------- */
  const tileButtons = (sel, dis) => { const c = tileColors(st.cat.o, st.th.tiles); return `<div class="tiles picks n${c.length}">${st.cat.o.map((o, i) => `<button class="tile${longWord(st.cat.o)} ${sel === i ? 'sel' : sel !== null && sel !== undefined ? 'other' : ''}" data-i="${i}" aria-pressed="${sel === i}" ${dis ? 'disabled' : ''} style="--i:${i};--t:${c[i]};--on:${inkOn(c[i])}"><b>${i + 1}</b><span>${esc(o)}</span></button>`).join('')}</div>`; };
  const top = p => `<header class="me">${face(p[2])}<strong>${esc(p[1])}</strong><span>${st.sv ? (p[5] ? 'Out' : `${p[4]} ${p[4] === 1 ? 'life' : 'lives'}`) : `${p[3]} points`}</span></header>`;
  const place = p => { const r = st.pl.filter(q => st.sv ? (!q[5] && p[5]) || (q[5] === p[5] && q[4] > p[4]) : q[3] > p[3]).length + 1, n = r % 100; return r + (n > 10 && n < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][r % 10] || 'th'); };
  function drawPlayer() {
    const p = my(); if (!p) return shell(wait('Joining', live ? 'Looking for the main screen.' : 'Connecting.'));
    if (st.ph === 'lobby') return drawLobby(p);
    const s = JSON.stringify([st.b, st.k, mine, p[3], p[4], p[5], p[1], !!st.an?.[me], st.th.bg]); if (s === sig) return; sig = s;
    const d = st.d?.[me], out = p[5];
    switch (st.ph) {
      case 'choose': return shell(top(p) + wait('Next category coming up'));
      case 'admin': return shell(`${top(p)}<main class="play"><h1>${esc(st.cat.n)}</h1><p class="say">${st.hu ? 'The admin is picking first' : 'Get ready'}</p>${tileButtons(null, true)}</main>`, 'locked');
      case 'pick': if (out) return shell(top(p) + wait("You're out", 'Stay and watch the others.'));
        { const an = st.an?.[me], sel = mine ? mine.i : null, locked = !st.chg && (mine || an);
          return shell(`${top(p)}<main class="play"><h1>${esc(st.cat.n)}</h1><div class="timer thin"><i></i></div><p class="say" role="status">${mine ? (mine.ok ? `Picked.${st.chg ? ' Tap another to change.' : ''}` : 'Sending your pick') : an ? `Your pick is in.${st.chg ? ' Tap to change it.' : ''}` : `Don't pick the same as the ${st.hu ? 'admin' : 'computer'}`}</p>${tileButtons(sel, locked)}</main>`); }
      case 'tension': { const had = st.an?.[me], i = lastPick(); if (buzzed !== st.k) { buzzed = st.k; buzz([80, 120, 80, 120, 80]); }
        const c = tileColors(st.cat.o, st.th.tiles); return shell(`${top(p)}<main class="center suspense"><h1>${out ? 'Who got caught?' : had ? 'Did you think the same?' : 'Out of time'}</h1>${had && i !== null ? `<div class="tile mine${longWord(st.cat.o)}" style="--t:${c[i]};--on:${inkOn(c[i])}"><span>${esc(st.cat.o[i])}</span></div>` : ''}<p class="say">Watch the main screen</p></main>`); }
      case 'reveal': if (st.fin) return shell(`<main class="center"><div class="bigface">${face(p[2])}</div><h1>It was ${esc(st.cat.o[st.rv])}</h1><p class="say">That was the last round. The winners will be announced on the main screen.</p></main>`);
        {
        const pick = esc(st.cat.o[st.rv]), had = d && d[0] !== null, same = had && d[0] === st.rv; if (buzzed !== st.k) { buzzed = st.k; buzz(same ? [300] : [40, 60, 40]); }
        if (out && !(d && d[1])) return shell(top(p) + wait(`It was ${pick}`));
        const gain = st.sv ? (d && d[1] < 0 ? (p[4] > 0 ? `One life lost, ${p[4]} left` : "That was your last life") : 'You keep your lives') : !d || !d[1] ? 'No points this round' : `${d[1] > 0 ? '+' : ''}${d[1]} points`;
        return shell(`<main class="center"><div class="bigface">${face(p[2], had && !same ? 'happy' : 'sad')}</div><h1>${same ? 'You thought the same' : had ? 'You thought different' : 'No pick this time'}</h1><p class="gain">${gain}</p><p class="say">It was ${pick}</p></main>`, had && !same ? 'good' : 'bad'); }
      case 'scores': { const up = climbed(p); return shell(`${top(p)}<main class="center"><p class="gain">${out ? '' : `${up > 0 ? `Up ${up} ${up === 1 ? 'place' : 'places'}` : up < 0 ? `Down ${-up} ${up === -1 ? 'place' : 'places'}` : ''}`}</p><h1 class="rank">${out ? "You're out" : `You're ${place(p)}`}</h1><p class="say">${esc(st.goal)}</p></main>`); }
      case 'award': if (buzzed !== st.k) { buzzed = st.k; buzz([60, 90, 60, 90, 60, 90, 60]); } return shell(`<main class="center suspense"><div class="bigface">${face(p[2])}</div><h1 class="pulse">Who won?</h1><p class="say">Watch the main screen</p></main>`, 'dim');
      case 'over': { const w = st.win?.includes(me); if (w && buzzed !== st.k) { buzzed = st.k; Decor.burst(); buzz([60, 60, 60, 60, 300]); } return shell(`<main class="center"><div class="bigface">${face(p[2], w ? 'happy' : '')}</div><h1>${w ? (st.win.length > 1 ? 'You tied for the win' : 'You win') : `You finished ${Award.nth(st.fp?.[me] || 1)}`}</h1><p class="say">${st.sv ? '' : p[3] + ' points'}</p></main>`, w ? 'good' : ''); }
    }
  }
  const climbed = p => { if (st.sv || st.rd < 2 || !st.d) return 0; const was = q => q[3] - (st.d[q[0]]?.[1] || 0), pos = f => st.pl.filter(q => f(q) > f(p)).length; return pos(was) - pos(q => q[3]); };

  /* ---------- picking a character ---------- */
  let want = null, tab = 'chars', cat = 0, find = '';
  const current = () => want ? want.look : my() ? String(my()[2]) : String(myFace), parts = () => Avatar.split(current());
  const holders = () => { const m = new Map(); st.pl.forEach(q => { const c = q[0] !== me && Avatar.split(q[2]).c; if (c) m.set(c, q[1]); }); return m; };
  const sendLook = () => room.send('h', { t: 'look', tok: token, look: want.look, n: want.n });
  function setLook(change) {
    const look = Avatar.join({ ...parts(), ...change }); if (look === current()) return;
    want = { look, n: Math.max(now(), (my()?.[7] || 0) + 1) }; buzz(15); sendLook(); syncLobby(true);
  }
  const optTile = (attr, val, art, label) => `<button class="opt" data-look="${attr}" data-v="${esc(val)}">${art}<span>${esc(label)}</span><small></small></button>`;
  function poolHTML() {
    const o = parts(), base = x => Avatar.join({ ...o, ...x });
    if (tab === 'h') return `<div class="opts">${optTile('h', '', face(base({ h: '' })), 'No hat')}${Object.entries(Avatar.HATS).map(([k, v]) => optTile('h', k, face(base({ h: k })), v[0])).join('')}</div>`;
    if (tab === 'g') return `<div class="opts">${optTile('g', '', face(base({ g: '' })), 'No glasses')}${Object.entries(Avatar.GLASSES).map(([k, v]) => optTile('g', k, face(base({ g: k })), v[0])).join('')}</div>`;
    const card = c => optTile('c', c.id, face('0~' + c.id), c.name), q = find.trim().toLowerCase();
    if (q) { const hit = Characters.all().filter(c => (c.name + ' ' + c.group).toLowerCase().includes(q)); return hit.length ? `<div class="opts">${hit.slice(0, 60).map(card).join('')}</div>` : '<p class="say">No character by that name.</p>'; }
    if (cat < 0) return `<div class="opts"><button class="opt" data-look="f" data-v="new">${face(randomFace())}<span>Surprise me</span><small></small></button>${Array.from({ length: 11 }, (_, i) => (i * 1381 + 72) % 4096).map(f => optTile('f', f, face(f), 'Simple face')).join('')}</div>`;
    return Characters.list[cat].groups.map(g => `<h3>${esc(g.name)}</h3><div class="opts">${g.items.map(card).join('')}</div>`).join('');
  }
  function drawLobby(p) {
    const key = 'lobby' + st.b + '.' + st.k + p[1];
    if (sig !== key) {
      sig = key;
      shell(`<main class="lobbyp"><div class="you"><div class="bigface"></div><div><h1>${esc(p[1])}</h1><p class="as" role="status"></p><button class="btn small" data-do="leave">Leave game</button></div></div>
        <div class="tabs" role="group" aria-label="Change">${[['chars', 'Character'], ['h', 'Hat'], ['g', 'Glasses']].map(([k, t]) => `<button class="btn small" data-tab="${k}">${t}</button>`).join('')}</div>
        <div class="finder"><input id="find" type="search" placeholder="Search characters" aria-label="Search characters" autocomplete="off" value="${esc(find)}"><div class="catbar">${[['-1', 'Simple faces'], ...Characters.list.map((c, i) => [i, c.name])].map(([i, n]) => `<button data-cat="${i}">${esc(n)}</button>`).join('')}</div></div>
        <div class="pool"></div></main>`);
      $('#find').oninput = e => { find = e.target.value; drawPool(); }; drawPool();
    }
    syncLobby();
  }
  function drawPool() {
    const el = $('.pool'); if (!el) return; el.innerHTML = poolHTML(); $('.finder').hidden = tab !== 'chars';
    app.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab)); app.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', !find.trim() && +b.dataset.cat === cat)); syncLobby();
  }
  // Marks what is chosen and what other players already took, without moving the list.
  function syncLobby(popped) {
    const p = my(); if (!p || !$('.pool')) return; const taken = holders();
    if (want && ((p[7] || 0) >= want.n || String(p[2]) === want.look)) want = null;
    if (want) { const c = Avatar.split(want.look).c; if (c && taken.has(c)) { toast(`${taken.get(c)} already has that character.`); want = null; } }
    const look = current(), o = Avatar.split(look), big = $('.bigface');
    if (big._l !== look) { big._l = look; big.innerHTML = face(look, 'happy'); if (popped) { big.style.animation = 'none'; big.offsetWidth; big.style.animation = ''; } }
    $('.as').textContent = o.c ? Characters.get(o.c).name : 'Simple face';
    if (!want) { myFace = look; store.set('profile', { name, face: look }); }
    app.querySelectorAll('.opt').forEach(b => {
      const k = b.dataset.look, v = b.dataset.v, on = k === 'f' ? !o.c && v === String(o.f) : o[k] === v, who = k === 'c' && taken.get(v);
      b.setAttribute('aria-pressed', on); b.disabled = !!who; const s = who ? `Taken by ${who}` : ''; if (b.lastChild.textContent !== s) b.lastChild.textContent = s;
    });
  }
  let kept = null; const lastPick = () => kept && kept.k === st.k - 1 ? kept.i : null;

  /* ---------- admin ---------- */
  function drawAdmin() {
    if (!st || !ax) return shell(wait('Connecting', live ? 'Looking for the main screen.' : ''));
    if (ax.adm !== me) return shell(wait('There is already an admin', 'To take over, tap Admin phone on the main screen and scan the new code.'));
    if (ax.k !== st.k) return;
    const s = JSON.stringify([st.b, st.k, pending, ax.pick, st.pl, st.an, st.th.bg]); if (s === sig) return; sig = s;
    const n = st.pl.filter(p => !p[5]).length, busy = pending ? 'disabled' : '', open = $('details')?.open, y = scrollY;
    const go = ax.nx ? `<button class="btn main big wide" data-do="next" ${busy || (st.ph === 'lobby' && !n) ? 'disabled' : ''}>${ax.nx}</button>` : '';
    const people = `<details ${open ? 'open' : ''}><summary>Players (${st.pl.length})</summary><ul class="plain">${st.pl.map(p => `<li>${face(p[2])}<span>${esc(p[1])}${p[6] ? '' : ' (offline)'}</span><button class="btn small" data-do="kick" data-id="${p[0]}">Remove</button></li>`).join('')}</ul></details>`;
    const c = st.cat && tileColors(st.cat.o, st.th.tiles), chosen = st.cat && ax.pick !== null ? `<div class="tile mine${longWord(st.cat.o)}" style="--t:${c[ax.pick]};--on:${inkOn(c[ax.pick])}"><span>${esc(st.cat.o[ax.pick])}</span></div>` : '';
    const body = {
      lobby: () => `<h1>You're the admin</h1><p class="say">${n ? `${n} ${n === 1 ? 'player is' : 'players are'} in. Start when everyone has joined.` : 'Waiting for players to join.'}</p>`,
      choose: () => `<h1>Choose a category</h1><ul class="plain choose">${(ax.cats || []).map(([a, b], i) => `<li><button data-do="cat" data-i="${i}" data-name="${esc(a)}" ${busy}><strong>${esc(a)}</strong><small>${esc(b)}</small></button></li>`).join('')}</ul>`,
      admin: () => `<h1>${esc(st.cat.n)}</h1><p class="say">Make your secret pick. Hide your phone.</p>${tileButtons(pending?.t === 'pick' ? pending.i : null, !!pending)}`,
      pick: () => `<h1>${Object.keys(st.an || {}).length} of ${n} have picked</h1><p class="say">${ax.who === 'admin' ? 'Your secret pick' : "The computer's pick"}</p>${chosen}`,
      tension: () => `<h1>Here it comes</h1>${chosen}`, reveal: () => `<h1>Revealed</h1>${chosen}`,
      scores: () => `<h1>Scores are up</h1>`, award: () => `<h1>Announcing the winners</h1>`, over: () => `<h1>Game over</h1>`
    }[st.ph]();
    shell(`<header class="me"><strong>Admin</strong><span>${st.ph === 'lobby' ? 'Room ' + code : 'Round ' + st.rd}</span></header><main class="play">${body}${go}${['admin', 'pick', 'choose'].includes(st.ph) ? `<button class="btn wide" data-do="skip" ${busy}>Skip category</button>` : ''}${people}${st.ph !== 'lobby' ? '<button class="btn small" data-do="end">End game</button>' : ''}</main>`);
    scrollTo(0, y);
  }
  const draw = () => role === 'admin' ? drawAdmin() : joined ? drawPlayer() : null;

  /* ---------- joining ---------- */
  let slotKey = '';
  // Each open tab gets its own identity, and a reopened tab gets its old one back.
  async function identity(kind) {
    let slot = 0;
    if (navigator.locks) while (slot < 9 && !await new Promise(ok => navigator.locks.request(`dtsam.${kind}.${code}.${slot}`, { ifAvailable: true }, l => { ok(!!l); return l ? new Promise(() => {}) : undefined; }))) slot++;
    slotKey = `dtsam.${kind}.${code}.${slot}`; let t = null; try { t = localStorage.getItem(slotKey); } catch {}
    if (!t) { t = randomCode(20); try { localStorage.setItem(slotKey, t); } catch {} }
    return t;
  }
  function form() {
    const old = store.get('profile') || {}; myFace = old.face ?? randomFace(); lastShell = '';
    shell(`<main class="center"><form class="join"><button type="button" class="bigface" data-do="face" aria-label="Change your face">${face(myFace)}</button><p>Tap the face for a new one. You can pick a character, hat and glasses next.</p><label for="nm">Your name</label><input id="nm" maxlength="14" autocomplete="nickname" autocapitalize="words" required value="${esc(old.name || '')}"><button class="btn main big wide">Join room ${esc(code)}</button></form></main>`);
    $('form').onsubmit = e => { e.preventDefault(); name = cleanText($('#nm').value, 14); if (!name) return $('#nm').focus(); store.set('profile', { name, face: myFace }); joined = true; store.set('in.' + slotKey, 1); hello(); stayAwake(); sig = ''; drawPlayer(); lostCheck(); };
  }
  function lostCheck() { setTimeout(() => { if (joined && !my()) { sig = ''; shell(wait("Can't reach the main screen", `Check that room ${esc(code)} is still open there and that this phone is online. Trying again.`)); lostCheck(); } }, 9000); }

  async function start(el, r, c, secret) {
    app = el; role = r; code = c; shell(wait('Connecting'));
    token = await identity(role); me = await publicId(token);
    room = await Room.open(code, secret, receive, n => { live = n; if (n) hello(); draw(); });
    app.addEventListener('click', e => {
      const pick = e.target.closest('[data-look]'), tb = e.target.closest('[data-tab]'), ct = e.target.closest('[data-cat]');
      if (pick) { const { look, v } = pick.dataset; if (look === 'f') setLook({ c: '', f: v === 'new' ? randomFace() : +v }); else setLook({ [look]: v }); return; }
      if (tb) { tab = tb.dataset.tab; return drawPool(); } if (ct) { cat = +ct.dataset.cat; find = ''; $('#find').value = ''; return drawPool(); }
      const t = e.target.closest('.picks .tile'); if (t && !t.disabled) return role === 'admin' ? (command({ t: 'pick', i: +t.dataset.i }), sig = '', draw()) : (choose(+t.dataset.i), kept = { k: st.k, i: +t.dataset.i });
      const b = e.target.closest('[data-do]'); if (!b) return; const d = b.dataset;
      if (d.do === 'face') { myFace = randomFace(); b.innerHTML = face(myFace); b.animate?.([{ transform: 'scale(.7) rotate(-12deg)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.6,.5,1)' }); }
      if (d.do === 'leave') arm(b, 'Leave?', () => { joined = false; store.del('in.' + slotKey); room.send('h', { t: 'bye', tok: token }); shell(wait('You left the game', 'Scan the code again to come back.')); });
      if (d.do === 'next' || d.do === 'skip') { command({ t: d.do }); draw(); }
      if (d.do === 'cat') { command({ t: 'cat', i: +d.i, name: d.name }); draw(); }
      if (d.do === 'kick') arm(b, 'Sure?', () => room.send('a', { t: 'kick', tok: token, p: d.id, b: st.b }));
      if (d.do === 'end') arm(b, 'End it for everyone?', () => command({ t: 'end' }));
    });
    // Laptops and iPads with a keyboard can pick with 1 to 9 too.
    addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target.matches?.('input')) return; const d = digit(e); if (d) app.querySelectorAll('.picks .tile')[d - 1]?.click(); });
    setInterval(() => { if (!document.hidden) hello(); }, 5000);
    setInterval(resend, 1500);
    setInterval(() => { const el = $('.timer'); if (el && endsAt) { const f = (endsAt - now()) / st.tot; el.style.setProperty('--f', Math.max(0, Math.min(1, f))); el.classList.toggle('low', endsAt - now() < 5500); } }, 100);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { hello(); setTimeout(hello, 1500); } });
    if (role === 'admin') { hello(); stayAwake(); draw(); }
    else { const old = store.get('profile'); if (old && store.get('in.' + slotKey)) { name = old.name; myFace = old.face ?? randomFace(); joined = true; hello(); drawPlayer(); lostCheck(); stayAwake(); } else form(); }
  }
  return { start };
})();
