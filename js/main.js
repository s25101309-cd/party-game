/* Start page and routing: #join=CODE for players, #admin=CODE-SECRET for the admin, #host for the main screen. */
// Number keys 1 to 9, from the top row or the number pad, on any keyboard layout.
const digit = e => { const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || ''); return m && !(e.shiftKey && e.code.startsWith('Numpad')) ? +m[1] : /^[1-9]$/.test(e.key) ? +e.key : 0; };
let toastTimer;
function toast(text, ms = 4000) { const el = document.getElementById('toast'); el.textContent = text; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), ms); }
async function stayAwake() {
  const ask = () => navigator.wakeLock?.request('screen').catch(() => {});
  ask(); document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
}
function home(app) {
  const saved = store.get('game'), canResume = saved && saved.code && now24(saved);
  applyTheme(getTheme(loadSettings().theme, loadSettings().custom)); app.className = 'home';
  app.innerHTML = `<main><div class="pitch"><h1>Don't think the same as me</h1><p>The admin picks an answer in secret. Pick a different one to score.</p><div class="row"><button class="btn main big" id="new">Host on this screen</button>${canResume ? `<button class="btn big" id="resume">Reopen room ${esc(saved.code)}</button>` : ''}</div><form id="join"><label for="code">Joining on a phone? Type the room code</label><div class="row"><input id="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" required><button class="btn">Join</button></div></form></div><div class="demo" aria-hidden="true"></div></main>`;
  app.querySelector('#new').onclick = () => { Sound.wake(); begin(app, null); };
  if (canResume) app.querySelector('#resume').onclick = () => { Sound.wake(); begin(app, saved); };
  app.querySelector('#join').onsubmit = e => { e.preventDefault(); const c = app.querySelector('#code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) return toast('The code has 5 letters and numbers.'); location.hash = 'join=' + c; };
  demo(app.querySelector('.demo'));
}
const now24 = g => Date.now() - (g.made || 0) < 864e5;
// The start page plays a tiny round over and over to show the rule.
function demo(el) {
  const opts = ['Red', 'Yellow', 'Blue'], c = tileColors(opts), seeds = [72, 3, 1564, 645]; let r = 0;
  const round = () => {
    if (!el.isConnected) return;
    const a = r++ % 3, picks = [1, 2, 0].map(i => (i + (r % 2)) % 3);
    const show = open => { el.innerHTML = `<div class="boss"><div class="thought" style="--t:${open ? c[a] : 'var(--panel)'};--on:${open ? inkOn(c[a]) : 'var(--panel-ink)'}">${open ? opts[a] : '?'}</div>${face(seeds[0])}<span>Admin</span></div><div class="trio">${picks.map((p, i) => `<div><b style="--t:${c[p]};--on:${inkOn(c[p])}">${opts[p]}</b>${face(seeds[i + 1], open ? (p === a ? 'sad' : 'happy') : '')}<span>${open ? (p === a ? '0' : '+100') : '&nbsp;'}</span></div>`).join('')}</div>`; };
    show(reducedMotion()); if (reducedMotion()) return; setTimeout(() => el.isConnected && show(true), 1700); setTimeout(round, 4600);
  };
  round();
}
const begin = (app, saved) => Host.start(app, saved);
(() => {
  const app = document.getElementById('app'); Decor.init(document.getElementById('decor'));
  addEventListener('hashchange', () => { if (location.hash !== '#host') location.reload(); });
  if (!window.crypto?.subtle) { app.className = 'phone'; app.innerHTML = '<main class="center"><h1>Open this page over https</h1><p class="say">The address has to start with https:// for the game to connect.</p></main>'; return; }
  const h = decodeURIComponent(location.hash.slice(1)), j = /^join=([A-Z0-9]{5})$/i.exec(h), a = /^admin=([A-Z0-9]{5})-([A-Z0-9]{12})$/i.exec(h);
  if (j) return Client.start(app, 'player', j[1].toUpperCase());
  if (a) return Client.start(app, 'admin', a[1].toUpperCase(), a[2].toUpperCase());
  const saved = store.get('game');
  if (h === 'host' && saved && saved.code) { begin(app, saved); addEventListener('pointerdown', () => Sound.wake(), { once: true }); return; }
  home(app);
})();
