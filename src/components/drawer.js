let backdropEl = null;
let panelEl = null;

export function initDrawer(backdrop, panel) {
  backdropEl = backdrop;
  panelEl = panel;

  backdropEl.addEventListener('click', (e) => {
    if (e.target === backdropEl) closeDrawer();
  });
}

export function openDrawer(html) {
  if (!backdropEl || !panelEl) return;
  panelEl.innerHTML = html;
  backdropEl.classList.add('open');
  const closeBtn = panelEl.querySelector('[data-close-drawer]');
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
}

export function closeDrawer() {
  if (!backdropEl) return;
  backdropEl.classList.remove('open');
  if (panelEl) panelEl.innerHTML = '';
}
