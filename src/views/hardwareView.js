import { escapeHtml } from '../utils/sanitize.js';
import { HARDWARE_COMPONENTS } from '../data/hardwareData.js';
import { setSimulatedTime } from '../core/clock.js';
import {
  evaluateSecurityMode,
  openDoor,
  closeDoor,
  resetAlarm,
  toggleDeviceStatus
} from '../core/securityEngine.js';
import { showToast } from '../components/toast.js';

export function mountHardwareView(container, store) {
  let autoFlowTimer = null;

  function stopAutoFlow() {
    if (autoFlowTimer) {
      clearTimeout(autoFlowTimer);
      autoFlowTimer = null;
    }
    const state = store.getState();
    if (state.autoFlowRunning) {
      state.autoFlowRunning = false;
    }
  }

  function startAutoFlow() {
    const state = store.getState();
    if (state.autoFlowRunning) {
      stopAutoFlow();
      render();
      return;
    }

    state.autoFlowRunning = true;
    showToast('Started 15-second automated hardware flow demo', 'info');

    setSimulatedTime(store, 14, 30);
    evaluateSecurityMode(store);
    closeDoor(store);
    state.selectedHwComponent = 'power';
    render();

    autoFlowTimer = setTimeout(() => {
      state.selectedHwComponent = 'esp32';
      render();
      autoFlowTimer = setTimeout(() => {
        setSimulatedTime(store, 23, 15);
        evaluateSecurityMode(store);
        state.selectedHwComponent = 'door';
        render();
        autoFlowTimer = setTimeout(() => {
          openDoor(store);
          state.selectedHwComponent = 'buzzer';
          render();
          autoFlowTimer = setTimeout(() => {
            state.selectedHwComponent = 'phone';
            render();
            autoFlowTimer = setTimeout(() => {
              resetAlarm(store);
              closeDoor(store);
              state.selectedHwComponent = 'esp32';
              stopAutoFlow();
              render();
              showToast('Auto flow demonstration complete', 'success');
            }, 3500);
          }, 3000);
        }, 3000);
      }, 2800);
    }, 2500);
  }

  function renderInspector(state) {
    const comp = HARDWARE_COMPONENTS[state.selectedHwComponent] || HARDWARE_COMPONENTS.esp32;
    const live = comp.getLiveStatus(state);

    return `
      <div class="panel" id="hwInspectorCard">
        <div class="panel-header">
          <span class="panel-title">Component Inspector — ${escapeHtml(comp.title)}</span>
          <span class="pill pill-blue">${escapeHtml(comp.tag)}</span>
        </div>
        <div class="hw-info-3col-grid">
          <div>
            <div class="hw-info-col-heading">LIVE STATE & ELECTRICAL READINGS</div>
            <ul class="hw-spec-list">
              ${Object.entries(live)
                .map(([k, v]) => `<li><span>${escapeHtml(k)}</span><strong style="color:#38bdf8;">${escapeHtml(v)}</strong></li>`)
                .join('')}
            </ul>
          </div>
          <div>
            <div class="hw-info-col-heading">TECHNICAL SPECIFICATIONS</div>
            <ul class="hw-spec-list">
              ${Object.entries(comp.specs)
                .map(([k, v]) => `<li><span>${escapeHtml(k)}</span><strong>${escapeHtml(v)}</strong></li>`)
                .join('')}
            </ul>
          </div>
          <div>
            <div class="hw-info-col-heading">SYSTEM ROLE & RESPONSIBILITIES</div>
            <ul class="hw-resp-list">
              ${comp.responsibilities.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    const state = store.getState();
    const isAlarm = state.alarmStatus === 'ACTIVE';
    const isAfter = state.securityMode === 'AFTER_HOURS';
    const isOpen = state.doorStatus === 'OPEN';
    const isCircuit = state.hwViewMode === 'circuit';
    const onlineCams = state.cameras.filter((c) => c.status === 'ONLINE').length;

    const sel = (id) => (state.selectedHwComponent === id ? 'selected' : '');

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Devices & Hardware Architecture</h2>
          <p class="section-subtitle">Interactive ESP-WROOM-32 system logic, GPIO pinout, and breadboard circuit wiring</p>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn btn-sm ${!isCircuit ? 'btn-primary' : ''}" id="btnHwSystemView">System View</button>
          <button class="btn btn-sm ${isCircuit ? 'btn-primary' : ''}" id="btnHwCircuitView">Circuit / Breadboard</button>
          <button class="btn btn-sm ${state.autoFlowRunning ? 'btn-danger' : ''}" id="btnHwAutoFlow">${state.autoFlowRunning ? 'Stop Auto Flow' : 'Auto Flow Demo'}</button>
          <button class="btn btn-sm" id="btnHwResetView">Reset View</button>
        </div>
      </div>

      <div class="hw-top-layout-grid">
        <div class="hw-canvas-container">
          <div class="hw-board-banner">
            <div class="hw-banner-left">
              <span class="hw-chip-led ${isAlarm ? 'alert' : ''}"></span>
              <span class="hw-board-title">${isCircuit ? 'CIRCUIT & BREADBOARD VIEW · PHYSICAL PROTOTYPE WIRING' : 'SYSTEM ARCHITECTURE VIEW · LOGICAL SIGNAL FLOW'}</span>
            </div>
            <span class="pill ${isAlarm ? 'pill-red' : isAfter ? 'pill-amber' : 'pill-green'}">
              ${isAlarm ? 'STATE: ALARM ACTIVE' : isAfter ? 'STATE: ARMED (AFTER-HOURS)' : 'STATE: NORMAL MONITORING'}
            </span>
          </div>

          <!-- VIEW 1: SYSTEM VIEW -->
          <div class="hw-view-container ${!isCircuit ? 'active' : ''}">
            <div class="hw-system-scroll">
              <div class="hw-system-stage">
                <svg class="hw-system-svg" viewBox="0 0 900 480">
                  <defs>
                    <marker id="sysArrowGreen" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#10b981"/></marker>
                    <marker id="sysArrowRed" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#ef4444"/></marker>
                    <marker id="sysArrowBlue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#38bdf8"/></marker>
                  </defs>
                  <path class="sys-flow-line sys-line-cctv" d="M 330 75 L 560 75" marker-end="url(#sysArrowBlue)"/>
                  <path class="sys-flow-line" stroke="${isAlarm ? '#ef4444' : '#10b981'}" d="M 330 205 L 460 205" marker-end="url(#sysArrowGreen)"/>
                  <path class="sys-flow-line" stroke="${isAlarm ? '#ef4444' : '#475569'}" d="M 540 265 L 540 300 L 205 300 L 205 335" marker-end="url(#sysArrowRed)"/>
                  <path class="sys-flow-line sys-line-network" d="M 680 265 L 680 300 L 520 300 L 520 335" marker-end="url(#sysArrowBlue)"/>
                  <path class="sys-flow-line sys-line-wireless" d="M 630 380 L 680 380" marker-end="url(#sysArrowBlue)" stroke-dasharray="6 4"/>
                  ${isAlarm ? `<circle r="4.5" fill="#ef4444"><animateMotion dur="1.2s" repeatCount="indefinite" path="M 540 265 L 540 300 L 205 300 L 205 335"/></circle>` : ''}
                  ${isAlarm ? `<circle r="4.5" fill="#818cf8"><animateMotion dur="1.4s" repeatCount="indefinite" path="M 630 380 L 680 380"/></circle>` : ''}
                </svg>

                <div class="sys-blocks-layer">
                  <button type="button" class="sys-block-card ${sel('cctv')}" data-component="cctv" style="left:70px; top:30px; width:260px;">
                    <div class="sys-block-header"><span class="sys-block-tag">SURVEILLANCE BRANCH</span><span class="hw-node-status-led"></span></div>
                    <div class="sys-block-title">CCTV CAMERA (${onlineCams}/${state.cameras.length})</div>
                    <div class="sys-block-desc">24/7 Optical Video Stream & Surveillance</div>
                    <span class="pill pill-blue">ISOLATED FROM ALARM</span>
                  </button>

                  <div class="sys-block-card" style="left:560px; top:30px; width:270px;">
                    <div class="sys-block-header"><span class="sys-block-tag">RECORDING STORAGE</span></div>
                    <div class="sys-block-title">CCTV MONITORING / NVR</div>
                    <div class="sys-block-desc">Simulated Continuous Recording Hub</div>
                    <span class="pill pill-gray">STREAM ACTIVE</span>
                  </div>

                  <button type="button" class="sys-block-card ${sel('door')}" data-component="door" style="left:70px; top:155px; width:260px;">
                    <div class="sys-block-header"><span class="sys-block-tag">INPUT SENSOR</span><span class="hw-node-status-led ${isOpen && isAfter ? 'alert' : ''}"></span></div>
                    <div class="sys-block-title">DOOR SENSOR (GPIO 4)</div>
                    <div class="sys-block-desc">Magnetic Contact on Protected Door</div>
                    <span class="pill ${isOpen ? (isAfter ? 'pill-red' : 'pill-amber') : 'pill-green'}">${isOpen ? (isAfter ? 'OPEN (BREACH)' : 'OPEN (NORMAL)') : 'CLOSED (ARMED)'}</span>
                  </button>

                  <button type="button" class="sys-block-card ${sel('esp32')} ${isAlarm ? 'alert-active' : ''}" data-component="esp32" style="left:460px; top:145px; width:370px;">
                    <div class="sys-block-header"><span class="sys-block-tag">DECISION CONTROLLER</span><span class="hw-node-status-led ${isAlarm ? 'alert' : ''}"></span></div>
                    <div class="sys-block-title">ESP-WROOM-32 CONTROLLER</div>
                    <div class="sys-block-rule-box">
                      <span>• &lt; 23:00: Normal (No Alarm)</span>
                      <span>• &ge; 23:00: ARMED (Triggers Alarm on Open)</span>
                    </div>
                    <span class="pill ${isAlarm ? 'pill-red' : isAfter ? 'pill-amber' : 'pill-green'}">${isAlarm ? 'ALARM PROCESSING' : isAfter ? 'ARMED (AFTER-HOURS)' : 'MONITORING MODE'}</span>
                  </button>

                  <button type="button" class="sys-block-card ${sel('buzzer')}" data-component="buzzer" style="left:70px; top:335px; width:260px;">
                    <div class="sys-block-header"><span class="sys-block-tag">AUDIBLE ALARM</span><span class="hw-node-status-led ${isAlarm ? 'alert' : 'standby'}"></span></div>
                    <div class="sys-block-title">BUZZER / SIREN (GPIO 18)</div>
                    <div class="sys-block-desc">Local 95 dB Acoustic Warning</div>
                    <span class="pill ${isAlarm ? 'pill-red' : 'pill-gray'}">${isAlarm ? 'ACTIVE (95 dB)' : 'STANDBY'}</span>
                  </button>

                  <button type="button" class="sys-block-card ${sel('wifi')}" data-component="wifi" style="left:420px; top:335px; width:210px;">
                    <div class="sys-block-header"><span class="sys-block-tag">COMMUNICATION</span><span class="hw-node-status-led ${isAlarm ? 'alert' : ''}"></span></div>
                    <div class="sys-block-title">WI-FI NETWORK</div>
                    <div class="sys-block-desc">IoT Alert Dispatch</div>
                    <span class="pill ${isAlarm ? 'pill-red' : 'pill-blue'}">${isAlarm ? 'DISPATCHING' : 'CONNECTED'}</span>
                  </button>

                  <button type="button" class="sys-block-card ${sel('phone')}" data-component="phone" style="left:680px; top:335px; width:200px;">
                    <div class="sys-block-header"><span class="sys-block-tag">ALERT RECEIVER</span><span class="hw-node-status-led ${isAlarm ? 'alert' : ''}"></span></div>
                    <div class="sys-block-title">PHONE ALERT</div>
                    <div class="sys-block-desc">Owner Push Receiver</div>
                    <span class="pill ${isAlarm ? 'pill-red' : 'pill-green'}">${isAlarm ? 'ALERT SENT' : 'READY'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- VIEW 2: CIRCUIT / BREADBOARD VIEW -->
          <div class="hw-view-container ${isCircuit ? 'active' : ''}">
            <div class="hw-circuit-zoom-bar">
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="font-size:11.5px; color:var(--text-secondary);">Circuit Zoom:</span>
                <button class="btn btn-sm" id="btnCircuitZoomOut">-</button>
                <button class="btn btn-sm" id="btnCircuitZoomReset">100%</button>
                <button class="btn btn-sm" id="btnCircuitZoomIn">+</button>
                <span class="mono" style="font-size:11.5px;">${Math.round(state.circuitZoom * 100)}%</span>
              </div>
              <span style="font-size:11px; color:var(--text-muted);">Click any module to inspect pinout & readings</span>
            </div>

            <div class="hw-circuit-viewport" id="hwCircuitViewport">
              <div class="hw-circuit-canvas-inner" style="transform:scale(${state.circuitZoom});">
                <svg class="hw-circuit-svg" viewBox="0 0 900 480">
                  <defs>
                    <pattern id="breadboardHoles" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
                      <circle cx="8" cy="8" r="1.5" fill="#1e293b" opacity="0.7"/>
                    </pattern>
                  </defs>
                  <rect x="0" y="0" width="900" height="480" fill="url(#breadboardHoles)"/>
                  <path class="phys-wire wire-green" d="M 190 220 L 270 220 L 270 230 L 370 230"/>
                  <path class="phys-wire wire-orange" d="M 170 380 L 300 380 L 300 290 L 370 290"/>
                  <path class="phys-wire wire-orange" d="M 170 380 L 250 380 L 250 200 L 190 200"/>
                  <path class="phys-wire wire-black" d="M 170 410 L 320 410 L 320 320 L 370 320"/>
                  <path class="phys-wire wire-black" d="M 170 410 L 230 410 L 230 240 L 190 240"/>
                  <path class="phys-wire wire-black" d="M 320 410 L 610 410 L 610 395"/>
                  <path class="phys-wire ${isAlarm ? 'wire-red-active' : 'wire-red-inactive'}" d="M 540 260 L 610 260 L 610 365"/>
                  <path class="phys-wire wire-blue" d="M 540 200 L 670 200"/>
                  <path class="phys-wire wire-blue-dashed" d="M 770 240 L 770 340" stroke-dasharray="6 4"/>
                  <path class="phys-wire wire-cctv-cable" d="M 190 85 L 430 85" stroke-dasharray="8 4"/>
                  ${isAlarm ? `<circle r="4" fill="#ef4444"><animateMotion dur="1s" repeatCount="indefinite" path="M 540 260 L 610 260 L 610 365"/></circle>` : ''}
                </svg>

                <div class="phys-modules-layer">
                  <button type="button" class="phys-module-card ${sel('cctv')}" data-component="cctv" style="left:35px; top:40px; width:165px;">
                    <div class="phys-mod-badge">SURVEILLANCE</div>
                    <div class="phys-mod-name">1080p CCTV CAM-01</div>
                    <div class="phys-pin-entry"><span class="phys-pin-dot pin-blue"></span><span>RTSP (SIMULATED)</span></div>
                  </button>

                  <div class="phys-module-card" style="left:440px; top:45px; width:165px;">
                    <div class="phys-mod-badge">LOCAL RECORDING</div>
                    <div class="phys-mod-name">24/7 NVR Hub</div>
                    <div class="phys-pin-entry"><span class="phys-pin-dot pin-blue"></span><span>IP IN (ISOLATED)</span></div>
                  </div>

                  <button type="button" class="phys-module-card ${sel('door')}" data-component="door" style="left:35px; top:165px; width:165px;">
                    <div class="phys-mod-badge">DOOR SENSOR</div>
                    <div class="phys-mod-name">Magnetic Switch</div>
                    <div class="phys-reed-switch-art"><span class="phys-magnet-block">MAGNET</span><span class="phys-switch-block">REED</span></div>
                    <div class="phys-pin-entry"><span class="phys-pin-dot ${isOpen ? (isAfter ? 'pin-red' : 'pin-orange') : 'pin-green'}"></span><span>GPIO 4 SIGNAL</span></div>
                  </button>

                  <button type="button" class="phys-module-card ${sel('esp32')} ${isAlarm ? 'alert-active' : ''}" data-component="esp32" style="left:370px; top:155px; width:175px;">
                    <div class="phys-mod-badge">MCU CORE</div>
                    <div class="phys-esp32-pcb">
                      <div class="phys-esp-rf-shield"><span>ESP-WROOM-32</span><span class="rf-led" style="background:${isAlarm ? '#ef4444' : '#10b981'};"></span></div>
                      <div class="phys-esp-antenna-gold"></div>
                    </div>
                    <div class="phys-pin-entry"><span class="phys-pin-dot pin-green"></span><span>GPIO 4 (DOOR IN)</span></div>
                    <div class="phys-pin-entry"><span class="phys-pin-dot pin-red"></span><span>GPIO 18 (BUZZER)</span></div>
                  </button>

                  <button type="button" class="phys-module-card ${sel('wifi')}" data-component="wifi" style="left:670px; top:165px; width:175px;">
                    <div class="phys-mod-badge">NETWORK GATEWAY</div>
                    <div class="phys-mod-name">2.4GHz Wi-Fi</div>
                    <div class="phys-pin-entry"><span class="phys-pin-dot pin-blue"></span><span>PUSH DISPATCH</span></div>
                  </button>

                  <button type="button" class="phys-module-card ${sel('buzzer')} ${isAlarm ? 'alarm-pulsing' : ''}" data-component="buzzer" style="left:540px; top:340px; width:135px;">
                    <div class="phys-mod-badge">LOCAL SIREN</div>
                    <div class="phys-buzzer-cylinder">95dB</div>
                    <div class="phys-pin-entry"><span class="phys-pin-dot pin-red"></span><span>+ GPIO 18</span></div>
                  </button>

                  <button type="button" class="phys-module-card ${sel('phone')}" data-component="phone" style="left:710px; top:330px; width:145px;">
                    <div class="phys-mod-badge">MOBILE CLIENT</div>
                    <div class="phys-phone-chassis" style="color:${isAlarm ? '#ef4444' : '#34d399'};">${isAlarm ? 'ALERT SENT' : 'READY'}</div>
                    <div class="phys-pin-entry"><span class="phys-pin-dot pin-blue"></span><span>PUSH RECV</span></div>
                  </button>

                  <button type="button" class="phys-module-card ${sel('power')}" data-component="power" style="left:35px; top:340px; width:150px;">
                    <div class="phys-mod-badge">POWER SUPPLY</div>
                    <div class="phys-mod-name">5V 2A DC Rail</div>
                    <div class="phys-pin-entry"><span class="phys-pin-dot pin-orange"></span><span>+5V VCC / GND</span></div>
                  </button>
                </div>
              </div>
            </div>

            <div class="hw-board-legend">
              <div class="legend-item"><span class="legend-line legend-line-sensor"></span><span>Green: Sensor (GPIO 4)</span></div>
              <div class="legend-item"><span class="legend-line legend-line-alarm"></span><span>Red: Alarm (GPIO 18)</span></div>
              <div class="legend-item"><span class="legend-line legend-line-power"></span><span>Orange: +5V Power</span></div>
              <div class="legend-item"><span class="legend-line legend-line-ground"></span><span>Black: GND</span></div>
              <div class="legend-item"><span class="legend-line legend-line-network"></span><span>Blue: Wi-Fi Dispatch</span></div>
              <div class="legend-item"><span class="legend-line legend-line-cctv"></span><span>Dashed: CCTV (Isolated)</span></div>
            </div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:12px;">
          <div class="panel">
            <div class="panel-header"><span class="panel-title">Hardware Controls</span><span class="pill pill-amber">SIMULATED</span></div>
            <div class="grid-2" style="gap:6px;">
              <button class="btn btn-sm" id="hwBtnDoorOpen">Door Open</button>
              <button class="btn btn-sm" id="hwBtnDoorClose">Door Close</button>
              <button class="btn btn-sm" id="hwBtnAfterHours">After-Hours</button>
              <button class="btn btn-sm" id="hwBtnNormalHours">Normal Hours</button>
              <button class="btn btn-sm" id="hwBtnToggleEsp">${state.devices.esp32Online ? 'Disconnect ESP32' : 'Reconnect ESP32'}</button>
              <button class="btn btn-sm btn-danger" id="hwBtnResetAlarm">Reset Alarm</button>
            </div>
          </div>

          <div class="panel">
            <div class="panel-header"><span class="panel-title">7-Row Hardware Status</span></div>
            <div class="hw-status-list">
              <div class="hw-status-row"><span>ESP32</span><span class="pill ${!state.devices.esp32Online ? 'pill-red' : isAlarm ? 'pill-red' : 'pill-green'}">${!state.devices.esp32Online ? 'OFFLINE' : isAlarm ? 'ALERT' : 'ONLINE'}</span></div>
              <div class="hw-status-row"><span>Door Sensor</span><span class="pill ${isOpen ? 'pill-red' : 'pill-green'}">${isOpen ? 'OPEN' : 'CONNECTED'}</span></div>
              <div class="hw-status-row"><span>Buzzer / Siren</span><span class="pill ${isAlarm ? 'pill-red' : 'pill-gray'}">${isAlarm ? 'ACTIVE' : 'READY'}</span></div>
              <div class="hw-status-row"><span>CCTV Camera</span><span class="pill ${onlineCams > 0 ? 'pill-blue' : 'pill-red'}">${onlineCams}/${state.cameras.length} ONLINE</span></div>
              <div class="hw-status-row"><span>Wi-Fi Network</span><span class="pill ${state.devices.esp32Online ? 'pill-blue' : 'pill-red'}">${state.devices.esp32Online ? 'CONNECTED' : 'DOWN'}</span></div>
              <div class="hw-status-row"><span>Notification</span><span class="pill ${isAlarm ? 'pill-red' : 'pill-green'}">${isAlarm ? 'DISPATCHED' : 'READY'}</span></div>
              <div class="hw-status-row"><span>Power Supply</span><span class="pill pill-green">5.04V NORMAL</span></div>
            </div>
          </div>
        </div>
      </div>

      ${renderInspector(state)}
    `;

    container.querySelector('#btnHwSystemView')?.addEventListener('click', () => {
      state.hwViewMode = 'system';
      render();
    });
    container.querySelector('#btnHwCircuitView')?.addEventListener('click', () => {
      state.hwViewMode = 'circuit';
      render();
    });
    container.querySelector('#btnHwAutoFlow')?.addEventListener('click', startAutoFlow);
    container.querySelector('#btnHwResetView')?.addEventListener('click', () => {
      stopAutoFlow();
      state.hwViewMode = 'system';
      state.circuitZoom = 1.0;
      state.selectedHwComponent = 'esp32';
      render();
    });

    container.querySelector('#btnCircuitZoomIn')?.addEventListener('click', () => {
      state.circuitZoom = Math.min(1.4, Number((state.circuitZoom + 0.15).toFixed(2)));
      render();
    });
    container.querySelector('#btnCircuitZoomOut')?.addEventListener('click', () => {
      state.circuitZoom = Math.max(0.6, Number((state.circuitZoom - 0.15).toFixed(2)));
      render();
    });
    container.querySelector('#btnCircuitZoomReset')?.addEventListener('click', () => {
      state.circuitZoom = 1.0;
      render();
    });

    container.querySelectorAll('[data-component]').forEach((node) => {
      node.addEventListener('click', () => {
        state.selectedHwComponent = node.dataset.component;
        render();
      });
    });

    container.querySelector('#hwBtnDoorOpen')?.addEventListener('click', () => openDoor(store));
    container.querySelector('#hwBtnDoorClose')?.addEventListener('click', () => closeDoor(store));
    container.querySelector('#hwBtnAfterHours')?.addEventListener('click', () => {
      setSimulatedTime(store, 23, 15);
      evaluateSecurityMode(store);
    });
    container.querySelector('#hwBtnNormalHours')?.addEventListener('click', () => {
      setSimulatedTime(store, 14, 30);
      evaluateSecurityMode(store);
    });
    container.querySelector('#hwBtnToggleEsp')?.addEventListener('click', () => toggleDeviceStatus(store, 'esp32Online'));
    container.querySelector('#hwBtnResetAlarm')?.addEventListener('click', () => resetAlarm(store));
  }

  store.subscribe(['hardware', 'security', 'cameras'], render);
  render();
}
