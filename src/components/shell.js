import { createIcons, icons } from 'lucide';
import { STORES } from '../data/storesData.js';
import { escapeHtml } from '../utils/sanitize.js';
import { formatTime, formatHeaderDate } from '../utils/formatters.js';
import { getEffectiveDate } from '../core/clock.js';
import { audioSiren } from '../core/audioSiren.js';
import { openDrawer } from './drawer.js';
import { openGlobalSearch } from './globalSearch.js';
import { showToast } from './toast.js';

export const NAV_GROUPS = [
  {
    label: 'Monitoring',
    items: [
      { id: 'overview', label: 'Overview', icon: 'layout-dashboard', key: '1' },
      { id: 'cameras', label: 'Camera Network', icon: 'video', key: '2' },
      { id: 'access', label: 'Access & Sensors', icon: 'door-open', key: '3' },
      { id: 'incidents', label: 'Incident Center', icon: 'shield-alert', key: '4', hasBadge: true }
    ]
  },
  {
    label: 'Engineering & Rules',
    items: [
      { id: 'hardware', label: 'Devices & Hardware', icon: 'cpu', key: '5' },
      { id: 'operations', label: 'Operations', icon: 'sliders-horizontal', key: '6' }
    ]
  },
  {
    label: 'Intelligence & Admin',
    items: [
      { id: 'analytics', label: 'Analytics', icon: 'bar-chart-3', key: '7' },
      { id: 'reports', label: 'Reports', icon: 'file-spreadsheet', key: '8' },
      { id: 'settings', label: 'System Settings', icon: 'settings', key: '9' }
    ]
  }
];

export function initShell(store, onSectionChange) {
  const sidebar = document.getElementById('appSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const simBar = document.getElementById('simBar');
  const storeSelect = document.getElementById('storeSelector');
  const mobileStoreSelect = document.getElementById('mobileStoreSelector');

  // Populate store selectors (desktop + mobile drawer)
  const storeOptionsHtml = STORES.map(
    (s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.code)} · ${escapeHtml(s.name)}</option>`
  ).join('');

  function handleStoreChange(nextId) {
    store.getState().settings.activeStoreId = nextId;
    if (storeSelect) storeSelect.value = nextId;
    if (mobileStoreSelect) mobileStoreSelect.value = nextId;
    store.persistSettings();
    const chosen = STORES.find((s) => s.id === nextId);
    showToast(`Switched active site to ${chosen?.name || nextId}`, 'info');
    store.emit('security');
  }

  if (storeSelect) {
    storeSelect.innerHTML = storeOptionsHtml;
    storeSelect.value = store.getState().settings.activeStoreId;
    storeSelect.addEventListener('change', (e) => handleStoreChange(e.target.value));
  }
  if (mobileStoreSelect) {
    mobileStoreSelect.innerHTML = storeOptionsHtml;
    mobileStoreSelect.value = store.getState().settings.activeStoreId;
    mobileStoreSelect.addEventListener('change', (e) => handleStoreChange(e.target.value));
  }

  function navigateTo(sectionId) {
    const state = store.getState();
    state.ui.activeSection = sectionId;

    document.querySelectorAll('.nav-item').forEach((btn) => {
      const active = btn.dataset.section === sectionId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });

    document.querySelectorAll('.content-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `section-${sectionId}`);
    });

    sidebar?.classList.remove('mobile-open');
    backdrop?.classList.remove('active');
    document.body.style.overflow = '';

    onSectionChange(sectionId);
  }

  // Sidebar nav clicks
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.section));
  });

  // Desktop collapse toggle
  document.getElementById('sidebarCollapseBtn')?.addEventListener('click', () => {
    const state = store.getState();
    state.ui.sidebarCollapsed = !state.ui.sidebarCollapsed;
    sidebar?.classList.toggle('collapsed', state.ui.sidebarCollapsed);
    store.persistUi();
  });

  if (store.getState().ui.sidebarCollapsed) {
    sidebar?.classList.add('collapsed');
  }

  // Mobile menu toggle
  document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
    const isOpen = sidebar?.classList.toggle('mobile-open');
    backdrop?.classList.toggle('active', Boolean(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });
  backdrop?.addEventListener('click', () => {
    sidebar?.classList.remove('mobile-open');
    backdrop?.classList.remove('active');
    document.body.style.overflow = '';
  });

  // Global search
  document.getElementById('topbarSearchBtn')?.addEventListener('click', () => {
    openGlobalSearch(store, navigateTo);
  });

  // Simulation bar toggle
  document.getElementById('simToggleBtn')?.addEventListener('click', () => {
    const state = store.getState();
    state.ui.simBarOpen = !state.ui.simBarOpen;
    simBar?.classList.toggle('open', state.ui.simBarOpen);
  });

  // Siren mute toggle
  function syncMuteBtn() {
    const btn = document.getElementById('sirenMuteBtn');
    const muted = store.getState().settings.sirenMuted;
    if (btn) {
      btn.setAttribute('aria-pressed', String(muted));
      btn.title = muted ? 'Unmute browser siren' : 'Mute browser siren';
      btn.innerHTML = `<i data-lucide="${muted ? 'volume-x' : 'volume-2'}" class="nav-icon"></i>`;
      createIcons({ icons, attrs: { width: 16, height: 16 } });
    }
  }
  syncMuteBtn();

  document.getElementById('sirenMuteBtn')?.addEventListener('click', () => {
    const state = store.getState();
    state.settings.sirenMuted = !state.settings.sirenMuted;
    audioSiren.setMuted(state.settings.sirenMuted);
    store.persistSettings();
    syncMuteBtn();
    showToast(state.settings.sirenMuted ? 'Browser siren muted' : 'Browser siren enabled', 'info');
  });

  // Notification Drawer
  document.getElementById('notifDrawerBtn')?.addEventListener('click', () => {
    const state = store.getState();
    for (const n of state.notifications) n.read = true;
    syncTopbar();

    const listHtml =
      state.notifications.length === 0
        ? `<div style="padding:24px; text-align:center; color:var(--text-muted);">No simulated push alerts dispatched yet.</div>`
        : state.notifications
            .map(
              (n) => `
          <div class="panel" style="margin-bottom:8px; border-left:3px solid var(--status-red);">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <strong>${escapeHtml(n.title)}</strong>
              <span class="mono" style="font-size:11px; color:var(--text-muted);">${escapeHtml(n.time)}</span>
            </div>
            <p style="font-size:12.5px; color:var(--text-secondary); margin-bottom:6px;">${escapeHtml(n.message)}</p>
            <span class="pill pill-red">${escapeHtml(n.status)}</span>
          </div>
        `
            )
            .join('');

    openDrawer(`
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <h3 style="font-size:15px; font-weight:700;">Notification Center</h3>
        <button class="btn btn-sm" data-close-drawer>Close</button>
      </div>
      <div style="font-size:11.5px; color:var(--text-muted); margin-bottom:10px;">
        Simulated mobile push notifications generated by after-hours perimeter breaches.
      </div>
      ${listHtml}
    `);
  });

  function syncClock() {
    const state = store.getState();
    const now = getEffectiveDate(state);
    const formatted = formatTime(now, { includeSeconds: true, use24Hour: state.settings.use24HourClock });
    const timeEl = document.getElementById('topbarClockTime');
    const mobileTimeEl = document.getElementById('mobileClockTime');
    const metaEl = document.getElementById('topbarClockMeta');
    if (timeEl) timeEl.textContent = formatted;
    if (mobileTimeEl) mobileTimeEl.textContent = formatted;
    if (metaEl) {
      const modeTag = state.clockMode === 'SIMULATED' ? 'SIMULATED CLOCK' : formatHeaderDate(now);
      metaEl.textContent = modeTag;
    }
  }

  function syncTopbar() {
    const state = store.getState();
    const isAfter = state.securityMode === 'AFTER_HOURS';
    const modeClass = `pill ${isAfter ? 'pill-amber' : 'pill-green'}`;
    const modeText = isAfter ? 'AFTER_HOURS (ARMED)' : 'NORMAL (06:00-22:59)';

    const modePill = document.getElementById('topbarModePill');
    const mobileModePill = document.getElementById('mobileModePill');
    if (modePill) { modePill.className = `${modeClass} desktop-topbar-status`; modePill.textContent = modeText; }
    if (mobileModePill) { mobileModePill.className = modeClass; mobileModePill.textContent = isAfter ? 'AFTER_HOURS' : 'NORMAL'; }

    const active = state.alarmStatus === 'ACTIVE';
    const alarmClass = `pill ${active ? 'pill-red' : 'pill-gray'}`;
    const alarmText = active ? 'ALARM ACTIVE' : 'ALARM IDLE';
    const alarmPill = document.getElementById('topbarAlarmPill');
    const mobileAlarmPill = document.getElementById('mobileAlarmPill');
    if (alarmPill) { alarmPill.className = `${alarmClass} desktop-topbar-status`; alarmPill.textContent = alarmText; }
    if (mobileAlarmPill) { mobileAlarmPill.className = alarmClass; mobileAlarmPill.textContent = alarmText; }

    const notifBadge = document.getElementById('notifUnreadBadge');
    const unread = state.notifications.filter((n) => !n.read).length;
    if (notifBadge) {
      notifBadge.style.display = unread > 0 ? 'inline-flex' : 'none';
      notifBadge.textContent = String(unread);
    }

    const incBadge = document.getElementById('navIncidentBadge');
    const openInc = state.events.filter((e) => e.incidentState === 'OPEN').length;
    if (incBadge) {
      incBadge.textContent = String(openInc || state.events.length);
      incBadge.classList.toggle('alert', openInc > 0);
    }
  }

  store.subscribe('clock', syncClock);
  store.subscribe(['security', 'events', 'cameras'], syncTopbar);
  syncClock();
  syncTopbar();

  return { navigateTo, syncMuteBtn };
}
