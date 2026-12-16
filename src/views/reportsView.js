import { escapeHtml } from '../utils/sanitize.js';
import { formatDateTime } from '../utils/formatters.js';
import { buildCsv, downloadTextFile } from '../utils/csvExport.js';
import { showToast } from '../components/toast.js';

export function mountReportsView(container, store) {
  let reportType = 'DAILY';

  function getFilteredRows() {
    const state = store.getState();
    const events = state.events;
    if (reportType === 'INCIDENT') return events.filter((e) => e.severity === 'CRITICAL' || e.severity === 'WARNING');
    if (reportType === 'CAMERA') return events.filter((e) => e.source === 'CCTV');
    if (reportType === 'DEVICE') return events.filter((e) => e.source === 'System' || e.source === 'Door Sensor');
    return events;
  }

  function render() {
    const state = store.getState();
    const rows = getFilteredRows();

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Reports & Exports</h2>
          <p class="section-subtitle">Generate audit reports from live state & history with safe CSV/JSON export</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;" class="no-print">
          <button class="btn btn-sm btn-primary" id="repExportCsv">Export CSV</button>
          <button class="btn btn-sm" id="repExportJson">Export JSON</button>
          <button class="btn btn-sm" id="repPrintBtn">Print Preview</button>
        </div>
      </div>

      <div class="panel" style="margin-bottom:12px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <label class="kpi-label" for="repTypeSelect">Report Template:</label>
          <select class="select" id="repTypeSelect">
            <option value="DAILY" ${reportType === 'DAILY' ? 'selected' : ''}>Daily Security Summary</option>
            <option value="WEEKLY" ${reportType === 'WEEKLY' ? 'selected' : ''}>Weekly Audit Log</option>
            <option value="INCIDENT" ${reportType === 'INCIDENT' ? 'selected' : ''}>Critical & Warning Incidents</option>
            <option value="CAMERA" ${reportType === 'CAMERA' ? 'selected' : ''}>Camera Activity Report</option>
            <option value="DEVICE" ${reportType === 'DEVICE' ? 'selected' : ''}>Device & Door Health Report</option>
          </select>
          <span class="pill pill-gray">${rows.length} records</span>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><span class="panel-title">Report Preview (${escapeHtml(reportType)})</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>ID</th><th>Timestamp</th><th>Severity</th><th>Source</th><th>Description</th><th>State</th></tr></thead>
            <tbody>
              ${
                rows.length === 0
                  ? `<tr><td colspan="6" style="text-align:center; padding:20px; color:var(--text-muted);">No records match this report template.</td></tr>`
                  : rows
                      .slice(0, 30)
                      .map(
                        (r) => `
                  <tr>
                    <td class="mono" style="font-size:11px;">${escapeHtml(r.id)}</td>
                    <td class="mono" style="font-size:11px; white-space:nowrap;">${escapeHtml(formatDateTime(r.rawTime, { use24Hour: state.settings.use24HourClock }))}</td>
                    <td>${escapeHtml(r.severity || 'INFO')}</td>
                    <td>${escapeHtml(r.source)}</td>
                    <td>${escapeHtml(r.event)}</td>
                    <td>${escapeHtml(r.incidentState || 'RESOLVED')}</td>
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#repTypeSelect')?.addEventListener('change', (e) => {
      reportType = e.target.value;
      render();
    });

    container.querySelector('#repExportCsv')?.addEventListener('click', () => {
      const csv = buildCsv(
        ['ID', 'Timestamp', 'Category', 'Severity', 'Source', 'Zone', 'Description', 'Status', 'Workflow'],
        rows.map((r) => [
          r.id,
          formatDateTime(r.rawTime, { use24Hour: state.settings.use24HourClock }),
          r.category || r.source,
          r.severity || 'INFO',
          r.source,
          r.zone || '',
          r.event,
          r.status,
          r.incidentState || 'RESOLVED'
        ])
      );
      const ok = downloadTextFile(`security-report-${reportType.toLowerCase()}.csv`, csv, 'text/csv;charset=utf-8;');
      showToast(ok ? `Exported ${rows.length} rows to CSV` : 'CSV export failed', ok ? 'success' : 'danger');
    });

    container.querySelector('#repExportJson')?.addEventListener('click', () => {
      const json = JSON.stringify({ generatedAt: new Date().toISOString(), reportType, records: rows }, null, 2);
      const ok = downloadTextFile(`security-report-${reportType.toLowerCase()}.json`, json, 'application/json');
      showToast(ok ? `Exported ${rows.length} rows to JSON` : 'JSON export failed', ok ? 'success' : 'danger');
    });

    container.querySelector('#repPrintBtn')?.addEventListener('click', () => window.print());
  }

  store.subscribe(['events'], render);
  render();
}
