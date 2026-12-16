import { escapeHtml } from '../utils/sanitize.js';
import { formatDateTime } from '../utils/formatters.js';
import { updateIncidentWorkflow, createSecurityEvent } from '../core/securityEngine.js';
import { openDrawer, closeDrawer } from '../components/drawer.js';
import { openConfirmModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export function mountIncidentsView(container, store) {
  let query = '';
  let severityFilter = 'ALL';
  let sourceFilter = 'ALL';
  let sortAsc = false;

  function openIncidentDrawer(eventId) {
    const state = store.getState();
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) return;

    openDrawer(`
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <h3 style="font-size:15px; font-weight:700;">Incident ${escapeHtml(ev.id)}</h3>
        <button class="btn btn-sm" data-close-drawer>Close</button>
      </div>
      <ul class="hw-spec-list" style="margin-bottom:14px;">
        <li><span>Timestamp</span><strong class="mono">${escapeHtml(formatDateTime(ev.rawTime, { use24Hour: state.settings.use24HourClock }))}</strong></li>
        <li><span>Category</span><strong>${escapeHtml(ev.category || ev.source)}</strong></li>
        <li><span>Source</span><strong>${escapeHtml(ev.source)}</strong></li>
        <li><span>Zone</span><strong>${escapeHtml(ev.zone || 'Zone 1')}</strong></li>
        <li><span>Severity</span><strong>${escapeHtml(ev.severity || 'INFO')}</strong></li>
        <li><span>Workflow State</span><strong>${escapeHtml(ev.incidentState || 'OPEN')}</strong></li>
      </ul>
      <div style="margin-bottom:12px;">
        <label class="kpi-label" style="margin-bottom:4px;">Description</label>
        <div class="panel" style="padding:10px; font-size:12.5px;">${escapeHtml(ev.event)}</div>
      </div>
      <div style="margin-bottom:10px;">
        <label class="kpi-label" for="incAssigneeInput" style="margin-bottom:4px;">Assignee</label>
        <input class="input" id="incAssigneeInput" style="width:100%;" value="${escapeHtml(ev.assignee || 'OP-01')}" />
      </div>
      <div style="margin-bottom:14px;">
        <label class="kpi-label" for="incNotesInput" style="margin-bottom:4px;">Investigation Notes</label>
        <textarea class="input" id="incNotesInput" rows="3" style="width:100%;">${escapeHtml(ev.notes || '')}</textarea>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn btn-sm" id="incAckBtn">Acknowledge</button>
        <button class="btn btn-primary btn-sm" id="incResolveBtn">Mark Resolved</button>
      </div>
    `);

    document.getElementById('incAckBtn')?.addEventListener('click', () => {
      const assignee = document.getElementById('incAssigneeInput')?.value || 'OP-01';
      const notes = document.getElementById('incNotesInput')?.value || '';
      updateIncidentWorkflow(store, ev.id, { incidentState: 'ACKNOWLEDGED', assignee, notes });
      showToast(`Incident ${ev.id} acknowledged`, 'info');
      openIncidentDrawer(ev.id);
    });

    document.getElementById('incResolveBtn')?.addEventListener('click', () => {
      const assignee = document.getElementById('incAssigneeInput')?.value || 'OP-01';
      const notes = document.getElementById('incNotesInput')?.value || '';
      updateIncidentWorkflow(store, ev.id, { incidentState: 'RESOLVED', assignee, notes });
      showToast(`Incident ${ev.id} resolved`, 'success');
      closeDrawer();
    });
  }

  function render() {
    const state = store.getState();
    let list = state.events.filter((ev) => {
      const text = `${ev.id} ${ev.event} ${ev.source} ${ev.category || ''} ${ev.zone || ''}`.toLowerCase();
      const matchQ = !query || text.includes(query);
      const matchSev = severityFilter === 'ALL' || (ev.severity || 'INFO') === severityFilter;
      const matchSrc = sourceFilter === 'ALL' || ev.source === sourceFilter;
      return matchQ && matchSev && matchSrc;
    });

    list = [...list].sort((a, b) => (sortAsc ? a.rawTime - b.rawTime : b.rawTime - a.rawTime));

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Incident Center</h2>
          <p class="section-subtitle">Chronological audit trail, investigation workflow, and operator attribution</p>
        </div>
        <button class="btn btn-danger btn-sm" id="incClearLogBtn">Clear History</button>
      </div>

      <div class="panel">
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px; align-items:center;">
          <input class="input" id="incSearchInput" style="flex:1; min-width:200px;" placeholder="Search ID, description, zone..." value="${escapeHtml(query)}" />
          <select class="select" id="incSeveritySelect">
            <option value="ALL" ${severityFilter === 'ALL' ? 'selected' : ''}>All Severities</option>
            <option value="CRITICAL" ${severityFilter === 'CRITICAL' ? 'selected' : ''}>Critical</option>
            <option value="WARNING" ${severityFilter === 'WARNING' ? 'selected' : ''}>Warning</option>
            <option value="INFO" ${severityFilter === 'INFO' ? 'selected' : ''}>Info</option>
          </select>
          <select class="select" id="incSourceSelect">
            <option value="ALL" ${sourceFilter === 'ALL' ? 'selected' : ''}>All Sources</option>
            <option value="Door Sensor" ${sourceFilter === 'Door Sensor' ? 'selected' : ''}>Door Sensor</option>
            <option value="CCTV" ${sourceFilter === 'CCTV' ? 'selected' : ''}>CCTV</option>
            <option value="Security System" ${sourceFilter === 'Security System' ? 'selected' : ''}>Security System</option>
            <option value="Notification" ${sourceFilter === 'Notification' ? 'selected' : ''}>Notification</option>
            <option value="System" ${sourceFilter === 'System' ? 'selected' : ''}>System</option>
          </select>
          <button class="btn btn-sm" id="incSortBtn">Sort: ${sortAsc ? 'Oldest' : 'Newest'}</button>
        </div>

        <div class="table-wrap incident-desktop-table">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Timestamp</th>
                <th>Category</th>
                <th>Source</th>
                <th>Severity</th>
                <th>Description</th>
                <th>Workflow</th>
              </tr>
            </thead>
            <tbody>
              ${
                list.length === 0
                  ? `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No matching incidents found.</td></tr>`
                  : list
                      .map(
                        (ev) => `
                  <tr class="clickable" data-incident-id="${escapeHtml(ev.id)}">
                    <td class="mono" style="font-size:11px;">${escapeHtml(ev.id)}</td>
                    <td class="mono" style="font-size:11px; white-space:nowrap;">${escapeHtml(formatDateTime(ev.rawTime, { use24Hour: state.settings.use24HourClock }))}</td>
                    <td>${escapeHtml(ev.category || ev.source)}</td>
                    <td>${escapeHtml(ev.source)}</td>
                    <td><span class="pill ${ev.severity === 'CRITICAL' ? 'pill-red' : ev.severity === 'WARNING' ? 'pill-amber' : 'pill-gray'}">${escapeHtml(ev.severity || 'INFO')}</span></td>
                    <td>${escapeHtml(ev.event)}</td>
                    <td><span class="pill ${ev.incidentState === 'OPEN' ? 'pill-red' : ev.incidentState === 'ACKNOWLEDGED' ? 'pill-amber' : 'pill-green'}">${escapeHtml(ev.incidentState || 'RESOLVED')}</span></td>
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>

        <div class="incident-mobile-list">
          ${
            list.length === 0
              ? `<div style="text-align:center; padding:20px; color:var(--text-muted);">No matching incidents found.</div>`
              : list
                  .map(
                    (ev) => `
                <button type="button" class="incident-mobile-card" data-incident-id="${escapeHtml(ev.id)}">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                    <span class="mono" style="font-size:11px; color:var(--text-muted);">${escapeHtml(ev.id)}</span>
                    <span class="pill ${ev.severity === 'CRITICAL' ? 'pill-red' : ev.severity === 'WARNING' ? 'pill-amber' : 'pill-gray'}">${escapeHtml(ev.severity || 'INFO')}</span>
                  </div>
                  <div style="font-size:12.5px; font-weight:500; margin-bottom:5px;">${escapeHtml(ev.event)}</div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:11px; color:var(--text-secondary);">
                    <span class="mono">${escapeHtml(formatDateTime(ev.rawTime, { use24Hour: state.settings.use24HourClock }))}</span>
                    <span class="pill ${ev.incidentState === 'OPEN' ? 'pill-red' : ev.incidentState === 'ACKNOWLEDGED' ? 'pill-amber' : 'pill-green'}">${escapeHtml(ev.incidentState || 'RESOLVED')}</span>
                  </div>
                </button>
              `
                  )
                  .join('')
          }
        </div>
        <div style="margin-top:8px; font-size:11.5px; color:var(--text-muted);">
          Showing ${list.length} of ${state.events.length} persisted events (max 100)
        </div>
      </div>
    `;

    container.querySelector('#incSearchInput')?.addEventListener('input', (e) => {
      query = e.target.value.trim().toLowerCase();
      render();
    });
    container.querySelector('#incSeveritySelect')?.addEventListener('change', (e) => {
      severityFilter = e.target.value;
      render();
    });
    container.querySelector('#incSourceSelect')?.addEventListener('change', (e) => {
      sourceFilter = e.target.value;
      render();
    });
    container.querySelector('#incSortBtn')?.addEventListener('click', () => {
      sortAsc = !sortAsc;
      render();
    });

    container.querySelectorAll('[data-incident-id]').forEach((row) => {
      row.addEventListener('click', () => openIncidentDrawer(row.dataset.incidentId));
    });

    container.querySelector('#incClearLogBtn')?.addEventListener('click', () => {
      openConfirmModal({
        title: 'Clear Event History',
        message: 'This will permanently delete all stored security events from localStorage. Continue?',
        confirmText: 'Clear History',
        danger: true,
        onConfirm: () => {
          state.events = [];
          store.persistEvents();
          createSecurityEvent(store, {
            category: 'System',
            event: `Event history cleared by ${state.operator.id}`,
            source: 'System',
            severity: 'WARNING',
            status: 'Normal'
          });
          showToast('Event history cleared', 'warning');
        }
      });
    });

    if (state.ui.selectedIncidentId) {
      const id = state.ui.selectedIncidentId;
      state.ui.selectedIncidentId = null;
      openIncidentDrawer(id);
    }
  }

  store.subscribe(['events'], render);
  render();
}
