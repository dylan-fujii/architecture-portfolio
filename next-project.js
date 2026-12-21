// One link for the whole banner, with no automatic navigation on scroll.
(() => {
  const { sheets } = workOrder(collections.student);
  const id = new URLSearchParams(location.search).get('project') || 'joinery';
  const index = sheets.findIndex(sheet => sheet.id === id);
  if (index < 0) return;

  const next = (index + 1) % sheets.length;
  const { id: nextId, group, anchor } = sheets[next];
  const title = projects[nextId].title;
  const page = String(next + 1).padStart(2, '0');
  // Word counts set the line breaks without duplicating project names.
  const breaks = {
    joinery: [4], gallery: [2], uniformed: [1], bolt: [1], highechelon: [1],
    steel: [2], inverse: [1, 1], altadena: [1]
  };
  const words = title.split(' ');
  const lines = (breaks[nextId] || []).map(count => words.splice(0, count).join(' '));
  lines.push(words.join(' '));
  const image = nextId === 'joinery' ? projects.joinery.hero :
    ['steel', 'tectonics', 'inverse'].includes(nextId)
      ? `assets/transitions/${nextId}-wide.webp` : `assets/sketchbook/${nextId}.webp`;
  const preview = document.createElement('a');
  preview.className = 'next-project';
  preview.href = `collection.html?collection=student#${anchor}`;
  preview.setAttribute('aria-label', `Next project in Work — ${title}`);
  preview.innerHTML = `<div class="next-project-copy">
      <small><span>${page} &nbsp;/</span> ${group}</small>
      <h2 aria-label="${title}">${lines.map(line => `<span>${line}</span>`).join(' ')}</h2>
    </div>
    <figure>
      <img src="${image}" alt="" draggable="false">
      <span class="next-project-label">Next project <span aria-hidden="true">↗</span></span>
    </figure>`;
  document.querySelector('#project-page').append(preview);

  // Fit the ink edges of each line to the same measure. Size the type itself
  // in container units, so the letters keep their proportions on resize.
  const heading = preview.querySelector('h2');
  function fitTitle() {
    const pen = document.createElement('canvas').getContext('2d');
    const style = getComputedStyle(heading);
    pen.font = `${style.fontWeight} 100px ${style.fontFamily}`;
    pen.letterSpacing = '-5px';
    const sizes = lines.map(line => pen.measureText(line.toUpperCase()));
    const scales = sizes.map(m => 100 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight));
    const width = Math.min(95, 62 / scales.reduce((sum, n) => sum + n, 0));
    [...heading.children].forEach((line, i) => {
      line.style.fontSize = `${scales[i] * width}cqi`;
      line.style.marginLeft = `${sizes[i].actualBoundingBoxLeft / 100}em`;
    });
  }
  if (CSS.supports('font-size', '1cqi')) {
    fitTitle();
    document.fonts.ready.then(fitTitle);
  }

  // Dock the floating control in the footer before it crosses the image link.
  const topButton = document.querySelector('.back-to-top');
  document.querySelector('footer').append(topButton);
  const dock = new IntersectionObserver(([entry]) => {
    topButton.classList.toggle('is-docked', entry.isIntersecting);
  }, { rootMargin: '0px 0px 20px' });
  dock.observe(preview.querySelector('.next-project-label'));

  // Record one same-tab activation. The link also works if storage is blocked.
  window.addEventListener('pageshow', () => preview.classList.remove('is-leaving'));
  preview.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    preview.classList.add('is-leaving');
    try {
      sessionStorage.setItem('portfolio-next-spread', JSON.stringify({
        url: preview.href, from: id, time: Date.now()
      }));
    } catch { /* The destination still opens directly. */ }
  });
})();
