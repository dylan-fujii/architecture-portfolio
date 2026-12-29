function workMenu() {
  const target = document.querySelector('#project-menu');
  if (!target) return;
  target.innerHTML = `<a href="collection.html?collection=student"><span>Student work</span><strong>Projects + abstractions</strong></a>`;
}

function responsiveHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  let previousY = window.scrollY;
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    window.requestAnimationFrame(() => {
      const currentY = window.scrollY;
      const movingDown = currentY > previousY;
      header.classList.toggle('site-header--hidden', movingDown && currentY > 110);
      previousY = currentY;
      ticking = false;
    });
    ticking = true;
  }, { passive: true });
}

function index() {
  const list = document.querySelector('#process-list');
  if (!list) return;
  list.innerHTML = ["student", "internship"].map((id, index) => { const collection = collections[id]; return `<a class="project-index-row" href="collection.html?collection=${id}"><b>0${index + 1}</b><div><span>${id === "student" ? "Projects, abstractions" : "DELV Design"}</span><strong>${collection.title}</strong><small>${collection.intro}</small></div><span class="arrow link-arrow">↗</span></a>`; }).join('');
}

const studioByProject = {
  joinery: 'TOM COLLINS',
  uniformed: 'MEGAN PHILLIPE',
  bolt: 'MEGAN PHILLIPE',
  highechelon: 'SEAN BURNS',
  tectonics: 'SEAN BURNS',
  gallery: 'JUN MYUNG',
  steel: 'ROY KIM',
  altadena: 'ROY KIM'
};

function sketchbookImage(id) {
  return `assets/sketchbook/${id}.webp${id === 'bolt' ? '?v=c3c36455' : ''}`;
}

function workOrder(collection) {
  const groups = collection.groups.map(group => ({
    ...group, anchor: group.title.toLowerCase().replace(/[^a-z]+/g, '-')
  }));
  const sheets = groups.flatMap(group => group.ids.map((id, i) => ({
    id, group: group.title, anchor: i === 0 ? group.anchor : id
  })));
  return { groups, sheets };
}

function collectionPage() {
  const target = document.querySelector('#collection-page');
  if (!target) return;
  const id = new URLSearchParams(location.search).get('collection') || 'student';
  const collection = collections[id] || collections.student;
  document.title = `${collection.title} | Dylan Fujii`;
  const makeTiles = (ids) => ids.map((projectId) => {
    const project = projects[projectId];
    const studio = studioByProject[projectId];
    const hoverPrompt = projectId === 'altadena' && project.heroHover ? '<span class="tile-hover-prompt">Hover over image</span>' : '';
    return `<a class="project-tile project-tile-${projectId} ${projectId === "joinery" ? "project-tile-featured" : ""}" href="project.html?project=${projectId}"><figure><img class="tile-hero-image" src="${project.hero}" alt="${project.title}">${project.heroHover ? `<img class="tile-hover-image" src="${project.heroHover}" alt="">` : ''}${hoverPrompt}<figcaption class="tile-overlay"><strong class="tile-mobile-title">${project.title}</strong><span class="tile-year">${project.yearLabel || project.year}</span>${studio ? `<small class="tile-studio">Studio ${studio}</small>` : ''}</figcaption></figure><h3>${project.title}</h3></a>`;
  }).join('');
  const sections = collection.groups ? collection.groups.map((group) => `<section id="${group.title.toLowerCase().replace(/[^a-z]+/g, '-')}" class="media-section"><header><h2>${group.title}</h2>${group.intro ? `<p>${group.intro}</p>` : ''}</header><div class="portfolio-grid portfolio-grid-${group.title.toLowerCase().replace(/[^a-z]+/g, '-')}">${makeTiles(group.ids)}</div></section>`).join('') : `<section class="media-section"><header><p class="eyebrow">Professional work</p><h2>${collection.title}</h2><p>${collection.intro}</p></header><div class="portfolio-grid">${makeTiles(collection.ids)}</div></section>`;
  const studentStatement = collection === collections.student ? `<div class="collection-statement"><p>${collection.intro}</p></div>` : '';
  const showGrid = () => {
    target.innerHTML = `<section class="collection-hero"><h1>${collection.title}</h1>${studentStatement}</section>${sections}`;
  };
  if (collection === collections.student && typeof setupSketchbook === 'function') {
    setupSketchbook(target, collection, showGrid);
  } else {
    showGrid();
  }
}

// Keep the cover separate from the project notes that follow it.
function projectOpening(project, id) {
  const { hero, detailHero, heroHover, title, year, tools, note, links = [] } = project;
  const details = [
    [project.category === 'Internship' ? 'Practice' : 'Term', year === String(project.completed) ? null : year],
    ['Tools', tools?.replace('Rhino 7', 'Rhino\u00a07')]
  ].filter(([, value]) => value);
  const reference = (label, href) =>
    `<a class="opening-link" href="${href}" target="_blank" rel="noopener">${label}&nbsp;<span aria-hidden="true">↗</span></a>`;
  const recognition = note && project.awardUrl ? reference(note, project.awardUrl) : note;
  const paragraphs = [project.openingDescription || project.description, ...(project.openingText || project.text || [])].filter(Boolean);
  // Keep an existing source link on the phrase it describes, where possible.
  const references = [];
  for (const [label, url] of links) {
    const index = paragraphs.findIndex(p => p.includes(label));
    if (index < 0) references.push(reference(label, url));
    else paragraphs[index] = paragraphs[index].replace(label, reference(label, url));
  }
  return `<section class="project-intro project-intro--${id}" aria-labelledby="project-title">
    <div class="project-page-hero">
      <figure${heroHover ? ' class="project-hero-swap" tabindex="0" role="button" aria-label="Reveal alternate project rendering" aria-pressed="false"' : ''}>
        <img class="project-hero-main" src="${detailHero || hero}" alt="${project.heroAlt || title}" fetchpriority="high">
        ${heroHover ? `<img class="project-hero-hover" src="${heroHover}" alt="">` : ''}
      </figure>
    </div>
    <header class="project-heading">
      <h1 id="project-title">${project.openingTitle || title}</h1>
      <p>${project.projectType || project.category}, ${project.completed || project.yearLabel || year}</p>
    </header>
  </section>
  <section class="project-summary" aria-label="Project details">
      <div>
        ${recognition ? `<p class="project-award">${recognition}</p>` : ''}
        ${project.credits ? `<p class="project-credits">${project.credits}</p>` : ''}
        ${details.length ? `<dl>${details.map(([key, value]) =>
          `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>` : ''}
      </div>
      <div class="project-description">
        ${paragraphs.map(p => `<p>${p}</p>`).join('')}
        ${references.join(' ')}
      </div>
  </section>`;
}

function joineryChapters() {
  return `
  <section class="joinery-concept"><div class="joinery-concept-copy"><p class="eyebrow">01 / Concept</p><h2>Live-Work Walk-Up Housing</h2><p>As the Village faces change through new development from Ball State, the Joinery responds to changing conditions through a form that fits its context while using durable, resilient materials.</p></div><figure class="joinery-parti"><img src="assets/images/joinery-parti-scale.png" alt="Scale, lighting, circulation, user privacy, and public-private parti diagrams"></figure><figure class="joinery-history"><img src="assets/images/joinery-village-timeline.png" alt="Historical Village timeline"></figure></section>
  <div class="joinery-pair">
  <section class="joinery-context"><header><p class="eyebrow">02 / Street view</p><h2>The Joinery Facing the Village</h2></header><figure><img src="assets/images/joinery-render-3.png" alt="Timber balconies above ground-level parking at the street corner"></figure></section>
  <section class="joinery-isonometric"><header><p class="eyebrow">03 / Building systems</p><h2>Spatial planning</h2></header><figure><img src="assets/images/joinery-labeled-isonometric-cropped.png" alt="Labeled isonometric building diagram with solar-assisted HVAC"></figure></section>
  </div>
  <section class="joinery-catalogue"><header><p class="eyebrow">04 / Technical catalogue</p><h2>Drawings + models</h2><p>Hover over an image to study the full drawing.</p></header><div class="joinery-catalogue-grid">
    <div class="joinery-catalogue-item"><img src="assets/images/joinery-physical-model-context.png" alt="Physical model showing the Joinery structure"></div>
    <div class="joinery-catalogue-item" tabindex="0"><figure class="village-photo"><img src="assets/images/joinery-village-historic.png" alt="Historic street scene in the Village"><figcaption>Historic Village Scale</figcaption></figure></div>
    <div class="joinery-catalogue-item"><img src="assets/images/timber-p03-12.jpg" alt="Structural drawing"></div>
    <div class="joinery-catalogue-item"><img src="assets/images/joinery-natural-ventilation-axon.png" alt="Building axonometric explaining natural ventilation"></div>
    <div class="joinery-catalogue-item"><img src="assets/images/joinery-roof-cladding-centered.png" alt="Roof assembly axonometric with material schedule"></div>
    <div class="joinery-catalogue-item"><img src="assets/images/joinery-wall-cladding-centered.png" alt="Wall assembly axonometric with material schedule"></div>
    <div class="joinery-catalogue-item"><img src="assets/images/joinery-hvac-spatial-planning.png" alt="HVAC spatial planning diagram"></div>
    <div class="joinery-catalogue-item"><img src="assets/images/joinery-concept-studies.png" alt="The concept studies"></div>
    <div class="joinery-catalogue-item"><img src="assets/images/joinery-physical-model.png" alt="Physical model photograph"></div>
    <div class="joinery-catalogue-preview" aria-hidden="true"></div>
  </div></section>`;
}

const projectChapters = {
  gallery: [["01 / Concept", "Parti + circulation", [0, 1]], ["02 / Building", "Section + structure", [2, 3]]],
  bolt: [["01 / Envelope", "Street elevation", [0, 1]], ["02 / Material study", "Physical model", [2]], ["03 / Organization", "Floor plans", [3, 4]]],
  highechelon: [["01 / Site + movement", "Floor plans", [0]], ["02 / Study", "Physical model", [1]]],
  uniformed: [["01", "Building study", [0, 1]], ["02", "Parti diagram", [2]], ["03", "Site: Broad Ripple, IN", [3]], ["04", "Visualizations", [4, 5, 6]]],
  steel: [["01 / Manifesto", "Steel as a material and idea", [0]], ["02 / Process", "Tectonic manual + Rhino study", [1, 2]], ["03 / Initial Collage", "Abstract Collage", [3]]],
  tectonics: [["01 / Material study", "Physical model", [0]], ["02 / Section", "Section cuts", [1, 2]]],
  altadena: [["01", "Natural disaster: fire", [0, 1]], ["02", "Exploded axon", [2]], ["03", "Section studies", [3, 4]]],
  mulberry: [["01 / Documentation", "Construction detail drawing", [0]]],
  southbend: [["01 / Site analysis", "Experience map", [0]]],
  childrens: []
};

function narrativeMedia(project, id) {
  const chapters = projectChapters[id] || [];
  const figure = (index) => {
    const [src, alt, layout] = project.media[index];
    const zoomable = id === 'bolt' && (index === 3 || index === 4) ? ' project-image--zoom' : '';
    return `<figure class="project-image ${layout || 'wide'}${zoomable}"><img src="${src}" alt="${alt}"></figure>`;
  };
  if (!chapters.length) return project.media.map((_, index) => figure(index)).join('');
  return chapters.map(([eyebrow, title, indices]) => `<section class="project-chapter"><header><p class="eyebrow">${eyebrow}</p><h2>${title}</h2></header><div class="project-chapter-media">${indices.map(figure).join('')}</div></section>`).join('');
}

function projectPage() {
  const target = document.querySelector('#project-page');
  if (!target) return;
  const id = new URLSearchParams(location.search).get('project') || 'joinery';
  if (id === 'inverse') {
    location.replace('collection.html?collection=student#architectural-studies');
    return;
  }
  const project = projects[id] || projects.joinery;
  document.title = `${project.title} | Dylan Fujii`;
  const opening = projectOpening(project, id);
  if (project === projects.joinery) {
    target.innerHTML = opening + joineryChapters();
    return;
  }
  const images = narrativeMedia(project, id);
  const boardImages = [...(project.boards || [])];
  if (project.boardModel) boardImages.push(project.boardModel);
  const boards = boardImages.map(([src, alt]) =>
    `<figure class="project-board-image${project.boardModel ? ' project-image--zoom' : ''}"${project.boardModel ? ' tabindex="0"' : ''}><img src="${src}" alt="${alt}"></figure>`
  ).join('');
  const boardSection = boards ? `<section class="project-board${project.boardModel ? ' project-board--paired' : ''}"><header><p class="eyebrow">Complete presentation</p><h2>Project Board</h2></header><div>${boards}</div></section>` : '';
  target.innerHTML = opening + (images ? `<section class="project-narrative">${images}</section>` : '') + boardSection;
}

function enableHeroSwaps() {
  document.querySelectorAll('.project-hero-swap').forEach((figure) => {
    const toggle = () => {
      const expanded = figure.classList.toggle('is-hover-revealed');
      figure.setAttribute('aria-pressed', String(expanded));
    };
    figure.addEventListener('click', toggle);
    figure.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      toggle();
    });
  });
}

function constrainImageZoom() {
  const header = document.querySelector('.site-header');
  document.querySelectorAll('.project-image--zoom').forEach((item) => {
    const image = item.querySelector('img');
    if (!image) return;
    const expand = () => {
      // The figure stays put, so only the original rectangle responds to the pointer.
      const chapter = item.closest('.project-chapter, .project-board');
      const frame = chapter.getBoundingClientRect();
      const margin = parseFloat(getComputedStyle(chapter).paddingLeft);
      const bounds = item.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= innerHeight) return collapse();
      const width = image.offsetWidth, height = image.offsetHeight;
      if (!width || !height) return;
      const inset = Math.max(16, innerHeight * .04);
      const top = Math.max(inset, (header?.offsetHeight || 0) + 8);
      const scale = Math.max(1, Math.min(3, (frame.width - 2 * margin) / width, (innerHeight - top - inset) / height));
      const shift = (start, size, min, max) =>
        Math.max(min, Math.min(start - size * (scale - 1) / 2, max - size * scale)) - start;
      const x = shift(bounds.left, width, frame.left + margin, frame.right - margin);
      const y = shift(bounds.top, height, top, innerHeight - inset);
      item.style.setProperty('--zoom-transform', `translate(${x}px, ${y}px) scale(${scale})`);
      item.classList.add('image-expanded');
    };
    const collapse = () => item.classList.remove('image-expanded');
    item.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch' || item.tabIndex < 0) expand();
    });
    item.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch' || item.tabIndex < 0) collapse();
    });
    item.addEventListener('focusin', expand);
    item.addEventListener('focusout', collapse);
    item.addEventListener('keydown', event => {
      if (event.key === 'Escape') item.blur();
    });
    const refresh = () => {
      if (item.classList.contains('image-expanded')) expand();
    };
    window.addEventListener('resize', refresh);
    window.addEventListener('scroll', refresh, { passive: true });
  });
}

function joineryCataloguePreview() {
  document.querySelectorAll('.joinery-catalogue-grid').forEach((grid) => {
    const preview = grid.querySelector('.joinery-catalogue-preview');
    if (!preview) return;
    grid.querySelectorAll('.joinery-catalogue-item').forEach((item) => {
      const image = item.querySelector('img');
      if (!image) return;
      const show = () => {
        preview.replaceChildren(item.firstElementChild.cloneNode(true));
        preview.classList.add('is-visible');
      };
      const hide = () => preview.classList.remove('is-visible');
      item.addEventListener('pointerenter', show);
      item.addEventListener('pointerleave', hide);
      item.addEventListener('focusin', show);
      item.addEventListener('focusout', hide);
    });
  });
}

function protectImages() {
  document.querySelectorAll('img').forEach((image) => { image.draggable = false; });
  document.addEventListener('contextmenu', (event) => {
    if (event.target instanceof HTMLImageElement) event.preventDefault();
  });
}

function backToTop() {
  const button = document.createElement('button');
  button.className = 'back-to-top';
  button.type = 'button';
  button.textContent = 'Back to top ↑';
  button.setAttribute('aria-label', 'Back to top');
  button.addEventListener('click', () => {
    if (document.documentElement.classList.contains('book-open')) return;
    const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: instant ? 'instant' : 'smooth' });
  });
  document.body.append(button);
  const update = () => {
    const visible = document.documentElement.classList.contains('book-open') ? window.scrollY > 0 : window.scrollY > 480;
    button.classList.toggle('is-visible', visible);
    button.inert = !visible;
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

workMenu();
responsiveHeader();
index();
backToTop();
collectionPage();
projectPage();
enableHeroSwaps();
constrainImageZoom();
joineryCataloguePreview();
protectImages();
