// Reflect the free edge of a sheet about a moving crease. The right corner
// lifts first, then the fold straightens as it approaches the top binding.
function turnPaper(leaf, backwards, done, rewindMs = 0) {
  const fold = document.createElement('div');
  fold.className = 'paper-fold';
  fold.inert = true;
  fold.setAttribute('aria-hidden', 'true');
  fold.innerHTML = `<div class="paper-cast"></div>
    <div class="paper-back"><div class="paper-print"></div></div>
    <svg class="paper-edge"><path/></svg>`;
  const print = fold.querySelector('.paper-print');
  const edge = fold.querySelector('path');
  // A quick return needs only a blank underside, not a second copy of every sheet.
  if (!rewindMs) {
    const impression = leaf.cloneNode(true);
    impression.classList.remove('is-turning', 'is-current');
    impression.removeAttribute('id');
    impression.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    print.append(impression);
  }
  leaf.after(fold);
  const w = fold.clientWidth;
  const h = fold.clientHeight;
  const diagonal = Math.hypot(w, h);
  let frame;

  function draw(progress) {
    const t = backwards ? 1 - progress : progress;
    const lift = .5 - .5 * Math.cos(Math.PI * t);
    const slope = h / w * .27 * Math.sin(Math.PI * Math.pow(t, .68));
    const mid = h * (1 - lift);
    const left = mid + slope * w / 2;
    const right = mid - slope * w / 2;
    const scale = 1 / (1 + slope * slope);
    const reflect = x => {
      const d = 2 * (h - left + slope * x) * scale;
      return [x - slope * d, h - d];
    };
    const [rx, ry] = reflect(w);
    const [lx, ly] = reflect(0);
    const start = left > h ? (left - h) / slope : 0;
    const y = Math.min(h, left);
    const bow = Math.sin(Math.PI * t) * .052 * h * (1 - start / w);
    const end = start > 0 ? [start, h] : [lx, ly];
    const crease = `M ${start} ${y} L ${w} ${right}`;
    const back = `${crease} L ${rx} ${ry} Q ${(rx + end[0]) / 2} ${(ry + end[1]) / 2 - bow} ${end[0]} ${end[1]} Z`;
    leaf.style.setProperty('--paper-cut', `polygon(0 0, 100% 0, 100% ${right}px, ${start}px ${y}px, 0 ${y}px)`);
    const creaseOffset = (mid + slope * w / 2) * Math.sqrt(scale);
    fold.style.setProperty('--reverse-cut', `path("${back}")`);
    fold.style.setProperty('--normal', `${Math.PI - Math.atan(slope)}rad`);
    fold.style.setProperty('--crease', `${creaseOffset}px`);
    fold.style.setProperty('--depth', `${Math.max(1, diagonal * .071 * Math.sin(Math.PI * t))}px`);
    fold.style.setProperty('--span', `${Math.max(1, h - right)}px`);
    edge.setAttribute('d', back);
    if (rewindMs) return;
    const a = 2 * scale - 1;
    const b = -2 * slope * scale;
    print.style.transform = `matrix(${a}, ${b}, ${b}, ${-a}, ${-b * left}, ${2 * scale * left})`;
  }

  function cancel() {
    cancelAnimationFrame(frame);
    leaf.style.removeProperty('--paper-cut');
    fold.remove();
  }
  const start = performance.now();
  let frames = 0;
  function tick(now) {
    const progress = Math.min(1, Math.max(0, (now - start) / (rewindMs || 810)));
    if (progress === 1) {
      cancel();
      done(frames >= (now - start) / 45);
      return;
    }
    frames++;
    draw(progress);
    frame = requestAnimationFrame(tick);
  }
  tick(start);
  return { cancel };
}
