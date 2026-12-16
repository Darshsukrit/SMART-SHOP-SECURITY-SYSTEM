import { escapeHtml } from '../utils/sanitize.js';

let containerEl = null;

export function initToasts(el) {
  containerEl = el;
}

/**
 * @param {string} message
 * @param {'info'|'success'|'warning'|'danger'} [variant]
 * @param {number} [durationMs]
 */
export function showToast(message, variant = 'info', durationMs = 3400) {
  if (!containerEl) return;
  const el = document.createElement('div');
  el.className = `toast-item ${variant}`;
  el.setAttribute('role', 'status');
  el.innerHTML = escapeHtml(message);
  containerEl.appendChild(el);

  setTimeout(() => {
    el.remove();
  }, durationMs);
}
