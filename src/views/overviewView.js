import { escapeHtml } from '../utils/sanitize.js';
import { formatTime, formatDateTime } from '../utils/formatters.js';
import { STORES } from '../data/storesData.js';
import { resetAlarm } from '../core/securityEngine.js';
import { showToast } from '../components/toast.js';

export function mountOverviewView(container, store, navigateTo) {
  function render() {
    const state = store.getState();
    const isAlarm = state.alarmStatus === 'ACTIVE';
    const isAfter = state.securityMode === 'AFTER_HOURS';
    const onlineCams = state.cameras.filter((c) => c.status === 'ONLINE').length;
    const openIncidents = state.events.filter((e) => e.incidentState === 'OPEN').length;
    const activeStore = STORES.find((s) => s.id === state.settings.activeStoreId) || STORES[0];

    const postureClass = isAlarm ? 'alarm' : isAfter ? 'after-hours' : 'normal';
    const postureTitle = isAlarm
      ? 'CRITICAL INTRUSION ALERT — PERIMETER ALARM ACTIVE'
      : isAfter
        ? 'AFTER-HOURS ARMED POSTURE — PERIMETER PROTECTED'
        : 'NORMAL OPERATING HOURS — DOOR DISARMED';
    const postureDesc = isAlarm
      ? 'Protected front door opened after closing threshold. Local siren latched & operator reset required.'
      : isAfter
        ? `Armed window (${String(state.settings.closingHour).padStart(2, '0')}:00–05:59). Door breach triggers immediate alarm.`
        : `Store hours (${activeStore.hours}). Door activity is logged without sounding perimeter alarm.`;

    const previewCams = state.cameras.slice(0, 4);
    const recentEvents = state.events.slice(0, 6);

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Security Command Center</h2>
          <p class="section-subtitle">${escapeHtml(activeStore.name)} (${escapeHtml(activeStore.code)}) · Last sync ${escapeHtml(formatTime(state.lastSyncTime, { use24Hour: state.settings.use24HourClock }))}</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-sm" data-nav-target="cameras">Camera Wall</button>
          <button class="btn btn-sm" data-nav-target="hardware">Hardware Bench</button>
          <button class="btn btn-sm" data-nav-target="incidents">Incident Center</button>
        </div>
      </div>

      <div class="posture-banner ${postureClass}" role="status" aria-live="assertive">
        <div>
          <div style="font-weight:700; font-size:13.5px;">${escapeHtml(postureTitle)}</div>
          <div style="font-size:12px; color:var(--text-secondary);">${escapeHtml(postureDesc)}</div>
        </div>
        ${isAlarm ? `<button class="btn btn-danger" id="ovResetAlarmBtn">Acknowledge & Reset Alarm</button>` : ''}
      </div>

      <div class="grid-4" style="margin-bottom:12px;">
        <div class="kpi-card">
          <div class="kpi-label"><span>Security Mode</span><span class="pill ${isAfter ? 'pill-amber' : 'pill-green'}">${escapeHtml(state.securityMode)}</span></div>
          <div class="kpi-value">${isAfter ? 'ARMED' : 'NORMAL'}</div>
          <div class="kpi-sub">Hours: ${escapeHtml(activeStore.hours)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Door & Perimeter</span><span class="pill ${state.doorStatus === 'OPEN' ? 'pill-red' : 'pill-green'}">${escapeHtml(state.doorStatus)}</span></div>
          <div class="kpi-value">${isAlarm ? 'ALARM ACTIVE' : 'SECURE'}</div>
          <div class="kpi-sub">Last trigger: ${escapeHtml(state.lastDoorEvent || 'None')}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Camera Network</span><span class="pill pill-blue">ISOLATED</span></div>
          <div class="kpi-value mono">${onlineCams}/${state.cameras.length} ONLINE</div>
          <div class="kpi-sub">${state.cameras.length - onlineCams} offline · Surveillance only</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label"><span>Open Incidents</span><span class="pill ${openIncidents > 0 ? 'pill-red' : 'pill-gray'}">${openIncidents} OPEN</span></div>
          <div class="kpi-value mono">${state.events.length} LOGS</div>
          <div class="kpi-sub">Controller: ${state.devices.esp32Online ? 'ESP32 Online' : 'ESP32 Offline'}</div>
        </div>
      </div>

      <div class="grid-overview">
        <div class="panel">
          <div class="panel-header">
            <span class="panel-title">Surveillance Preview (2x2)</span>
            <button class="btn btn-sm" data-nav-target="cameras">Open All 6 Cameras</button>
          </div>
          <div class="cam-grid layout-2x2">
            ${previewCams
              .map(
                (cam) => `
              <div class="cam-tile ${cam.motionActive ? 'motion' : ''}">
                <div class="cam-frame ${cam.status === 'OFFLINE' ? 'offline' : ''}">
                  <img src="${escapeHtml(cam.image)}" alt="${escapeHtml(cam.id)} ${escapeHtml(cam.name)}" loading="lazy" />
                  <div class="cam-hud-top">
                    <span class="cam-hud-tag">${escapeHtml(cam.id)} · ${escapeHtml(cam.name)}</span>
                    <span class="cam-demo-watermark">SIMULATED DEMO FEED</span>
                  </div>
                  ${cam.motionActive ? `<div class="cam-motion-box"></div>` : ''}
                  <div class="cam-hud-bottom">
                    <span class="pill ${cam.status === 'ONLINE' ? 'pill-green' : 'pill-red'}">${escapeHtml(cam.status)}</span>
                    ${cam.motionActive ? `<span class="pill pill-amber">MOTION (NO ALARM)</span>` : ''}
                  </div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:12px;">
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title">Hardware & Subsystem Health</span>
              <button class="btn btn-sm" data-nav-target="hardware">Inspect</button>
            </div>
            <div class="hw-status-list">
              <div class="hw-status-row"><span>ESP-WROOM-32 MCU</span><span class="pill ${state.devices.esp32Online ? 'pill-green' : 'pill-red'}">${state.devices.esp32Online ? 'ONLINE' : 'OFFLINE'}</span></div>
              <div class="hw-status-row"><span>Magnetic Reed Sensor (GPIO 4)</span><span class="pill ${state.doorStatus === 'OPEN' ? 'pill-amber' : 'pill-green'}">${escapeHtml(state.doorStatus)}</span></div>
              <div class="hw-status-row"><span>Piezo Siren (GPIO 18)</span><span class="pill ${isAlarm ? 'pill-red' : 'pill-gray'}">${isAlarm ? 'SOUNDING' : 'STANDBY'}</span></div>
              <div class="hw-status-row"><span>Mobile Alert Endpoint</span><span class="pill ${state.activeNotification ? 'pill-red' : 'pill-green'}">${state.activeNotification ? 'DISPATCHED' : 'READY'}</span></div>
            </div>
          </div>

          <div class="panel" style="flex:1;">
            <div class="panel-header">
              <span class="panel-title">Recent Security Activity</span>
              <button class="btn btn-sm" data-nav-target="incidents">View All</button>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Time</th><th>Event</th><th>Status</th></tr>
                </thead>
                <tbody>
                  ${recentEvents
                    .map(
                      (ev) => `
                    <tr>
                      <td class="mono" style="font-size:11px; white-space:nowrap;">${escapeHtml(formatDateTime(ev.rawTime, { use24Hour: state.settings.use24HourClock }))}</td>
                      <td>${escapeHtml(ev.event)}</td>
                      <td><span class="pill ${ev.severity === 'CRITICAL' ? 'pill-red' : ev.severity === 'WARNING' ? 'pill-amber' : 'pill-gray'}">${escapeHtml(ev.status)}</span></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-nav-target]').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.navTarget));
    });

    container.querySelector('#ovResetAlarmBtn')?.addEventListener('click', () => {
      if (resetAlarm(store)) {
        showToast('Perimeter alarm acknowledged and reset', 'success');
      }
    });
  }

  store.subscribe(['security', 'cameras', 'events', 'hardware'], render);
  render();
}
