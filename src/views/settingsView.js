import { escapeHtml } from '../utils/sanitize.js';
import { formatBytes } from '../utils/formatters.js';
import { clearAllV2Storage, getStorageUsageBytes } from '../core/storage.js';
import { createSeedEvents } from '../data/seedEvents.js';
import { audioSiren } from '../core/audioSiren.js';
import { openConfirmModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export function mountSettingsView(container, store, onMuteChanged) {
  function render() {
    const state = store.getState();
    const usageBytes = getStorageUsageBytes();

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">System Settings & Diagnostics</h2>
          <p class="section-subtitle">Browser-side diagnostics, preferences, and validated storage management</p>
        </div>
        <span class="pill pill-amber">FRONTEND SIMULATION · NO REAL HARDWARE CONNECTED</span>
      </div>

      <div class="grid-2" style="margin-bottom:12px;">
        <div class="panel">
          <div class="panel-header"><span class="panel-title">Preferences & Operator</span></div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            <label style="display:flex; justify-content:space-between; align-items:center;">
              <span>24-Hour Clock Format</span>
              <input type="checkbox" id="setUse24h" ${state.settings.use24HourClock ? 'checked' : ''} />
            </label>
            <label style="display:flex; justify-content:space-between; align-items:center;">
              <span>Mute Browser Siren Audio</span>
              <input type="checkbox" id="setMuteSiren" ${state.settings.sirenMuted ? 'checked' : ''} />
            </label>
            <div>
              <label class="kpi-label" for="setOperatorId">Operator ID</label>
              <input class="input" id="setOperatorId" value="${escapeHtml(state.operator.id)}" style="width:100%;" />
            </div>
            <button class="btn btn-primary btn-sm" id="setSavePrefsBtn" style="align-self:flex-start;">Save Preferences</button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><span class="panel-title">Live Browser & State Diagnostics</span></div>
          <ul class="hw-spec-list">
            <li><span>Web Audio API</span><strong>${audioSiren.available ? 'Supported' : 'Unavailable'}</strong></li>
            <li><span>localStorage Usage</span><strong class="mono">${formatBytes(usageBytes)}</strong></li>
            <li><span>Persisted Events</span><strong class="mono">${state.events.length} / 100</strong></li>
            <li><span>Active Clock Source</span><strong>${escapeHtml(state.clockMode)}</strong></li>
            <li><span>Simulated Controller</span><strong>${state.devices.esp32Online ? 'ONLINE' : 'OFFLINE'}</strong></li>
          </ul>
          <div style="display:flex; gap:8px; margin-top:12px; flex-wrap:wrap;">
            <button class="btn btn-danger btn-sm" id="setResetDataBtn">Reset All Application Data</button>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><span class="panel-title">Academic Prototype & Simulation Notice</span></div>
        <p style="font-size:12.5px; color:var(--text-secondary);">
          All camera feeds, ESP32 GPIO readings, magnetic door sensor states, and mobile push notifications are simulated locally in the browser.
          No FastAPI backend, MQTT broker, database, or physical hardware is connected in this frontend-only V2 release.
        </p>
      </div>
    `;

    container.querySelector('#setSavePrefsBtn')?.addEventListener('click', () => {
      state.settings.use24HourClock = Boolean(container.querySelector('#setUse24h')?.checked);
      state.settings.sirenMuted = Boolean(container.querySelector('#setMuteSiren')?.checked);
      audioSiren.setMuted(state.settings.sirenMuted);
      const opId = container.querySelector('#setOperatorId')?.value.trim();
      if (opId) state.operator.id = opId;
      store.persistSettings();
      store.emit('clock');
      if (onMuteChanged) onMuteChanged();
      showToast('Settings saved to localStorage', 'success');
    });

    container.querySelector('#setResetDataBtn')?.addEventListener('click', () => {
      openConfirmModal({
        title: 'Reset All Application Data',
        message: 'This clears all persisted events, rules, and preferences and restores default demo seed data.',
        confirmText: 'Reset Everything',
        danger: true,
        onConfirm: () => {
          clearAllV2Storage();
          state.events = createSeedEvents();
          state.alarmStatus = 'INACTIVE';
          state.doorStatus = 'CLOSED';
          state.activeNotification = null;
          audioSiren.stop();
          store.persistEvents();
          store.emit('events');
          store.emit('security');
          showToast('Application data reset to clean defaults', 'warning');
          render();
        }
      });
    });
  }

  store.subscribe(['events', 'security'], render);
  render();
}
