import { escapeHtml } from '../utils/sanitize.js';
import { HARDWARE_COMPONENTS } from '../data/hardwareData.js';
import { openModal, closeModal } from './modal.js';

const SECTIONS = [
  { id: 'overview', title: 'Overview — Security Command Center', keywords: 'dashboard summary status' },
  { id: 'cameras', title: 'Camera Network', keywords: 'cctv video cam surveillance' },
  { id: 'access', title: 'Access & Sensors', keywords: 'door reed switch perimeter schedule' },
  { id: 'incidents', title: 'Incident Center', keywords: 'events log audit alert' },
  { id: 'hardware', title: 'Devices & Hardware', keywords: 'esp32 circuit breadboard buzzer gpio' },
  { id: 'operations', title: 'Operations — Rules & Automation', keywords: 'rules if then schedule' },
  { id: 'analytics', title: 'Analytics', keywords: 'charts metrics trends' },
  { id: 'reports', title: 'Reports & Exports', keywords: 'csv json print daily weekly' },
  { id: 'settings', title: 'System Settings & Diagnostics', keywords: 'config storage audio mute' }
];

export function openGlobalSearch(store, navigateTo) {
  const state = store.getState();

  openModal(`
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <span class="panel-title">Global Search</span>
      <span class="kbd-hint">ESC</span>
    </div>
    <input id="globalSearchInput" class="input" style="width:100%; margin-bottom:10px;" placeholder="Search sections, cameras (CAM-01), hardware (ESP32), or incidents..." autofocus />
    <div id="globalSearchResults" style="display:flex; flex-direction:column; gap:4px; max-height:340px; overflow-y:auto;"></div>
  `);

  const input = document.getElementById('globalSearchInput');
  const resultsEl = document.getElementById('globalSearchResults');

  function renderResults(query) {
    const q = query.trim().toLowerCase();
    const items = [];

    for (const s of SECTIONS) {
      if (!q || s.title.toLowerCase().includes(q) || s.keywords.includes(q)) {
        items.push({ type: 'SECTION', label: s.title, action: () => navigateTo(s.id) });
      }
    }

    for (const cam of state.cameras) {
      if (q && (`${cam.id} ${cam.name} ${cam.zone}`).toLowerCase().includes(q)) {
        items.push({
          type: 'CAMERA',
          label: `${cam.id} — ${cam.name} (${cam.status})`,
          action: () => {
            state.ui.selectedCameraId = cam.id;
            navigateTo('cameras');
          }
        });
      }
    }

    for (const comp of Object.values(HARDWARE_COMPONENTS)) {
      if (q && (`${comp.id} ${comp.title} ${comp.tag}`).toLowerCase().includes(q)) {
        items.push({
          type: 'DEVICE',
          label: `${comp.title} (${comp.tag})`,
          action: () => {
            state.selectedHwComponent = comp.id;
            navigateTo('hardware');
            store.emit('hardware');
          }
        });
      }
    }

    if (q) {
      for (const ev of state.events.slice(0, 40)) {
        if (`${ev.id} ${ev.event} ${ev.source} ${ev.category}`.toLowerCase().includes(q)) {
          items.push({
            type: 'EVENT',
            label: `${ev.id}: ${ev.event}`,
            action: () => {
              state.ui.selectedIncidentId = ev.id;
              navigateTo('incidents');
            }
          });
        }
      }
    }

    if (items.length === 0) {
      resultsEl.innerHTML = `<div style="padding:14px; color:var(--text-muted); text-align:center;">No matching sections, devices, or events.</div>`;
      return;
    }

    resultsEl.innerHTML = items
      .slice(0, 14)
      .map(
        (item, idx) => `
      <button class="btn" data-search-idx="${idx}" style="justify-content:space-between; width:100%; text-align:left;">
        <span>${escapeHtml(item.label)}</span>
        <span class="pill pill-gray">${escapeHtml(item.type)}</span>
      </button>
    `
      )
      .join('');

    resultsEl.querySelectorAll('[data-search-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.searchIdx);
        closeModal();
        items[idx]?.action();
      });
    });
  }

  renderResults('');
  input?.focus();
  input?.addEventListener('input', (e) => renderResults(e.target.value));
}
