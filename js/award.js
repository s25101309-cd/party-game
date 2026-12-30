/* The ending: lights down, drum roll, then 3rd place, 2nd place and finally the winner.
   groups: [{ place, note, people: [{ id, name, face }] }] with the winners first. Tied players share a step. */
const Award = (() => {
  const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const names = P => P.length === 1 ? P[0].name : P.length < 4 ? P.slice(0, -1).map(p => p.name).join(', ') + ' and ' + P[P.length - 1].name : P.length + ' players';
  const title = P => !P.length ? 'Game over' : P.length === 1 ? `${P[0].name} wins` : `${names(P)} tie for the win`;
  const podium = (groups, shown) => {
    const step = (g, k) => `<div class="step ${['first', 'second', 'third'][k]}${shown ? ' on' : ''}" data-k="${k}"><div class="who1 many${Math.min(4, g.people.length)}">${g.people.slice(0, 6).map(p => `<div>${face(p.face, k ? '' : 'happy')}<strong>${esc(p.name)}</strong></div>`).join('')}${g.people.length > 6 ? `<em>and ${g.people.length - 6} more</em>` : ''}</div><div class="block"><b>${g.place}</b><span>${esc(g.note)}</span></div></div>`;
    return `<div class="podium">${[1, 0, 2].map(k => groups[k] ? step(groups[k], k) : '').join('')}</div>`;
  };
  const chips = (people, max = 40) => people.slice(0, max).map(p => `<div class="chip" data-id="${p.id}">${face(p.face)}<span>${esc(p.name)}</span></div>`).join('');
  /* Before and during the announcement. Everyone stands in the line-up in joining order, so it gives nothing away. */
  const stage = (groups, everyone) => {
    const must = new Set(groups.flatMap(g => g.people.map(p => p.id))); let room = 40 - must.size;
    const line = everyone.filter(p => must.has(p.id) || room-- > 0);
    return `<section class="award"><div class="beams" aria-hidden="true"><i></i><i></i><i></i></div><h1 class="call" role="status">The results are in</h1>${podium(groups)}<div class="lineup" style="--n:${line.length}">${chips(line, 99)}</div></section>`;
  };
  const result = (groups, others) => `<section class="award done"><h1 class="call">${esc(title(groups[0]?.people || []))}</h1>${podium(groups, true)}<div class="lineup">${others.slice(0, 14).map(p => `<div class="chip">${face(p.face)}<span>${esc(p.name)}<small>${nth(p.place)}</small></span></div>`).join('')}</div></section>`;

  const INTRO = 2600, LAND = 900, HOLD = 1900, roll = k => k ? 3000 : 5200;
  const length = groups => INTRO + groups.reduce((t, _, k) => t + roll(k) + LAND + HOLD, 0);
  /* Plays inside el. Returns a function that stops it. */
  function play(el, groups, lights) {
    let stopped = false, hush = null; const timers = [], root = el.querySelector('.award'), call = root.querySelector('.call'), all = [...root.querySelectorAll('.lineup .chip')], calm = reducedMotion();
    const at = (ms, fn) => timers.push(setTimeout(() => { if (!stopped && root.isConnected) fn(); }, ms));
    const say = t => { call.textContent = t; if (!calm) call.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.3,1.5,.5,1)' }); };
    let t = INTRO;
    for (let k = groups.length - 1; k >= 0; k--) {
      const g = groups[k], ids = new Set(g.people.map(p => String(p.id))), ms = roll(k), from = t;
      at(from, () => {
        say(k ? `In ${nth(g.place)} place` : 'And the winner is'); root.classList.add('rolling'); root.classList.toggle('last', !k); hush = Sound.roll(ms / 1000);
        // If only the winners are left standing, show dark shapes so the light doesn't give them away.
        root.classList.toggle('mystery', !k && all.every(c => c.classList.contains('called') || ids.has(c.dataset.id)));
        if (calm) return;
        const left = all.filter(c => !c.classList.contains('called')), stops = []; let x = 0, gap = 120, was = -1;
        while (x < ms - 260) { stops.push(x); x += gap; gap *= k ? 1.11 : 1.075; }
        stops.forEach(s => at(s, () => { let i; do i = Math.floor(Math.random() * left.length); while (left.length > 1 && i === was); was = i; left.forEach((c, j) => c.classList.toggle('lit', j === i)); Sound.tick(s / ms); }));
      });
      t += ms;
      at(t, () => { hush?.(); Sound.crash(); root.classList.remove('rolling', 'mystery'); all.forEach(c => { const hit = ids.has(c.dataset.id); c.classList.remove('lit'); c.classList.toggle('hit', hit); }); });
      t += LAND;
      at(t, () => {
        all.forEach(c => { if (ids.has(c.dataset.id)) { c.classList.remove('hit'); c.classList.add('called'); } });
        root.querySelector(`[data-k="${k}"]`).classList.add('on'); say(k ? `${nth(g.place)} place: ${names(g.people)}` : title(g.people));
        if (k) Sound.pop(); else { root.classList.add('won'); lights(); Sound.win(); Decor.burst(); at(1100, () => Decor.burst()); }
      });
      t += HOLD;
    }
    return () => { stopped = true; hush?.(); timers.forEach(clearTimeout); };
  }
  return { stage, result, play, length, nth };
})();
