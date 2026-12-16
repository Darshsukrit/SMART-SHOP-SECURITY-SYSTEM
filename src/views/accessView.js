import { escapeHtml } from '../utils/sanitize.js';
import { formatDateTime, formatDuration } from '../utils/formatters.js';
import { openDoor, closeDoor, resetAlarm } from '../core/securityEngine.js';
import { getEffectiveDate } from '../core/clock.js';
import { showToast } from '../components/toast.js';

export function mountAccessView(container, store) {
  function render() {
    const state = store.getState();
    const isOpen = state.doorStatus === 'OPEN';
    const isAfter = state.securityMode === 'AFTER_HOURS';
    const isAlarm = state.alarmStatus === 'ACTIVE';
    const doorEvents = state.events.filter((e) => e.source === 'Door Sensor' || e.category.includes('Alarm')).slice(0, 8);

    const openDurationSec =
      isOpen && state.doorOpenedAt
        ? Math.max(0, Math.floor((getEffectiveDate(state).getTime() - state.doorOpenedAt) / 1000))
        : 0;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Access & Perimeter Sensors</h2>
          <p class="section-subtitle">Magnetic reed contact switch, arming schedule, and primary intrusion trigger</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-sm" id="accOpenDoor" ${isOpen ? 'disabled' : ''}>Simulate Door Open</button>
          <button class="btn btn-sm" id="accCloseDoor" ${!isOpen ? 'disabled' : ''}>Simulate Door Close</button>
          <button class="btn btn-sm btn-danger" id="accResetAlarm" ${!isAlarm ? 'disabled' : ''}>Manual Reset Alarm</button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:12px;">
        <div class="kpi-card">
          <div class="kpi-label">Door State</div>
          <div class="kpi-value" style="color:${isOpen ? 'var(--status-red)' : 'var(--status-green)'};">${escapeHtml(state.doorStatus)}</div>
          <div class="kpi-sub">${isOpen ? 'Magnetic contact separated' : 'Magnetic contact continuous'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Open Duration</div>
          <div class="kpi-value mono" id="accOpenDurationVal">${formatDuration(openDurationSec)}</div>
          <div class="kpi-sub">${isOpen ? 'Counting active open interval' : 'Door currently closed'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Arming Mode</div>
          <div class="kpi-value" style="color:${isAfter ? 'var(--status-amber)' : 'var(--status-green)'};">${escapeHtml(state.securityMode)}</div>
          <div class="kpi-sub">Schedule: ${String(state.settings.closingHour).padStart(2, '0')}:00–05:59 Armed</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Perimeter Alarm</div>
          <div class="kpi-value" style="color:${isAlarm ? 'var(--status-red)' : 'var(--text-secondary)'};">${escapeHtml(state.alarmStatus)}</div>
          <div class="kpi-sub">${isAlarm ? 'Latched — manual reset required' : 'Standby'}</div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:12px;">
        <div class="panel">
          <div class="panel-header">
            <span class="panel-title">Magnetic Reed Switch Visualization</span>
            <span class="pill ${isOpen ? 'pill-red' : 'pill-green'}">${isOpen ? 'CIRCUIT BROKEN' : 'CLOSED LOOP'}</span>
          </div>
          <div class="door-diagram-container">
            <div class="door-frame-visual">
              <div class="sensor-unit sensor-frame">
                <div class="sensor-led ${isOpen ? 'alert' : ''}"></div>
                <span>FRAME SENSOR</span>
              </div>
              <div class="sensor-unit sensor-door"><span>DOOR MAGNET</span></div>
              <div class="door-leaf ${isOpen ? 'open' : ''}">
                <div class="door-handle"></div>
                <span>PROTECTED DOOR</span>
              </div>
            </div>
            <div style="flex:1; min-width:200px;">
              <ul class="hw-spec-list">
                <li><span>Zone</span><strong>Zone 1 · Front Entrance</strong></li>
                <li><span>GPIO Input</span><strong class="mono">ESP32 GPIO 4</strong></li>
                <li><span>Circuit Continuity</span><strong style="color:${isOpen ? 'var(--status-red)' : 'var(--status-green)'};">${isOpen ? 'BROKEN (3.3V)' : 'CONTINUOUS (0V)'}</strong></li>
                <li><span>After-Hours Trigger</span><strong>${isAfter ? 'ARMED (Active)' : 'DISARMED (Normal)'}</strong></li>
                <li><span>Last Sensor Event</span><strong>${escapeHtml(state.lastDoorEvent || 'None')}</strong></li>
              </ul>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <span class="panel-title">Door & Alarm History</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Time</th><th>Event</th><th>Status</th></tr></thead>
              <tbody>
                ${doorEvents
                  .map(
                    (ev) => `
                  <tr>
                    <td class="mono" style="font-size:11px; white-space:nowrap;">${escapeHtml(formatDateTime(ev.rawTime, { use24Hour: state.settings.use24HourClock }))}</td>
                    <td>${escapeHtml(ev.event)}</td>
                    <td><span class="pill ${ev.severity === 'CRITICAL' ? 'pill-red' : 'pill-gray'}">${escapeHtml(ev.status)}</span></td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#accOpenDoor')?.addEventListener('click', () => {
      openDoor(store);
      showToast(store.getState().alarmStatus === 'ACTIVE' ? 'Door opened after hours — ALARM ACTIVE' : 'Door opened (Normal hours)', store.getState().alarmStatus === 'ACTIVE' ? 'danger' : 'info');
    });
    container.querySelector('#accCloseDoor')?.addEventListener('click', () => {
      closeDoor(store);
      showToast('Door closed', 'success');
    });
    container.querySelector('#accResetAlarm')?.addEventListener('click', () => {
      if (resetAlarm(store)) showToast('Alarm manually reset', 'success');
    });
  }

  function tickDuration() {
    const state = store.getState();
    if (state.ui.activeSection !== 'access' || state.doorStatus !== 'OPEN' || !state.doorOpenedAt) return;
    const el = document.getElementById('accOpenDurationVal');
    if (el) {
      const sec = Math.max(0, Math.floor((getEffectiveDate(state).getTime() - state.doorOpenedAt) / 1000));
      el.textContent = formatDuration(sec);
    }
  }

  store.subscribe(['security', 'events'], render);
  store.subscribe('clock', tickDuration);
  render();
}
