// A new gesture past the footer turns the preview into the next Work spread.
(() => {
  const { sheets } = workOrder(collections.student);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'portfolio-next-spread';
  const detail = document.querySelector('#project-page');

  function preview(index) {
    const { id, group, anchor } = sheets[index];
    const title = projects[id].title;
    const page = String(index + 1).padStart(2, '0');
    const link = document.createElement('a');
    link.className = 'next-project';
    link.href = `collection.html?collection=student#${anchor}`;
    link.setAttribute('aria-label', `Next project in Work — ${title}`);
    link.innerHTML = `<div class="next-project-copy">
        <small>${page} &nbsp;/&nbsp; ${group}</small>
        <span class="next-project-button">Next project <span aria-hidden="true">↗</span></span>
      </div>
      <figure><img src="assets/sketchbook/${id}.webp" alt="" draggable="false">
        <figcaption>${title}</figcaption>
      </figure>`;
    return link;
  }

  function arrival() {
    let entry;
    try {
      entry = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
    } catch { return; }
    if (!entry || entry.url !== location.href || Date.now() - entry.time > 15000) return;
    const index = sheets.findIndex(sheet => '#' + sheet.anchor === location.hash);
    if (index < 0) return;
    // A trackpad gesture can outlive the document where it began. Let its
    // trailing events settle before handing the wheel back to the book.
    if (entry.fromScroll) {
      let timer;
      const release = () => window.removeEventListener('wheel', settle, true);
      function settle(event) {
        if (event.ctrlKey || event.shiftKey || event.deltaY <= 0) return;
        event.stopImmediatePropagation();
        if (event.cancelable) event.preventDefault();
        clearTimeout(timer);
        timer = setTimeout(release, 190);
      }
      window.addEventListener('wheel', settle, { capture: true, passive: false });
      timer = setTimeout(release, 350);
    }
    if (reduced.matches) return;
    // Reveal the loaded catalogue beneath the paper, avoiding a blank navigation frame.
    const overlay = document.createElement('div');
    overlay.className = 'paper-arrival';
    overlay.inert = true;
    overlay.setAttribute('aria-hidden', 'true');
    const leaf = document.createElement('div');
    leaf.className = 'paper-arrival-leaf is-turning';
    leaf.append(preview(index), document.querySelector('footer').cloneNode(true));
    // Only flip the strip that was visible, leaving the next introduction above it.
    leaf.querySelector('a').removeAttribute('href');
    overlay.append(leaf);
    document.body.append(overlay);
    const tile = document.querySelector('.project-tile-' + sheets[index].id);
    const destination = tile?.querySelector('.tile-hero-image');
    if (destination) {
      // Reuse the cached preview while the other mobile thumbnails are loading.
      destination.src = leaf.querySelector('img').src;
      document.getElementById(sheets[index].anchor).scrollIntoView({ behavior: 'instant' });
    }
    const ready = Promise.all([leaf.querySelector('img').decode(), document.fonts.ready]).catch(() => {});
    Promise.race([ready, new Promise(resolve => setTimeout(resolve, 350))]).then(() => {
      turnPaper(leaf, false, () => overlay.remove());
    });
  }

  if (!detail) {
    arrival();
    return;
  }
  const id = new URLSearchParams(location.search).get('project') || 'joinery';
  const index = sheets.findIndex(sheet => sheet.id === id);
  if (index < 0) return;
  const link = preview((index + 1) % sheets.length);
  detail.append(link);
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({ url: link.href, time: Date.now(), fromScroll: !event.isTrusted }));
    } catch { /* Ordinary anchor navigation also works without storage. */ }
  });

  const atEnd = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  let lastScroll = -Infinity;
  window.addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
  let lastWheel = -Infinity;
  let distance = 0;
  let startTouch;
  window.addEventListener('wheel', event => {
    const now = performance.now();
    const fresh = now - lastWheel > 180;
    lastWheel = now;
    if (fresh) distance = 0;
    if (event.ctrlKey || event.shiftKey || event.deltaY <= Math.abs(event.deltaX) || !atEnd() || now - lastScroll < 150) {
      distance = -Infinity;
      return;
    }
    distance += event.deltaY * (event.deltaMode === 0 ? 1 : 40);
    if (distance >= 48) {
      distance = -Infinity;
      link.click();
    }
  }, { passive: false });
  window.addEventListener('touchstart', event => {
    startTouch = event.touches.length === 1 && atEnd() ? event.touches[0] : null;
  }, { passive: true });
  window.addEventListener('touchend', event => {
    if (!startTouch || !atEnd()) return;
    const end = event.changedTouches[0];
    const up = startTouch.clientY - end.clientY;
    if (up > 70 && up > Math.abs(startTouch.clientX - end.clientX)) link.click();
    startTouch = null;
  }, { passive: true });
  window.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !atEnd()) return;
    if (event.key === 'PageDown' || event.key === 'ArrowDown') {
      event.preventDefault();
      link.click();
    }
  });
})();
