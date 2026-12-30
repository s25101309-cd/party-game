/* Screen changes and the animated score table on the main screen. */
const TRANSITIONS = { mix: 'A mix', bars: 'Color bars', iris: 'Closing circle', slide: 'Slide across', off: 'None' };
const Stage = (() => {
  const wait = (ms, fn) => setTimeout(fn, ms);
  const COVER = 420;
  let busy = false;
  /* Covers the screen, calls render while it is hidden, then uncovers it. */
  function swap(kind, colors, render) {
    if (!kind || kind === 'off' || reducedMotion() || document.hidden) return render();
    if (busy) return; // the change already under way will draw the newest screen
    busy = true;
    const el = document.createElement('div'); el.className = 'wipe'; document.body.append(el);
    const go = (node, frames, delay, ms, ease) => node.animate(frames, { duration: ms, delay, easing: ease, fill: 'both' }), inn = 'cubic-bezier(.7,0,.3,1)', out = 'cubic-bezier(.6,0,.2,1)';
    if (kind === 'bars') {
      el.innerHTML = colors.slice(0, 6).map((c, i) => `<i style="left:${i * 100 / 6}%;width:${100 / 6 + .3}%;background:${c}"></i>`).join('');
      const B = [...el.children]; B.forEach((b, i) => go(b, [{ transform: 'translateY(101%)' }, { transform: 'none' }], i * 32, 250, inn));
      wait(COVER, () => B.forEach((b, i) => go(b, [{ transform: 'none' }, { transform: 'translateY(-101%)' }], 60 + i * 38, 330, out)));
    } else if (kind === 'iris') {
      el.innerHTML = '<b></b>'; const b = el.firstChild;
      go(b, [{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(-50%,-50%) scale(0)' }], 0, COVER - 20, 'cubic-bezier(.5,0,.6,1)');
      wait(COVER, () => go(b, [{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(1)' }], 90, 460, 'cubic-bezier(.3,0,.3,1)'));
    } else {
      el.innerHTML = colors.slice(0, 3).map(c => `<u style="background:${c}"></u>`).join('');
      const B = [...el.children]; B.forEach((b, i) => go(b, [{ transform: 'translateX(-125%) skewX(-12deg)' }, { transform: 'skewX(-12deg)' }], i * 50, 310, inn));
      wait(COVER, () => B.forEach((b, i) => go(b, [{ transform: 'skewX(-12deg)' }, { transform: 'translateX(125%) skewX(-12deg)' }], 40 + (2 - i) * 60, 360, out)));
    }
    Sound.whoosh();
    wait(COVER, () => { busy = false; render(); }); wait(COVER + 720, () => el.remove());
  }

  /* Rows enter in last round's order, scores count up, then rows trade places. */
  const TABLE_MS = 2900;
  function table(ol, rows) {
    if (!ol || reducedMotion() || document.hidden) return;
    const li = [...ol.children], n = li.length, H = 108, live = () => ol.isConnected, opt = (ms, delay, easing = 'cubic-bezier(.3,1.3,.5,1)') => ({ duration: ms, delay, easing, fill: 'backwards' });
    const start = 150, count = start + n * 70 + 350, move = count + 950;
    li.forEach((el, i) => {
      const r = rows[i], from = Math.min(r.from, n), y0 = `translateY(${from * H}%)`, y1 = `translateY(${i * H}%)`, up = from > i;
      const total = move + 850 - start, at = ms => (ms - start) / total;
      el.style.zIndex = up ? 20 + from - i : 5;
      el.animate([
        { transform: `${y0} translateX(-70%)`, opacity: 0, offset: 0, easing: 'cubic-bezier(.2,.9,.3,1)' },
        { transform: `${y0} translateX(-70%)`, opacity: 0, offset: at(start + from * 70), easing: 'cubic-bezier(.2,.9,.3,1)' },
        { transform: y0, opacity: 1, offset: at(start + from * 70 + 330) },
        { transform: `${y0} scale(1)`, opacity: 1, offset: at(move), easing: 'cubic-bezier(.5,0,.2,1)' },
        { transform: `translateY(${(from + i) / 2 * H}%) scale(${from === i ? 1 : up ? 1.06 : .95})`, opacity: 1, offset: at(move + 350), easing: 'cubic-bezier(.3,0,.2,1)' },
        { transform: `${y1} scale(1)`, opacity: 1, offset: 1 }
      ], { duration: total, delay: start, fill: 'backwards' });
      const bar = el.querySelector('i'), gain = el.querySelector('em'), num = el.querySelector('b'), place = el.querySelector('.place'), climb = el.querySelector('.climb');
      if (r.count) {
        const was = Math.max(0, r.before), is = Math.max(0, r.score); bar.animate([{ transform: `scaleX(${is ? was / is : 1})` }, { transform: 'none' }], opt(750, count, 'cubic-bezier(.3,0,.2,1)'));
        num.textContent = r.before; let done = false;
        const t0 = performance.now(); (function step() { if (!live()) return; const x = Math.min(1, Math.max(0, (performance.now() - t0 - count) / 750)); num.textContent = Math.round(r.before + (r.score - r.before) * (1 - (1 - x) ** 3)); if (x < 1) requestAnimationFrame(step); else if (!done) { done = true; num.animate([{ transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 260 }); } })();
        wait(count + 900, () => { if (live()) num.textContent = r.score; });
      }
      gain?.animate([{ transform: 'translateY(60%) scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], opt(380, count));
      place.animate([{ transform: 'rotateX(90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], opt(320, move + 600 + i * 40));
      climb?.animate([{ transform: 'translateY(80%) scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], opt(420, move + 650));
      if (!i) el.querySelector('.face').animate([{ transform: 'none' }, { transform: 'translateY(-22%) rotate(-8deg)' }, { transform: 'none' }, { transform: 'translateY(-12%) rotate(7deg)' }, { transform: 'none' }], { duration: 800, delay: move + 850 });
    });
    if (rows.some(r => r.count && r.score !== r.before)) for (let k = 0; k < 9; k++) wait(count + k * 80, () => live() && Sound.tick(k / 9));
    if (rows.some((r, i) => r.from !== i)) wait(move + 60, () => live() && Sound.whoosh());
    wait(move + 700, () => live() && Sound.pop());
  }
  return { swap, table, COVER, TABLE_MS };
})();
