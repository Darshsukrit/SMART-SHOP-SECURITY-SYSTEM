import { escapeHtml } from '../utils/sanitize.js';
import { formatDateTime } from '../utils/formatters.js';
import { evaluateSecurityMode } from '../core/securityEngine.js';
import { showToast } from '../components/toast.js';

export function mountOperationsView(container, store) {
  function render() {
    const state = store.getState();

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Operations & Security Rules</h2>
          <p class="section-subtitle">Arming schedule, IF-THEN automation rules, and CCTV isolation policy</p>
        </div>
        <span class="pill pill-blue">CCTV-TO-ALARM ISOLATION LOCKED</span>
      </div>

      <div class="grid-2" style="margin-bottom:12px;">
        <div class="panel">
          <div class="panel-header"><span class="panel-title">Arming Schedule Configuration</span></div>
          <p style="font-size:12px; color:var(--text-secondary); margin-bottom:10px;">
            Default rubric: <strong>NORMAL</strong> (06:00–22:59) and <strong>AFTER_HOURS</strong> (23:00–05:59).
          </p>
          <div style="display:flex; gap:10px; align-items:flex-end; flex-wrap:wrap;">
            <div>
              <label class="kpi-label" for="opsClosingHour">Closing Hour (24h)</label>
              <input class="input mono" id="opsClosingHour" type="number" min="18" max="23" value="${state.settings.closingHour}" style="width:90px;" />
            </div>
            <div>
              <label class="kpi-label" for="opsOpeningHour">Opening Hour (24h)</label>
              <input class="input mono" id="opsOpeningHour" type="number" min="4" max="10" value="${state.settings.openingHour}" style="width:90px;" />
            </div>
            <button class="btn btn-primary btn-sm" id="opsSaveScheduleBtn">Apply Schedule</button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><span class="panel-title">IF–THEN Rule Builder (Guarded)</span></div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:flex-end;">
            <div>
              <label class="kpi-label" for="ruleTriggerSel">IF Trigger</label>
              <select class="select" id="ruleTriggerSel">
                <option value="DOOR_OPEN">Door Sensor: OPEN</option>
                <option value="DOOR_CLOSE">Door Sensor: CLOSED</option>
                <option value="CCTV_MOTION">CCTV: Motion Detected</option>
              </select>
            </div>
            <div>
              <label class="kpi-label" for="ruleCondSel">AND Condition</label>
              <select class="select" id="ruleCondSel">
                <option value="AFTER_HOURS">Mode = AFTER_HOURS</option>
                <option value="NORMAL">Mode = NORMAL</option>
                <option value="ANY_MODE">Any Mode</option>
              </select>
            </div>
            <div>
              <label class="kpi-label" for="ruleActSel">THEN Action</label>
              <select class="select" id="ruleActSel">
                <option value="LOG_ONLY">Log Event Only</option>
                <option value="ACTIVATE_ALARM_AND_NOTIFY">Activate Alarm & Notify</option>
              </select>
            </div>
            <button class="btn btn-sm btn-primary" id="opsAddRuleBtn">Add Rule</button>
          </div>
          <div style="font-size:11px; color:var(--text-muted); margin-top:8px;">
            Architectural Guard: CCTV Motion cannot be paired with physical perimeter alarm activation.
          </div>
        </div>
      </div>

      <div class="panel" style="margin-bottom:12px;">
        <div class="panel-header"><span class="panel-title">Configured Security Rules</span></div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${state.rules
            .map(
              (r) => `
            <div class="hw-status-row" style="padding:10px; align-items:flex-start; gap:12px;">
              <div>
                <div style="font-weight:600; font-size:13px;">
                  ${escapeHtml(r.name)}
                  ${r.locked ? `<span class="pill pill-blue" style="margin-left:6px;">CORE INVARIANT</span>` : ''}
                </div>
                <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">${escapeHtml(r.description)}</div>
                <div style="font-size:11px; color:var(--text-muted); margin-top:4px;" class="mono">Executions: ${r.executions || 0}</div>
              </div>
              <button class="btn btn-sm ${r.enabled ? 'btn-primary' : ''}" data-toggle-rule="${escapeHtml(r.id)}" ${r.locked ? 'disabled title="Core security invariant cannot be disabled"' : ''}>
                ${r.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><span class="panel-title">Rule Execution History</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Rule</th><th>Outcome</th></tr></thead>
            <tbody>
              ${
                state.ruleExecutions.length === 0
                  ? `<tr><td colspan="3" style="text-align:center; padding:18px; color:var(--text-muted);">No rule executions recorded in this session yet.</td></tr>`
                  : state.ruleExecutions
                      .slice(0, 10)
                      .map(
                        (ex) => `
                  <tr>
                    <td class="mono" style="font-size:11px;">${escapeHtml(formatDateTime(ex.rawTime, { use24Hour: state.settings.use24HourClock }))}</td>
                    <td><strong>${escapeHtml(ex.ruleId)}</strong> · ${escapeHtml(ex.ruleName)}</td>
                    <td>${escapeHtml(ex.outcome)}</td>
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

    container.querySelector('#opsSaveScheduleBtn')?.addEventListener('click', () => {
      const closeH = Number(container.querySelector('#opsClosingHour')?.value);
      const openH = Number(container.querySelector('#opsOpeningHour')?.value);
      if (closeH >= 18 && closeH <= 23 && openH >= 4 && openH <= 10) {
        state.settings.closingHour = closeH;
        state.settings.openingHour = openH;
        store.persistSettings();
        evaluateSecurityMode(store);
        showToast(`Schedule updated: Armed ${String(closeH).padStart(2, '0')}:00–${String(openH).padStart(2, '0')}:00`, 'success');
      }
    });

    container.querySelector('#opsAddRuleBtn')?.addEventListener('click', () => {
      const trigger = container.querySelector('#ruleTriggerSel')?.value;
      const condition = container.querySelector('#ruleCondSel')?.value;
      const action = container.querySelector('#ruleActSel')?.value;

      if (trigger === 'CCTV_MOTION' && action === 'ACTIVATE_ALARM_AND_NOTIFY') {
        showToast('Blocked: CCTV motion cannot directly trigger the physical perimeter alarm.', 'danger');
        return;
      }

      const id = `RULE-${String(state.rules.length + 1).padStart(2, '0')}`;
      state.rules.push({
        id,
        name: `Custom Rule (${trigger})`,
        description: `IF ${trigger} AND ${condition} THEN ${action}`,
        trigger,
        condition,
        action,
        enabled: true,
        locked: false,
        executions: 0,
        lastTriggeredAt: null
      });
      store.persistRules();
      store.emit('rules');
      showToast(`Added ${id}`, 'success');
    });

    container.querySelectorAll('[data-toggle-rule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rule = state.rules.find((r) => r.id === btn.dataset.toggleRule);
        if (rule && !rule.locked) {
          rule.enabled = !rule.enabled;
          store.persistRules();
          store.emit('rules');
        }
      });
    });
  }

  store.subscribe(['rules', 'security'], render);
  render();
}
