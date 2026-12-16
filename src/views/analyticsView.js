import { Chart, registerables } from 'chart.js';
import { escapeHtml } from '../utils/sanitize.js';

Chart.register(...registerables);

export function mountAnalyticsView(container, store) {
  let charts = [];
  let rangeFilter = '24H';

  function destroyCharts() {
    for (const c of charts) {
      c.destroy();
    }
    charts = [];
  }

  function render() {
    const state = store.getState();
    destroyCharts();

    const now = Date.now();
    const cutoff = rangeFilter === '24H' ? now - 24 * 3600 * 1000 : now - 7 * 24 * 3600 * 1000;
    const filteredEvents = state.events.filter((e) => e.rawTime >= cutoff);

    const doorCount = filteredEvents.filter((e) => e.source === 'Door Sensor').length;
    const cctvCount = filteredEvents.filter((e) => e.source === 'CCTV').length;
    const alarmCount = filteredEvents.filter((e) => e.severity === 'CRITICAL').length;
    const onlineCams = state.cameras.filter((c) => c.status === 'ONLINE').length;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Security & Retail Analytics</h2>
          <p class="section-subtitle">Derived from stored simulated events & camera telemetry (no fabricated AI metrics)</p>
        </div>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-sm ${rangeFilter === '24H' ? 'btn-primary' : ''}" data-range="24H">Last 24 Hours</button>
          <button class="btn btn-sm ${rangeFilter === '7D' ? 'btn-primary' : ''}" data-range="7D">Last 7 Days</button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:12px;">
        <div class="kpi-card"><div class="kpi-label">Door Events</div><div class="kpi-value mono">${doorCount}</div><div class="kpi-sub">Magnetic reed triggers</div></div>
        <div class="kpi-card"><div class="kpi-label">CCTV Motion Events</div><div class="kpi-value mono">${cctvCount}</div><div class="kpi-sub">Surveillance only</div></div>
        <div class="kpi-card"><div class="kpi-label">Critical Alarms</div><div class="kpi-value mono" style="color:var(--status-red);">${alarmCount}</div><div class="kpi-sub">After-hours breaches</div></div>
        <div class="kpi-card"><div class="kpi-label">Camera Availability</div><div class="kpi-value mono">${Math.round((onlineCams / state.cameras.length) * 100)}%</div><div class="kpi-sub">${onlineCams} of ${state.cameras.length} online</div></div>
      </div>

      <div class="grid-2" style="margin-bottom:12px;">
        <div class="panel">
          <div class="panel-header"><span class="panel-title">Events by Source</span></div>
          <div class="chart-box"><canvas id="chartBySource"></canvas></div>
        </div>
        <div class="panel">
          <div class="panel-header"><span class="panel-title">Camera Motion Distribution</span></div>
          <div class="chart-box"><canvas id="chartCamMotion"></canvas></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><span class="panel-title">Severity Breakdown (${escapeHtml(rangeFilter)})</span></div>
        <div class="chart-box" style="height:200px;"><canvas id="chartSeverity"></canvas></div>
      </div>
    `;

    container.querySelectorAll('[data-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rangeFilter = btn.dataset.range;
        render();
      });
    });

    const sourceCounts = ['Door Sensor', 'CCTV', 'Security System', 'Notification', 'System'].map(
      (src) => filteredEvents.filter((e) => e.source === src).length
    );

    const ctx1 = document.getElementById('chartBySource');
    if (ctx1) {
      charts.push(
        new Chart(ctx1, {
          type: 'bar',
          data: {
            labels: ['Door Sensor', 'CCTV', 'Security Sys', 'Notification', 'System'],
            datasets: [{ label: 'Events', data: sourceCounts, backgroundColor: '#3b82f6' }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: '#94a3b8' }, grid: { color: '#1e2a3e' } },
              y: { beginAtZero: true, ticks: { color: '#94a3b8', precision: 0 }, grid: { color: '#1e2a3e' } }
            }
          }
        })
      );
    }

    const ctx2 = document.getElementById('chartCamMotion');
    if (ctx2) {
      charts.push(
        new Chart(ctx2, {
          type: 'bar',
          data: {
            labels: state.cameras.map((c) => c.id),
            datasets: [{ label: 'Motion Events', data: state.cameras.map((c) => c.motionCount), backgroundColor: '#f59e0b' }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: '#94a3b8' }, grid: { color: '#1e2a3e' } },
              y: { beginAtZero: true, ticks: { color: '#94a3b8', precision: 0 }, grid: { color: '#1e2a3e' } }
            }
          }
        })
      );
    }

    const ctx3 = document.getElementById('chartSeverity');
    if (ctx3) {
      const sevCounts = ['CRITICAL', 'WARNING', 'INFO'].map(
        (sev) => filteredEvents.filter((e) => (e.severity || 'INFO') === sev).length
      );
      charts.push(
        new Chart(ctx3, {
          type: 'doughnut',
          data: {
            labels: ['Critical', 'Warning', 'Info'],
            datasets: [{ data: sevCounts, backgroundColor: ['#ef4444', '#f59e0b', '#3b82f6'], borderWidth: 0 }]
          },
            options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: typeof window !== 'undefined' && window.innerWidth <= 640 ? 'bottom' : 'right',
                labels: { color: '#cbd5e1' }
              }
            }
          }
        })
      );
    }
  }

  store.subscribe(['events', 'cameras'], () => {
    if (store.getState().ui.activeSection === 'analytics') render();
  });
  render();

  return { render };
}
