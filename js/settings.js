/* Settings window on the main screen. Everything is saved in this browser. */
const DEFAULTS = {
  mode: 'race', target: 1000, rounds: 10, points: 100, penalty: 50, minusEnd: 'rounds', allowNeg: true, lives: 3, tie: false,
  who: 'admin', order: 'shuffle', pickTime: 15, early: true, change: true, advance: 'tap', advSec: 6,
  anim: { type: 'random', dur: 8, fast: 90, slow: 800 },
  trans: 'mix', theme: 'party', custom: { bg: '#264653', panel: '#1B343E', accent: '#E9C46A', decor: 'confetti' },
  music: { lobby: 'theme', round: 'theme', tension: 'suspense', vol: .5, sfx: .8 }
};
const MODES = {
  race: ['Race to a score', 'First to reach the target score wins.'],
  rounds: ['Category challenge', 'Play a set number of categories. Highest score wins.'],
  minus: ['Minus points', 'Match the admin and you lose points.'],
  survival: ['Survival', 'Match the admin or miss the timer and you lose a life. Last one left wins.']
};
const store = { get(k) { try { return JSON.parse(localStorage.getItem('dtsam.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('dtsam.' + k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem('dtsam.' + k); } catch {} } };
function loadSettings() {
  const merge = (d, s) => { const o = {}; for (const k in d) o[k] = d[k] && typeof d[k] === 'object' ? merge(d[k], (s && s[k]) || {}) : s && typeof s[k] === typeof d[k] ? s[k] : d[k]; return o; };
  return merge(DEFAULTS, store.get('settings') || {});
}
const loadCategories = () => { const c = store.get('categories'); return Array.isArray(c) && c.length ? c : parseCategories(DEFAULT_CATEGORIES).good; };
const goalText = S => ({ race: `First to ${S.target} points wins`, rounds: `${S.rounds} categories, highest score wins`, minus: `Same as the admin costs ${S.penalty} points. ${S.minusEnd === 'race' ? `First to ${S.target} wins` : `${S.rounds} categories`}`, survival: `${S.lives} ${S.lives === 1 ? 'life' : 'lives'} each, last one left wins` })[S.mode];

const Settings = (() => {
  let S, cats, changed, dlg, tab = 'mode', editing = null, stopPreview = null, locked = false, note = '';
  const TABS = { mode: 'Game mode', time: 'Timing', anim: 'Reveal', look: 'Theme', sound: 'Music', cats: 'Categories' };
  const get = p => p.split('.').reduce((o, k) => o[k], S);
  const put = (p, v) => { const k = p.split('.'), last = k.pop(); k.reduce((o, x) => o[x], S)[last] = v; };
  const range = (label, p, min, max, step, unit = '', scale = 1) => `<label class="field"><span>${label}</span><output>${Math.round(get(p) * scale * 100) / 100}${unit}</output><input type="range" data-p="${p}" data-unit="${unit}" data-scale="${scale}" min="${min}" max="${max}" step="${step}" value="${get(p)}"></label>`;
  const choose = (label, p, opts) => `<fieldset class="field"><legend>${label}</legend><div class="seg">${opts.map(([v, t]) => `<label><input type="radio" name="${p}" data-p="${p}" value="${v}" ${get(p) === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  const toggle = (label, p) => `<label class="field check"><input type="checkbox" data-p="${p}" ${get(p) ? 'checked' : ''}><span>${label}</span></label>`;
  const big = (p, opts) => `<div class="cards">${opts.map(([v, t, d, x = '']) => `<label class="card"><input type="radio" name="${p}" data-p="${p}" value="${v}" ${get(p) === v ? 'checked' : ''}><span>${x}<strong>${t}</strong>${d ? `<small>${d}</small>` : ''}</span></label>`).join('')}</div>`;
  const drop = (label, p, opts) => `<label class="field"><span>${label}</span><select data-p="${p}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${get(p) === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const views = {
    mode: () => (locked ? '<p class="note">A game is running. End it to change the mode.</p>' : '') + `<fieldset class="plainset" ${locked ? 'disabled' : ''}>` + big('mode', Object.entries(MODES).map(([k, [t, d]]) => [k, t, d])) +
      (S.mode === 'minus' ? choose('Game ends', 'minusEnd', [['rounds', 'After a number of categories'], ['race', 'At a target score']]) : '') + '</fieldset>' +
      (S.mode === 'race' || (S.mode === 'minus' && S.minusEnd === 'race') ? range('Target score', 'target', 200, 5000, 100) : '') +
      (S.mode === 'rounds' || (S.mode === 'minus' && S.minusEnd === 'rounds') ? range('Number of categories', 'rounds', 1, 40, 1) : '') +
      (S.mode === 'survival' ? range('Lives', 'lives', 1, 10, 1) : range('Points for a different pick', 'points', 10, 500, 10)) +
      (S.mode === 'minus' ? range('Points lost for the same pick', 'penalty', 10, 500, 10) + toggle('Scores can go below zero', 'allowNeg') : '') +
      (S.mode !== 'survival' ? toggle('Keep playing until a tie for first is broken', 'tie') : '') +
      choose('Who makes the secret pick', 'who', [['admin', 'Admin on a phone'], ['keys', 'Admin on this computer (keys 1 to 9)'], ['computer', 'Random, no admin']]),
    time: () => range('Time to pick', 'pickTime', 5, 90, 1, ' s') + toggle('Stop the timer once everyone has picked', 'early') + toggle('Players can change their pick before time runs out', 'change') +
      choose('Next step after a reveal', 'advance', [['tap', 'When the admin or host taps'], ['auto', 'Automatic']]) + (S.advance === 'auto' ? range('Time on each result screen', 'advSec', 3, 20, 1, ' s') : ''),
    anim: () => big('anim.type', [['random', 'Surprise me', 'A different animation each round.'], ...Object.entries(TENSION).map(([k, t]) => [k, t.name, t.about])]) +
      range('Duration', 'anim.dur', 3, 30, 1, ' s') + range('Starting speed (lower is faster)', 'anim.fast', 60, 500, 10, ' s per answer', .001) + range('Ending speed (higher is slower and more tense)', 'anim.slow', 200, 2000, 50, ' s per answer', .001) +
      drop('Screen transitions', 'trans', Object.entries(TRANSITIONS)) + '<div class="previewbar"><button type="button" class="btn" data-do="preview">Preview the reveal</button></div><div class="preview"></div>',
    look: () => { const sw = ([k, t]) => [k, t.name, '', `<i class="sw" style="background:${t.bg}"><i style="background:${t.panel}"></i><i style="background:${t.accent}"></i></i>`], all = Object.entries(THEMES);
      return `<h3>Colors</h3>${big('theme', [...all.filter(([, t]) => !t.holiday).map(sw), sw(['custom', getTheme('custom', S.custom)])])}` +
        (S.theme === 'custom' ? `<div class="row">${[['bg', 'Background'], ['panel', 'Panels'], ['accent', 'Buttons']].map(([k, t]) => `<label class="color"><input type="color" data-p="custom.${k}" value="${S.custom[k]}">${t}</label>`).join('')}</div>` + drop('Decorations', 'custom.decor', Object.entries(DECOR)) : '') +
        `<h3>Holidays</h3>${big('theme', all.filter(([, t]) => t.holiday).map(sw))}`; },
    sound: () => { const list = [['none', 'No music'], ...Object.entries(TRACKS).map(([k, t]) => [k, t.name]), ...Songs.list().map(s => [s.id, s.name])], withTheme = [['theme', 'Match the theme'], ...list];
      return range('Music volume', 'music.vol', 0, 1, .05, '%', 100) + range('Sound effects volume', 'music.sfx', 0, 1, .05, '%', 100) + drop('Lobby music', 'music.lobby', withTheme) + drop('Music during rounds', 'music.round', withTheme) + drop('Music before the reveal', 'music.tension', list) +
        `<h3>Your music</h3><p>Added songs stay in this browser. Only the main screen plays them.</p><label class="btn file">Add a song<input type="file" accept="audio/*" data-do="song" multiple></label><ul class="plain">${Songs.list().map(s => `<li><span>${esc(s.name)}</span><button type="button" class="btn small" data-do="listen" data-id="${esc(s.id)}">Play</button>${s.mine ? `<button type="button" class="btn small" data-do="unsong" data-id="${esc(s.id)}">Remove</button>` : ''}</li>`).join('')}</ul>`; },
    cats: () => editing === 'bulk' ? `<h3>Edit as text</h3><p>One category per line: <code>Name: option, option, option</code>. Start a line with # to turn it off. Copy this text to back it up or share it.</p><textarea rows="14" spellcheck="false">${esc(categoriesToText(cats))}</textarea><div class="row"><button type="button" class="btn main" data-do="savebulk">Save all</button><button type="button" class="btn" data-do="cancel">Cancel</button></div>`
      : editing !== null ? form(editing)
      : `<div class="row"><button type="button" class="btn main" data-do="new">Add a category</button><button type="button" class="btn" data-do="bulk">Edit as text</button><button type="button" class="btn" data-do="reset">Restore the originals</button></div>` +
        choose('Category order', 'order', [['shuffle', 'Shuffled'], ['list', 'In this order'], ['choose', 'Admin chooses']]) +
        `<p>${cats.filter(c => c.on).length} of ${cats.length} categories are on.</p><ul class="plain cats">${cats.map((c, i) => `<li><label class="check"><input type="checkbox" data-cat="${i}" ${c.on ? 'checked' : ''} aria-label="Use ${esc(c.name)}"></label><span><strong>${esc(c.name)}</strong><small>${esc(c.opts.join(', '))}</small></span><button type="button" class="btn small" data-do="edit" data-i="${i}">Edit</button><button type="button" class="btn small" data-do="del" data-i="${i}">Delete</button></li>`).join('')}</ul>`
  };
  function form(e) {
    return `<h3>${e.i < 0 ? 'New category' : 'Edit category'}</h3><label class="field"><span>Category</span><input type="text" id="cname" maxlength="${LIMITS.name}" value="${esc(e.name)}" placeholder="Primary colors"></label><p>Options (${LIMITS.minOpts} to ${LIMITS.maxOpts})</p><div class="opts">${e.opts.map((o, k) => `<div class="row"><input type="text" class="copt" maxlength="${LIMITS.opt}" value="${esc(o)}" aria-label="Option ${k + 1}">${e.opts.length > LIMITS.minOpts ? `<button type="button" class="btn small" data-do="lessopt" data-i="${k}">Remove</button>` : ''}</div>`).join('')}</div>` +
      `<div class="row">${e.opts.length < LIMITS.maxOpts ? '<button type="button" class="btn" data-do="moreopt">Add an option</button>' : ''}</div><div class="row"><button type="button" class="btn main" data-do="savecat">Save category</button><button type="button" class="btn" data-do="cancel">Cancel</button></div>`;
  }
  const readForm = () => { editing.name = dlg.querySelector('#cname').value; editing.opts = [...dlg.querySelectorAll('.copt')].map(x => x.value); };
  function endPreview() { if (stopPreview) stopPreview(); stopPreview = null; }
  function draw(keep) {
    endPreview(); const at = keep ? dlg.querySelector('.body')?.scrollTop : 0;
    dlg.innerHTML = `<header><h2>Settings</h2><button type="button" class="btn main" data-do="close">Done</button></header><nav>${Object.entries(TABS).map(([k, t]) => `<button type="button" data-tab="${k}" ${k === tab ? 'aria-current="true"' : ''}>${t}</button>`).join('')}</nav><div class="body">${note ? `<p class="note" role="alert">${esc(note)}</p>` : ''}${views[tab]()}</div>`;
    note = ''; dlg.querySelector('.body').scrollTop = at || 0;
  }
  const save = () => { store.set('settings', S); changed(); };
  const saveCats = () => { store.set('categories', cats); changed(); };
  function preview() {
    endPreview(); const el = dlg.querySelector('.preview'), a = S.anim, t = getTheme(S.theme, S.custom), opts = ['Red', 'Yellow', 'Blue', 'Green'], types = Object.keys(TENSION), pick = Math.floor(Math.random() * 4);
    const up = Tension.mount(el, { type: a.type === 'random' ? types[Math.floor(Math.random() * types.length)] : a.type, opts, colors: tileColors(opts, t.tiles), pick, dur: a.dur * 1000, fast: a.fast, slow: a.slow, seed: randomFace() });
    const t0 = performance.now(); let raf; el.scrollIntoView({ block: 'nearest' });
    const loop = () => { const x = performance.now() - t0; up(x); if (x < a.dur * 1000) raf = requestAnimationFrame(loop); else Sound.pop(); }; loop();
    stopPreview = () => { cancelAnimationFrame(raf); el.innerHTML = ''; };
  }
  function onInput(e) {
    const el = e.target, p = el.dataset.p;
    if (el.dataset.cat) { cats[el.dataset.cat].on = el.checked; saveCats(); return draw(true); }
    if (!p) return;
    const v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
    put(p, v); save();
    if (el.type === 'range') el.previousElementSibling.textContent = Math.round(v * el.dataset.scale * 100) / 100 + el.dataset.unit;
    else if (el.type === 'color') { if (e.type === 'change') draw(true); }
    else if (el.type === 'radio' && p !== 'anim.type') { draw(true); [...dlg.querySelectorAll(`[data-p="${p}"]`)].find(x => x.checked)?.focus(); }
    if (p.startsWith('music.') && el.tagName === 'SELECT') Sound.play(v === 'theme' ? getTheme(S.theme, S.custom).music || 'bounce' : v);
  }
  async function onClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab; editing = null; draw(); dlg.querySelector('[aria-current]').focus(); return; }
    const d = b.dataset, i = +d.i;
    switch (d.do) {
      case 'close': return dlg.close();
      case 'preview': return preview();
      case 'listen': return Sound.play(d.id);
      case 'unsong': await Songs.remove(d.id); for (const k of ['lobby', 'round', 'tension']) if (S.music[k] === d.id) S.music[k] = DEFAULTS.music[k]; if (Sound.now() === d.id) Sound.play('none'); save(); return draw(true);
      case 'new': editing = { i: -1, name: '', opts: ['', '', ''] }; draw(); return dlg.querySelector('#cname').focus();
      case 'edit': editing = { i, name: cats[i].name, opts: [...cats[i].opts] }; return draw();
      case 'del': return arm(b, 'Delete?', () => { cats.splice(i, 1); saveCats(); draw(true); });
      case 'reset': return arm(b, 'Replace your list?', () => { cats.splice(0, cats.length, ...parseCategories(DEFAULT_CATEGORIES).good); saveCats(); draw(); });
      case 'moreopt': readForm(); editing.opts.push(''); draw(true); return [...dlg.querySelectorAll('.copt')].pop().focus();
      case 'lessopt': readForm(); editing.opts.splice(i, 1); return draw(true);
      case 'bulk': editing = 'bulk'; return draw();
      case 'cancel': editing = null; return draw();
      case 'savecat': {
        readForm(); const name = cleanText(editing.name, LIMITS.name), opts = [...new Set(editing.opts.map(o => cleanText(o, LIMITS.opt)).filter(Boolean))];
        if (!name || opts.length < LIMITS.minOpts) { note = !name ? 'Give the category a name.' : 'Add at least two different options.'; return draw(); }
        const c = { name, opts, on: editing.i < 0 ? true : cats[editing.i].on }; editing.i < 0 ? cats.unshift(c) : cats[editing.i] = c; editing = null; saveCats(); return draw();
      }
      case 'savebulk': {
        const text = dlg.querySelector('textarea').value, r = parseCategories(text);
        if (r.bad.length || !r.good.length) { note = r.bad.length ? `Check line ${r.bad.slice(0, 6).join(', ')}. Each needs a name, a colon and 2 to 9 options.` : 'Add at least one category.'; draw(); dlg.querySelector('textarea').value = text; return; }
        cats.splice(0, cats.length, ...r.good); editing = null; saveCats(); return draw();
      }
    }
  }
  return {
    open(s, c, inGame, onChange, onClose) {
      S = s; cats = c; changed = onChange; editing = null; locked = inGame;
      dlg = document.getElementById('settings'); dlg.oninput = onInput; dlg.onclick = onClick;
      dlg.onchange = async e => {
        if (e.target.type === 'color') return onInput(e);
        if (e.target.dataset.do !== 'song') return;
        try { for (const f of e.target.files) { if (!f.type.startsWith('audio/')) { note = `${f.name} is not an audio file.`; continue; } S.music.lobby = await Songs.add(f); note = 'Song added and set as the lobby music. Pick where else to use it above.'; } save(); } catch { note = 'This browser could not save that song. Try a smaller file.'; }
        draw(); Sound.play(S.music.lobby === 'theme' ? 'bounce' : S.music.lobby);
      };
      dlg.onclose = () => { endPreview(); onClose(); };
      draw(); dlg.showModal();
    }
  };
})();
// Buttons that do something final ask for a second tap.
function arm(b, label, fn) { if (b.dataset.armed) return fn(); const old = b.textContent; b.dataset.armed = 1; b.textContent = label; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = old; } }, 3000); }
