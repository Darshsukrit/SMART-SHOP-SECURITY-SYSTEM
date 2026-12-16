import { escapeHtml } from '../utils/sanitize.js';

let backdropEl = null;
let dialogEl = null;
let onCloseCb = null;

export function initModal(backdrop, dialog) {
  backdropEl = backdrop;
  dialogEl = dialog;

  backdropEl.addEventListener('click', (e) => {
    if (e.target === backdropEl) closeModal();
  });
}

export function openModal(html, { wide = false, onClose = null } = {}) {
  if (!backdropEl || !dialogEl) return;
  dialogEl.className = wide ? 'modal-dialog fullscreen-cam' : 'modal-dialog';
  dialogEl.innerHTML = html;
  onCloseCb = onClose;
  backdropEl.classList.add('open');

  const closeBtn = dialogEl.querySelector('[data-close-modal]');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }
}

export function closeModal() {
  if (!backdropEl) return;
  backdropEl.classList.remove('open');
  if (dialogEl) dialogEl.innerHTML = '';
  if (onCloseCb) {
    const cb = onCloseCb;
    onCloseCb = null;
    cb();
  }
}

export function openConfirmModal({ title, message, confirmText = 'Confirm', danger = true, onConfirm }) {
  openModal(`
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <h3 style="font-size:15px; font-weight:700;">${escapeHtml(title)}</h3>
      <button class="btn btn-sm" data-close-modal aria-label="Close modal">Close</button>
    </div>
    <p style="color:var(--text-secondary); margin-bottom:16px; font-size:13px;">${escapeHtml(message)}</p>
    <div style="display:flex; justify-content:flex-end; gap:8px;">
      <button class="btn" data-close-modal>Cancel</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="modalConfirmActionBtn">${escapeHtml(confirmText)}</button>
    </div>
  `);

  const btn = document.getElementById('modalConfirmActionBtn');
  if (btn) {
    btn.addEventListener('click', () => {
      closeModal();
      if (onConfirm) onConfirm();
    });
  }
}
