// Only the explicit link continues to Work. The preview remains a figure.
(() => {
  const { sheets } = workOrder(collections.student);
  const id = new URLSearchParams(location.search).get('project') || 'joinery';
  const index = sheets.findIndex(sheet => sheet.id === id);
  if (index < 0) return;

  const next = (index + 1) % sheets.length;
  const { id: nextId, group, anchor } = sheets[next];
  const title = projects[nextId].title;
  const page = String(next + 1).padStart(2, '0');
  const preview = document.createElement('section');
  preview.className = 'next-project';
  preview.innerHTML = `<div class="next-project-copy">
      <small>${page} &nbsp;/&nbsp; ${group}</small>
      <a class="next-project-button" href="collection.html?collection=student#${anchor}"
         aria-label="Next project in Work — ${title}">Next project <span aria-hidden="true">↗</span></a>
    </div>
    <figure><img src="assets/sketchbook/${nextId}.webp" alt="" draggable="false">
      <figcaption>${title}</figcaption>
    </figure>`;
  document.querySelector('#project-page').append(preview);

  // Record a single same-tab button activation. The link also works if storage is blocked.
  const button = preview.querySelector('a');
  button.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    try {
      sessionStorage.setItem('portfolio-next-spread', JSON.stringify({
        url: button.href, from: id, time: Date.now()
      }));
    } catch { /* The destination still opens directly. */ }
  });
})();
