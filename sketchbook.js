// The mobile catalogue and the sketchbook share a single project order.
function setupSketchbook(target, collection, showGrid) {
  const desktop = matchMedia('(min-width: 960px) and (min-height: 600px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const topButton = document.querySelector('.back-to-top');
  const groups = collection.groups.map(group => ({
    ...group, anchor: group.title.toLowerCase().replace(/[^a-z]+/g, '-')
  }));
  const sheets = groups.flatMap(group => group.ids.map((id, i) => ({
    id, group: group.title, anchor: i === 0 ? group.anchor : id
  })));
  const number = n => String(n).padStart(2, '0');
  const image = name => `assets/sketchbook/${name}.webp`;
  let closeBook;

  function cover() {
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
      <a class="cover-drawing" href="project.html?project=altadena">
        <img src="${image('cover')}" alt="Fire-Proof Altadena, exploded axonometric" fetchpriority="high">
        <span>Fire-Proof Altadena ↗</span>
      </a>
    </section>`;
  }

  function projectSheet({ id, group }, i) {
    const project = projects[id];
    const swap = project.heroHover ?
      `<img class="sheet-alternate" src="${image(id + '-fire')}" alt=""><span class="sheet-hint">Hover over image</span>` : '';
    return `<a class="sheet sheet-project" href="project.html?project=${id}" aria-label="View project — ${project.title}" inert>
      <div class="sheet-copy">
        <div class="sheet-category">${number(i + 1)} &nbsp;/&nbsp; ${group}</div>
        <h2>${project.title}</h2>
        <div class="sheet-studio">${project.yearLabel || project.year} &nbsp;·&nbsp; Studio ${studioByProject[id]}</div>
        <p>${project.description}</p>
        <span class="sheet-enter">View project <span aria-hidden="true">↗</span></span>
      </div>
      <figure class="sheet-image"><img src="${image(id)}" alt="${project.title}" fetchpriority="${i ? 'low' : 'auto'}">${swap}</figure>
    </a>`;
  }

  function openBook() {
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

    function display(index) {
      if (index === current) return;
      turning?.cancel();
      const old = current;
      const movingFocus = pages[old]?.contains(document.activeElement);
      current = index;
      pages.forEach((page, i) => {
        page.inert = i !== index;
        page.classList.toggle('is-current', i === index);
        page.classList.remove('is-turning', 'is-under');
      });
      const sheet = sheets[index - 1];
      previous.disabled = index === 0;
      next.disabled = index === sheets.length;
      controls.classList.toggle('at-cover', !index);
      position.innerHTML = `<span>${index ? number(index) : 'Overview'} &nbsp;/&nbsp; ${number(sheets.length)}</span>
        <span class="book-sr">${index ? projects[sheet.id].title : collection.title}</span>`;
      if (movingFocus) {
        (index ? pages[index] : pages[0].querySelector('a')).focus({ preventScroll: true });
      }
      if (old < 0 || reducedMotion.matches) return;

      // A top-bound sheet lifts towards the reader. Rewind that same turn going back.
      const leaf = pages[Math.min(old, index)];
      const underneath = pages[Math.max(old, index)];
      leaf.classList.add('is-turning');
      underneath.classList.add('is-under');
      turning = leaf.animate([
        { transform: 'rotateX(0deg)', filter: 'brightness(1)' },
        { transform: 'rotateX(48deg)', filter: 'brightness(.94)', offset: .58 },
        { transform: 'rotateX(91deg)', filter: 'brightness(.78)' }
      ], {
        duration: 560, easing: 'cubic-bezier(.36,0,.24,1)',
        direction: index > old ? 'normal' : 'reverse'
      });
      turning.onfinish = () => {
        leaf.classList.remove('is-turning');
        underneath.classList.remove('is-under');
      };
    }

    function go(index) {
      const to = markers[index];
      if (!to) return;
      to.scrollIntoView({ block: 'start', behavior: 'instant' });
      display(index);
    }
    function sync() {
      const index = Math.round((window.scrollY - markers[0].offsetTop) / markers[0].offsetHeight);
      display(Math.max(0, Math.min(index, sheets.length)));
    }
    previous.addEventListener('click', () => go(current - 1));
    next.addEventListener('click', () => go(current + 1));
    window.addEventListener('scroll', sync, { passive: true, signal });
    // Consume the momentum of a trackpad flick once it has turned a sheet.
    // Keep zoom, horizontal gestures, overflowing copy and the footer native.
    let lastWheel = 0;
    let distance = 0;
    let turned = false;
    window.addEventListener('wheel', event => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const copy = event.target.closest('.sheet-copy');
      const direction = Math.sign(event.deltaY);
      if (copy && (direction > 0 ? copy.scrollTop + copy.clientHeight < copy.scrollHeight - 1 : copy.scrollTop > 0)) return;
      const now = performance.now();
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
      if (desktop.matches) go(current);
    }, { signal });
    window.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const delta = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[event.key];
      if (delta && markers[current + delta]) {
        event.preventDefault();
        go(current + delta);
      }
    }, { signal });
    sync();
    closeBook = () => {
      events.abort();
      turning?.cancel();
      document.body.append(topButton);
      document.documentElement.classList.remove('book-open');
      target.style.removeProperty('--pages');
      closeBook = null;
      return current;
    };
  }

  function layout() {
    if (desktop.matches) {
      const tile = [...target.querySelectorAll('.project-tile')].find(el => el.getBoundingClientRect().bottom > 0);
      const restore = tile && window.scrollY > 0 && tile.getBoundingClientRect().top < innerHeight / 2;
      openBook();
      if (restore) {
        const id = new URL(tile.href).searchParams.get('project');
        document.getElementById(sheets.find(s => s.id === id).anchor).scrollIntoView({ behavior: 'instant' });
      }
    } else {
      const page = closeBook?.();
      showGrid();
      if (page) target.querySelector('.project-tile-' + sheets[page - 1].id).scrollIntoView({ behavior: 'instant' });
    }
    target.querySelectorAll('img').forEach(img => { img.draggable = false; });
  }
  desktop.addEventListener('change', layout);
  layout();
}
