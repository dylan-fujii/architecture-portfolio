// The mobile catalogue and the sketchbook share a single project order.
function setupSketchbook(target, collection, showGrid) {
  // A mouse or trackpad keeps the book available even in a narrow window.
  const desktop = matchMedia('(any-pointer: fine), (hover: hover), (min-width: 960px) and (min-height: 600px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const topButton = document.querySelector('.back-to-top');
  const { groups, sheets } = workOrder(collection);
  const number = n => String(n).padStart(2, '0');
  const image = sketchbookImage;
  const sheetImage = id => id === 'joinery' ? projects[id].hero : image(id);
  let closeBook;

  function takeArrival() {
    try {
      const entry = JSON.parse(sessionStorage.getItem('portfolio-next-spread'));
      sessionStorage.removeItem('portfolio-next-spread');
      if (!entry || entry.url !== location.href || Date.now() - entry.time > 15000) return;
      const from = sheets.findIndex(sheet => sheet.id === entry.from);
      if (from >= 0 && '#' + sheets[(from + 1) % sheets.length].anchor === location.hash) return from + 1;
    } catch { /* Normal fragment navigation needs no saved state. */ }
  }

  function cover() {
    const altadenaPage = sheets.findIndex(sheet => sheet.id === 'altadena') + 1;
    const shortcuts = groups.map(group => {
      const start = sheets.findIndex(sheet => sheet.anchor === group.anchor) + 1;
      return `<a href="#${group.anchor}"><span>${number(start)}–${number(start + group.ids.length - 1)}</span>${group.title} ↓</a>`;
    }).join('');
    return `<section class="sheet sheet-cover">
      <div class="sheet-copy">
        <h1>${collection.title}</h1>
        <p>${collection.intro}</p>
        <nav class="sheet-contents" aria-label="Work sections">${shortcuts}</nav>
      </div>
      <figure class="cover-drawing">
        <img src="${image('cover')}" alt="Exploded axonometric of the sanctuary" fetchpriority="high">
        <figcaption><span>${projects.altadena.title}</span><span>Page ${number(altadenaPage)}</span></figcaption>
      </figure>
    </section>`;
  }

  function projectSheet({ id, group }, i) {
    const project = projects[id];
    const swap = project.heroHover ?
      `<img class="sheet-alternate" src="${image(id + '-fire')}" alt=""><span class="sheet-hint">Hover over image</span>` : '';
    return `<a class="sheet sheet-project" href="project.html?project=${id}" aria-label="View project — ${project.title}" inert>
      <div class="sheet-copy">
        <div class="sheet-category">${number(i + 1)} &nbsp;/&nbsp; ${group}</div>
        <h2>${id === 'joinery' ? project.title.replace(': ', ':<br>') : project.title}</h2>
        <div class="sheet-studio">${project.yearLabel || project.year} &nbsp;·&nbsp; Studio ${studioByProject[id]}</div>
        <p>${project.description}</p>
        <span class="sheet-enter">View project <span aria-hidden="true">↗</span></span>
      </div>
      <figure class="sheet-image"><img src="${sheetImage(id)}" alt="${project.title}" fetchpriority="${i ? 'low' : 'auto'}">${swap}</figure>
    </a>`;
  }

  function contents() {
    let page = 0;
    const sections = groups.map(group => {
      const first = page + 1;
      const rows = group.ids.map(id => {
        const project = projects[id];
        return `<button type="button" class="index-row" data-page="${++page}">
          <span class="index-number">${number(page)}</span>
          <span>${project.title}<small>${project.projectType}</small></span>
        </button>`;
      }).join('');
      return `<section><h3>${group.title}<span>${number(first)} – ${number(page)}</span></h3>${rows}</section>`;
    }).join('');
    return `<aside class="book-index" id="book-index" aria-label="Table of contents">
      <div class="index-heading"><button type="button">Contents</button><span>01 — ${number(page)}</span></div>
      <figure class="index-preview"><img alt=""><figcaption><span></span><span></span></figcaption></figure>
      <nav class="index-list" aria-label="Go to a project" tabindex="0">${sections}</nav>
      <div class="index-footer">
        <button type="button" aria-label="Scroll contents up">↑</button>
        <div class="index-track"><div></div></div>
        <button type="button" aria-label="Scroll contents down">↓</button>
      </div>
    </aside>`;
  }

  function openBook(arrival) {
    const events = new AbortController();
    const { signal } = events;
    document.documentElement.classList.add('book-open');
    // These real scroll targets preserve fragments, scrollbar and Back navigation.
    const stops = ['overview', ...sheets.map(s => s.anchor)].map((id, i) =>
      `<div class="book-stop" id="${id}" style="--index:${i}" aria-hidden="true"></div>`
    ).join('');
    target.style.setProperty('--pages', sheets.length + 1);
    target.innerHTML = `${stops}<div class="book-stage">
      <div class="book-stack">${cover()}${sheets.map(projectSheet).join('')}</div>
      ${contents()}
      <div class="book-controls">
        <nav aria-label="Page navigation">
          <button type="button" class="book-prev">↑ Previous page</button>
          <button type="button" class="book-next">Next page ↓</button>
        </nav>
        <div class="book-position" role="status" aria-atomic="true"></div>
        <span class="book-scroll">Scroll to turn ↓</span>
      </div>
    </div>`;
    const pages = [...target.querySelectorAll('.sheet')];
    const markers = [...target.querySelectorAll('.book-stop')];
    const controls = target.querySelector('.book-controls');
    const previous = controls.querySelector('.book-prev');
    const next = controls.querySelector('.book-next');
    const position = controls.querySelector('.book-position');
    controls.append(topButton);
    let current = -1;
    let turning;
    let arriving = false;
    const rail = target.querySelector('.book-index');
    const list = rail.querySelector('.index-list');
    const rows = [...list.querySelectorAll('.index-row')];
    const preview = rail.querySelector('.index-preview img');
    const [caption, date] = rail.querySelectorAll('figcaption span');
    const [up, down] = rail.querySelectorAll('.index-footer button');
    const indicator = rail.querySelector('.index-track div');
    const toggle = document.createElement('button');
    toggle.className = 'index-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', rail.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = 'Index';
    document.querySelector('.site-header nav').append(toggle);

    function showPreview(page) {
      const { id } = sheets[page - 1];
      const project = projects[id];
      if (preview.getAttribute('src') !== sheetImage(id)) preview.src = sheetImage(id);
      caption.textContent = project.title;
      date.textContent = number(page) + ' / ' + project.completed;
    }
    const resetPreview = () => showPreview(current % sheets.length + 1);
    function scrollIndicator() {
      const height = list.scrollHeight;
      if (!height) return;
      up.disabled = list.scrollTop <= 1;
      down.disabled = list.scrollTop >= height - list.clientHeight - 1;
      indicator.style.width = 100 * list.clientHeight / height + '%';
      indicator.style.left = 100 * list.scrollTop / height + '%';
      list.classList.toggle('more-below', !down.disabled);
      list.classList.toggle('more-above', !up.disabled);
    }
    function revealRow() {
      if (current <= 1) list.scrollTop = 0;
      else {
        const bounds = list.getBoundingClientRect();
        const row = rows[current - 1].getBoundingClientRect();
        if (row.bottom > bounds.bottom - 6) list.scrollTop += row.bottom - bounds.bottom + 10;
        else if (row.top < bounds.top + 6) list.scrollTop += row.top - bounds.top - 10;
      }
      scrollIndicator();
    }
    function expandIndex(open) {
      rail.classList.toggle('expanded', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Close' : 'Index';
      if (open) revealRow();
    }
    toggle.onclick = () => expandIndex(!rail.classList.contains('expanded'));
    function selectPage(page) {
      expandIndex(false);
      go(page);
      revealRow();
    }
    rail.querySelector('.index-heading button').onclick = () => selectPage(0);
    rows.forEach(row => {
      const page = Number(row.dataset.page);
      row.onclick = () => selectPage(page);
      row.onpointerenter = row.onfocus = () => showPreview(page);
    });
    list.onpointerleave = list.onfocusout = resetPreview;
    list.onscroll = scrollIndicator;
    function browse(direction) {
      list.scrollBy({ top: list.clientHeight * .65 * direction, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
    up.onclick = () => browse(-1);
    down.onclick = () => browse(1);
    rail.addEventListener('wheel', event => {
      if (event.ctrlKey || list.contains(event.target)) return;
      event.preventDefault();
      list.scrollTop += event.deltaY * (event.deltaMode ? 20 : 1);
    }, { passive: false });

    // The edge of a contained square or portrait can fall inside its figure.
    function alignControl() {
      if (current < 1) return;
      const img = pages[current].querySelector('img');
      if (!img.naturalWidth) return;
      const width = Math.min(img.clientWidth, img.clientHeight * img.naturalWidth / img.naturalHeight);
      target.style.setProperty('--image-inset', (img.clientWidth - width) / 2 + 'px');
    }
    target.addEventListener('load', alignControl, { capture: true, signal });
    const observer = new ResizeObserver(() => { alignControl(); revealRow(); });

    function display(index, rewindMs = 0, instant = false) {
      if (index === current) return;
      arriving = false;
      turning?.cancel();
      turning = null;
      const old = current;
      const movingFocus = pages[old]?.contains(document.activeElement);
      current = index;
      pages.forEach((page, i) => {
        page.inert = i !== index;
        page.classList.toggle('is-current', i === index);
        page.classList.remove('is-turning', 'is-under');
      });
      const sheet = sheets[index - 1];
      rows.forEach((row, i) => {
        if (i + 1 === current) row.setAttribute('aria-current', 'page');
        else row.removeAttribute('aria-current');
      });
      resetPreview();
      revealRow();
      alignControl();
      previous.disabled = index === 0;
      next.disabled = index === sheets.length;
      controls.classList.toggle('at-cover', !index);
      position.setAttribute('aria-live', rewindMs && index ? 'off' : 'polite');
      position.innerHTML = `<span>${index ? number(index) : 'Overview'} &nbsp;/&nbsp; ${number(sheets.length)}</span>
        <span class="book-sr">${index ? projects[sheet.id].title : collection.title}</span>`;
      if (movingFocus) {
        (index ? pages[index] : pages[0].querySelector('a')).focus({ preventScroll: true });
      }
      if (old < 0 || reducedMotion.matches || instant) return;

      flip(old, index, index < old, rewindMs);
    }

    function flip(old, index, backwards, rewindMs = 0) {
      const leaf = pages[backwards ? index : old];
      const underneath = pages[backwards ? old : index];
      leaf.classList.add('is-turning');
      underneath.classList.add('is-under');
      function finish(smooth) {
        leaf.classList.remove('is-turning');
        underneath.classList.remove('is-under');
        arriving = false;
        turning = null;
        if (rewindMs && index > 0) {
          // Chain only one fold at a time. A slow frame rate ends the sequence early.
          if (smooth && !reducedMotion.matches) go(index - 1, rewindMs);
          else go(0, 0, true);
        }
      }
      if (!arriving) {
        turning = turnPaper(leaf, backwards, finish, rewindMs);
        return;
      }

      // Cover the destination from the first paint, while both pages load.
      // A slow image or a missing font should never block navigation.
      const ready = [leaf, underneath].map(page => {
        const img = page.querySelector('img');
        img.fetchPriority = 'high';
        return img.decode();
      });
      const timeout = setTimeout(finish, 850);
      turning = { cancel: () => clearTimeout(timeout) };
      Promise.all([...ready, document.fonts.ready]).then(() => {
        if (!arriving || signal.aborted) return;
        clearTimeout(timeout);
        turning = turnPaper(leaf, backwards, finish);
      }, () => {
        clearTimeout(timeout);
        if (arriving && !signal.aborted) finish();
      });
    }

    function go(index, rewindMs = 0, instant = false) {
      const to = markers[index];
      if (!to) return;
      to.scrollIntoView({ block: 'start', behavior: 'instant' });
      display(index, rewindMs, instant);
    }
    function sync() {
      const index = Math.round((window.scrollY - markers[0].offsetTop) / markers[0].offsetHeight);
      display(Math.max(0, Math.min(index, sheets.length)));
    }
    previous.addEventListener('click', () => go(current - 1));
    next.addEventListener('click', () => go(current + 1));
    topButton.addEventListener('click', () => {
      if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
      if (current < 1 || reducedMotion.matches) return go(0);
      // Give short returns a slower turn and cap the full nine-page trip.
      const duration = Math.min(350, Math.round(1600 / current));
      go(current - 1, duration);
    }, { signal });
    window.addEventListener('scroll', sync, { passive: true, signal });
    // Consume the momentum of a trackpad flick once it has turned a sheet.
    // Keep zoom, horizontal gestures, overflowing copy and the footer native.
    let lastWheel = 0;
    let distance = 0;
    let turned = false;
    window.addEventListener('wheel', event => {
      if (rail.contains(event.target)) return;
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const direction = Math.sign(event.deltaY);
      for (const region of ['.sheet-copy p', '.sheet-copy']) {
        const copy = event.target.closest(region);
        if (copy && (direction > 0 ? copy.scrollTop + copy.clientHeight < copy.scrollHeight - 1 : copy.scrollTop > 0)) return;
      }
      const now = performance.now();
      if (arriving) {
        if (event.cancelable) event.preventDefault();
        lastWheel = now;
        turned = true;
        distance = direction;
        return;
      }
      if (now - lastWheel > 180 || direction !== Math.sign(distance)) {
        distance = 0;
        turned = false;
      }
      lastWheel = now;
      if (!turned && (!markers[current + direction] || scrollY > markers.at(-1).offsetTop + 1)) return;
      if (!event.cancelable) return;
      event.preventDefault();
      if (turned) return;
      distance += event.deltaY * (event.deltaMode === 0 ? 1 : 40);
      if (Math.abs(distance) >= 32) {
        turned = true;
        go(current + direction);
      }
    }, { passive: false, signal });
    window.addEventListener('resize', () => {
      if (turning || arriving) {
        arriving = false;
        turning?.cancel();
        turning = null;
        pages.forEach(page => page.classList.remove('is-turning', 'is-under'));
      }
      if (desktop.matches) go(current);
    }, { signal });
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape' && rail.classList.contains('expanded')) {
        expandIndex(false);
        toggle.focus();
        return;
      }
      if (rail.contains(event.target)) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const delta = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[event.key];
      if (delta && markers[current + delta]) {
        event.preventDefault();
        go(current + delta);
      }
    }, { signal });
    // Start on the requested spread without turning the cover over it.
    const initial = markers.findIndex(marker => '#' + marker.id === location.hash);
    if (initial > 0 && !scrollY) go(initial);
    else sync();
    observer.observe(list);
    observer.observe(target.querySelector('.book-stack'));
    // Use the same paper turn as the rest of the book, including the last-to-first
    // turn. An ordinary deep link, a slow load or reduced motion opens directly.
    if (arrival && current === initial && !reducedMotion.matches) {
      arriving = true;
      flip(arrival, initial, false);
    }
    closeBook = () => {
      events.abort();
      observer.disconnect();
      toggle.remove();
      turning?.cancel();
      document.body.append(topButton);
      document.documentElement.classList.remove('book-open');
      target.style.removeProperty('--pages');
      target.style.removeProperty('--image-inset');
      closeBook = null;
      return current;
    };
  }

  function layout(arrival) {
    if (desktop.matches) {
      const tile = [...target.querySelectorAll('.project-tile')].find(el => el.getBoundingClientRect().bottom > 0);
      const restore = tile && window.scrollY > 0 && tile.getBoundingClientRect().top < innerHeight / 2;
      openBook(arrival);
      if (restore) {
        const id = new URL(tile.href).searchParams.get('project');
        document.getElementById(sheets.find(s => s.id === id).anchor).scrollIntoView({ behavior: 'instant' });
      }
    } else {
      const page = closeBook?.();
      showGrid();
      sheets.forEach(({ id, anchor }) => {
        if (id === anchor) target.querySelector('.project-tile-' + id).id = anchor;
      });
      if (page) target.querySelector('.project-tile-' + sheets[page - 1].id).scrollIntoView({ behavior: 'instant' });
    }
    target.querySelectorAll('img').forEach(img => { img.draggable = false; });
  }
  desktop.addEventListener('change', () => layout());
  layout(takeArrival());
  setupWorkEntrance(reducedMotion);
}

// Only the full desktop cover has both navigation regions shown in this message.
function setupWorkEntrance(reducedMotion) {
  const intro = document.querySelector('.work-intro');
  const wide = matchMedia('(min-width: 871px)');
  const canShow = () => wide.matches && document.querySelector('.sheet-cover.is-current');
  if (!intro || !canShow() || location.hash ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;

  let hold, fade, started, remaining, paused;
  function stopClock() {
    if (hold) remaining -= performance.now() - started;
    clearTimeout(hold);
    hold = null;
  }
  function dismiss() {
    stopClock();
    clearTimeout(fade);
    fade = null;
    intro.close();
    intro.classList.remove('is-fading');
  }
  function read() {
    if (!intro.open || hold || fade || paused || document.hidden) return;
    started = performance.now();
    hold = setTimeout(() => {
      hold = null;
      if (reducedMotion.matches) return dismiss();
      intro.classList.add('is-fading');
      fade = setTimeout(dismiss, 1000);
    }, remaining);
  }
  function show() {
    if (!canShow()) return;
    if (intro.open) dismiss();
    paused = false;
    remaining = 6000;
    intro.showModal();
    requestAnimationFrame(read);
  }
  intro.addEventListener('click', dismiss);
  intro.addEventListener('cancel', dismiss);
  intro.addEventListener('wheel', event => {
    if (event.ctrlKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (Math.abs(event.deltaY) > 2) dismiss();
  }, { passive: false });
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key.toLowerCase() === 'r' && !event.repeat) return show();
    if (!intro.open) return;
    event.stopImmediatePropagation();
    if (event.key === 'Tab') return dismiss();
    event.preventDefault();
    if (event.code === 'Space' && !event.repeat) {
      paused = !paused;
      if (paused) stopClock();
      else read();
    } else if (['Escape', 'Enter', 'ArrowDown', 'PageDown'].includes(event.key)) dismiss();
  }, true);
  document.addEventListener('visibilitychange', () => document.hidden ? stopClock() : read());
  wide.addEventListener('change', dismiss);
  window.addEventListener('pagehide', dismiss);
  window.addEventListener('hashchange', dismiss);
  show();
}
