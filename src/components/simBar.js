import { setSimulatedTime, setLiveClock } from '../core/clock.js';
import {
  evaluateSecurityMode,
  openDoor,
  closeDoor,
  resetAlarm,
  simulateCameraMotion,
  toggleCameraStatus,
  toggleDeviceStatus,
  createSecurityEvent
} from '../core/securityEngine.js';
import { showToast } from './toast.js';

export function renderSimBar(mountEl, store) {
  mountEl.innerHTML = `
    <span class="sim-bar-label">Simulation Harness</span>
    <button class="btn btn-sm" id="simOpenDoor">Door Open</button>
    <button class="btn btn-sm" id="simCloseDoor">Door Close</button>
    <button class="btn btn-sm" id="simAfterHours">Time: 23:15 (After-Hours)</button>
    <button class="btn btn-sm" id="simNormalHours">Time: 14:30 (Normal)</button>
    <button class="btn btn-sm" id="simLiveClock">Live Clock</button>
    <button class="btn btn-sm" id="simCamMotion">CAM-01 Motion</button>
    <button class="btn btn-sm" id="simToggleCam">Toggle CAM-02</button>
    <button class="btn btn-sm" id="simToggleEsp">Toggle ESP32</button>
    <button class="btn btn-sm" id="simSampleEvent">Sample Event</button>
    <button class="btn btn-sm btn-danger" id="simResetAlarm">Reset Alarm</button>
  `;

  mountEl.querySelector('#simOpenDoor')?.addEventListener('click', () => {
    if (openDoor(store)) {
      const alarm = store.getState().alarmStatus === 'ACTIVE';
      showToast(alarm ? 'Door opened in AFTER_HOURS — ALARM ACTIVE' : 'Door opened in NORMAL mode', alarm ? 'danger' : 'info');
    }
  });

  mountEl.querySelector('#simCloseDoor')?.addEventListener('click', () => {
    if (closeDoor(store)) {
      showToast('Protected door closed', 'success');
    }
  });

  mountEl.querySelector('#simAfterHours')?.addEventListener('click', () => {
    setSimulatedTime(store, 23, 15);
    evaluateSecurityMode(store);
    showToast('Simulated clock set to 23:15 (AFTER_HOURS)', 'warning');
  });

  mountEl.querySelector('#simNormalHours')?.addEventListener('click', () => {
    setSimulatedTime(store, 14, 30);
    evaluateSecurityMode(store);
    showToast('Simulated clock set to 14:30 (NORMAL)', 'info');
  });

  mountEl.querySelector('#simLiveClock')?.addEventListener('click', () => {
    setLiveClock(store);
    evaluateSecurityMode(store);
    showToast('Reverted to live computer clock', 'info');
  });

  mountEl.querySelector('#simCamMotion')?.addEventListener('click', () => {
    if (simulateCameraMotion(store, 'CAM-01')) {
      showToast('CAM-01 motion logged (alarm isolated)', 'warning');
    }
  });

  mountEl.querySelector('#simToggleCam')?.addEventListener('click', () => {
    toggleCameraStatus(store, 'CAM-02');
    const cam = store.getState().cameras.find((c) => c.id === 'CAM-02');
    showToast(`CAM-02 is now ${cam?.status}`, cam?.status === 'OFFLINE' ? 'warning' : 'success');
  });

  mountEl.querySelector('#simToggleEsp')?.addEventListener('click', () => {
    toggleDeviceStatus(store, 'esp32Online');
    const online = store.getState().devices.esp32Online;
    showToast(`ESP32 controller ${online ? 'reconnected' : 'disconnected (simulated)'}`, online ? 'success' : 'danger');
  });

  mountEl.querySelector('#simSampleEvent')?.addEventListener('click', () => {
    createSecurityEvent(store, {
      category: 'System',
      event: 'Operator ran simulated perimeter diagnostics check',
      source: 'System',
      zone: 'Core MCU',
      severity: 'INFO',
      status: 'Normal'
    });
    showToast('Sample diagnostic event recorded', 'info');
  });

  mountEl.querySelector('#simResetAlarm')?.addEventListener('click', () => {
    if (resetAlarm(store)) {
      showToast('Active alarm manually reset by operator', 'success');
    } else {
      showToast('No active alarm to reset', 'info');
    }
  });
}
