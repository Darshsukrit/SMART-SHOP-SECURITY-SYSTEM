import { escapeHtml } from '../utils/sanitize.js';
import { formatDateTime } from '../utils/formatters.js';
import { simulateCameraMotion, toggleCameraStatus } from '../core/securityEngine.js';
import { openDrawer } from '../components/drawer.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export function mountCamerasView(container, store) {
  let searchFilter = '';
  let statusFilter = 'ALL';

  function openCamDetail(camId) {
    const state = store.getState();
    const cam = state.cameras.find((c) => c.id === camId);
    if (!cam) return;

    openDrawer(`
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <h3 style="font-size:15px; font-weight:700;">${escapeHtml(cam.id)} — ${escapeHtml(cam.name)}</h3>
        <button class="btn btn-sm" data-close-drawer>Close</button>
      </div>
      <div class="cam-frame ${cam.status === 'OFFLINE' ? 'offline' : ''}" style="border-radius:6px; margin-bottom:12px;">
        <img src="${escapeHtml(cam.image)}" alt="${escapeHtml(cam.name)}" />
        <div class="cam-hud-top">
          <span class="cam-hud-tag">${escapeHtml(cam.id)}</span>
          <span class="cam-demo-watermark">SIMULATED DEMO FEED</span>
        </div>
      </div>
      <ul class="hw-spec-list" style="margin-bottom:14px;">
        <li><span>Zone</span><strong>${escapeHtml(cam.zone)}</strong></li>
        <li><span>Status</span><strong>${escapeHtml(cam.status)}</strong></li>
        <li><span>Resolution / FPS</span><strong class="mono">${escapeHtml(cam.resolution)} @ ${cam.fps} FPS</strong></li>
        <li><span>Codec / Bitrate</span><strong class="mono">${escapeHtml(cam.codec)} · ${escapeHtml(cam.bitrate)}</strong></li>
        <li><span>Alarm Linkage</span><strong style="color:var(--accent-blue);">${escapeHtml(cam.alarmLinkage)}</strong></li>
        <li><span>Last Motion</span><strong>${cam.lastMotionAt ? escapeHtml(formatDateTime(cam.lastMotionAt)) : 'None'}</strong></li>
      </ul>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" id="drawerCamMotionBtn" ${cam.status === 'OFFLINE' ? 'disabled' : ''}>Simulate Motion</button>
        <button class="btn btn-sm" id="drawerCamToggleBtn">${cam.status === 'ONLINE' ? 'Disconnect Camera' : 'Reconnect Camera'}</button>
      </div>
    `);

    document.getElementById('drawerCamMotionBtn')?.addEventListener('click', () => {
      simulateCameraMotion(store, cam.id);
      showToast(`${cam.id} motion logged (perimeter alarm isolated)`, 'warning');
      openCamDetail(cam.id);
    });
    document.getElementById('drawerCamToggleBtn')?.addEventListener('click', () => {
      toggleCameraStatus(store, cam.id);
      openCamDetail(cam.id);
    });
  }

  function openCamFullscreen(camId) {
    const cam = store.getState().cameras.find((c) => c.id === camId);
    if (!cam) return;
    openModal(
      `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <div>
          <strong>${escapeHtml(cam.id)} — ${escapeHtml(cam.name)}</strong>
          <span class="pill pill-amber" style="margin-left:8px;">SIMULATED DEMO FEED</span>
        </div>
        <button class="btn btn-sm" data-close-modal>Close</button>
      </div>
      <div class="cam-frame ${cam.status === 'OFFLINE' ? 'offline' : ''}" style="border-radius:6px;">
        <img src="${escapeHtml(cam.image)}" alt="${escapeHtml(cam.name)}" />
        <div class="cam-hud-top">
          <span class="cam-hud-tag">${escapeHtml(cam.id)} · ${escapeHtml(cam.resolution)} @ ${cam.fps} FPS</span>
          <span class="cam-demo-watermark">SIMULATED DEMO FEED · NOT LIVE RTSP</span>
        </div>
        <div class="cam-hud-bottom">
          <span class="pill ${cam.status === 'ONLINE' ? 'pill-green' : 'pill-red'}">${escapeHtml(cam.status)}</span>
          <span class="cam-hud-tag">ALARM LINKAGE: ISOLATED</span>
        </div>
      </div>
    `,
      { wide: true }
    );
  }

  function render() {
    const state = store.getState();
    const layout = state.ui.cameraLayout || '2x3';
    const filtered = state.cameras.filter((c) => {
      const matchText = !searchFilter || `${c.id} ${c.name} ${c.zone}`.toLowerCase().includes(searchFilter);
      const matchStatus = statusFilter === 'ALL' || c.status === statusFilter;
      return matchText && matchStatus;
    });

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Camera Network</h2>
          <p class="section-subtitle">6-camera surveillance wall · Static local demo scenes (isolated from physical door alarm)</p>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          <input class="input" id="camSearchInput" placeholder="Filter cameras..." value="${escapeHtml(searchFilter)}" />
          <select class="select" id="camStatusFilter">
            <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>All Statuses</option>
            <option value="ONLINE" ${statusFilter === 'ONLINE' ? 'selected' : ''}>Online Only</option>
            <option value="OFFLINE" ${statusFilter === 'OFFLINE' ? 'selected' : ''}>Offline Only</option>
          </select>
          <button class="btn btn-sm ${layout === '1x1' ? 'btn-primary' : ''}" data-cam-layout="1x1">1x1</button>
          <button class="btn btn-sm ${layout === '2x2' ? 'btn-primary' : ''}" data-cam-layout="2x2">2x2</button>
          <button class="btn btn-sm ${layout === '2x3' ? 'btn-primary' : ''}" data-cam-layout="2x3">2x3</button>
        </div>
      </div>

      <div class="cam-grid layout-${escapeHtml(layout)}">
        ${filtered
          .map(
            (cam) => `
          <div class="cam-tile ${cam.motionActive ? 'motion' : ''}">
            <div class="cam-frame ${cam.status === 'OFFLINE' ? 'offline' : ''}">
              <img src="${escapeHtml(cam.image)}" alt="${escapeHtml(cam.id)} ${escapeHtml(cam.name)}" />
              <div class="cam-hud-top">
                <span class="cam-hud-tag">${escapeHtml(cam.id)} · ${escapeHtml(cam.name)}</span>
                <span class="cam-demo-watermark">SIMULATED DEMO FEED</span>
              </div>
              ${cam.motionActive ? `<div class="cam-motion-box"></div>` : ''}
              <div class="cam-hud-bottom">
                <span class="pill ${cam.status === 'ONLINE' ? 'pill-green' : 'pill-red'}">${escapeHtml(cam.status)}</span>
                ${cam.motionActive ? `<span class="pill pill-amber">MOTION DETECTED</span>` : `<span class="cam-hud-tag">${escapeHtml(cam.resolution)}</span>`}
              </div>
            </div>
            <div class="cam-tile-footer">
              <div>
                <div style="font-weight:600; font-size:12.5px;">${escapeHtml(cam.name)}</div>
                <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(cam.zone)} · Motion events: ${cam.motionCount}</div>
              </div>
              <div style="display:flex; gap:5px;">
                <button class="btn btn-sm" data-cam-motion="${escapeHtml(cam.id)}" ${cam.status === 'OFFLINE' ? 'disabled' : ''}>Motion</button>
                <button class="btn btn-sm" data-cam-detail="${escapeHtml(cam.id)}">Details</button>
                <button class="btn btn-sm" data-cam-full="${escapeHtml(cam.id)}">Expand</button>
              </div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    container.querySelector('#camSearchInput')?.addEventListener('input', (e) => {
      searchFilter = e.target.value.trim().toLowerCase();
      render();
    });
    container.querySelector('#camStatusFilter')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      render();
    });
    container.querySelectorAll('[data-cam-layout]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ui.cameraLayout = btn.dataset.camLayout;
        store.persistUi();
        render();
      });
    });
    container.querySelectorAll('[data-cam-motion]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.camMotion;
        simulateCameraMotion(store, id);
        showToast(`${id} motion logged — perimeter alarm unaffected`, 'warning');
      });
    });
    container.querySelectorAll('[data-cam-detail]').forEach((btn) => {
      btn.addEventListener('click', () => openCamDetail(btn.dataset.camDetail));
    });
    container.querySelectorAll('[data-cam-full]').forEach((btn) => {
      btn.addEventListener('click', () => openCamFullscreen(btn.dataset.camFull));
    });
  }

  store.subscribe(['cameras'], render);
  render();
}
