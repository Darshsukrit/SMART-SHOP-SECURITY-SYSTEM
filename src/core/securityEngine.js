/**
 * Core Security Engine — enforces all preserved domain invariants:
 * 1. NORMAL: 06:00-22:59 | AFTER_HOURS: 23:00-05:59
 * 2. Door opening in AFTER_HOURS activates latched perimeter alarm
 * 3. Entering AFTER_HOURS while door is ALREADY OPEN activates alarm (checkDoorStatus fix)
 * 4. Closing door NEVER clears an active alarm
 * 5. Manual operator reset clears active alarm while preserving event history
 * 6. CCTV motion NEVER triggers the physical perimeter alarm
 */

import { formatTime } from '../utils/formatters.js';
import { getEffectiveDate } from './clock.js';
import { MAX_EVENTS } from './store.js';
import { audioSiren } from './audioSiren.js';

let motionTimers = new Map();

export function isAfterHoursHour(hour, closingHour = 23, openingHour = 6) {
  if (closingHour > openingHour) {
    return hour >= closingHour || hour < openingHour;
  }
  return hour >= closingHour && hour < openingHour;
}

export function createSecurityEvent(store, { category, event, source, zone = 'Zone 1 - Main Entrance', severity = 'INFO', status = 'Normal', incidentState = 'RESOLVED', assignee = 'System', notes = '' }) {
  const state = store.getState();
  const now = getEffectiveDate(state);
  const record = {
    id: `EVT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    rawTime: now.getTime(),
    category,
    event,
    source,
    zone,
    severity,
    status,
    incidentState,
    assignee,
    notes
  };

  state.events.unshift(record);
  if (state.events.length > MAX_EVENTS) {
    state.events.length = MAX_EVENTS;
  }

  store.persistEvents();
  store.emit('events');
  return record;
}

function recordRuleExecution(store, ruleId, outcome) {
  const state = store.getState();
  const rule = state.rules.find((r) => r.id === ruleId);
  if (!rule) return;
  const now = getEffectiveDate(state).getTime();
  rule.executions = (rule.executions || 0) + 1;
  rule.lastTriggeredAt = now;
  state.ruleExecutions.unshift({
    id: `RUN-${Date.now().toString(36).toUpperCase()}`,
    ruleId: rule.id,
    ruleName: rule.name,
    rawTime: now,
    outcome
  });
  if (state.ruleExecutions.length > 50) {
    state.ruleExecutions.length = 50;
  }
  store.persistRules();
  store.emit('rules');
}

export function evaluateSecurityMode(store) {
  const state = store.getState();
  const now = getEffectiveDate(state);
  const { closingHour, openingHour } = state.settings;
  const nextMode = isAfterHoursHour(now.getHours(), closingHour, openingHour) ? 'AFTER_HOURS' : 'NORMAL';
  const prevMode = state.securityMode;

  if (prevMode === nextMode) {
    return false;
  }

  state.securityMode = nextMode;
  if (nextMode === 'AFTER_HOURS') {
    createSecurityEvent(store, {
      category: 'System',
      event: `After-hours mode activated (Closing threshold ${String(closingHour).padStart(2, '0')}:00)`,
      source: 'Security System',
      zone: 'Core MCU',
      severity: 'INFO',
      status: 'Armed'
    });
    // CRITICAL FIX: verify door status immediately upon entering AFTER_HOURS
    checkDoorStatus(store);
  } else {
    createSecurityEvent(store, {
      category: 'System',
      event: 'Normal operating hours resumed (Door sensor disarmed)',
      source: 'Security System',
      zone: 'Core MCU',
      severity: 'INFO',
      status: 'Normal'
    });
  }

  store.emit('security');
  store.emit('hardware');
  return true;
}

export function checkDoorStatus(store) {
  const state = store.getState();
  if (state.doorStatus === 'OPEN' && state.securityMode === 'AFTER_HOURS') {
    triggerAlarm(store, 'Protected door detected OPEN upon entering After-Hours mode');
    return true;
  }
  return false;
}

export function openDoor(store) {
  const state = store.getState();
  if (state.doorStatus === 'OPEN') return false;

  const now = getEffectiveDate(state);
  state.doorStatus = 'OPEN';
  state.doorOpenedAt = now.getTime();
  state.lastDoorEvent = formatTime(now, { includeSeconds: false, use24Hour: state.settings.use24HourClock });

  if (state.securityMode === 'AFTER_HOURS') {
    createSecurityEvent(store, {
      category: 'Unauthorized access attempt',
      event: 'Protected front door opened during AFTER_HOURS',
      source: 'Door Sensor',
      zone: 'Zone 1 - Main Entrance',
      severity: 'CRITICAL',
      status: 'ALERT',
      incidentState: 'OPEN',
      assignee: 'Unassigned'
    });
    recordRuleExecution(store, 'RULE-01', 'Activated latched alarm & dispatched operator alert');
    triggerAlarm(store);
  } else {
    createSecurityEvent(store, {
      category: 'Door opened',
      event: 'Door opened during normal operating hours',
      source: 'Door Sensor',
      zone: 'Zone 1 - Main Entrance',
      severity: 'INFO',
      status: 'Normal',
      incidentState: 'RESOLVED',
      assignee: 'Auto-Verified'
    });
    recordRuleExecution(store, 'RULE-02', 'Logged daytime door open (alarm disarmed)');
  }

  store.emit('security');
  store.emit('hardware');
  return true;
}

export function closeDoor(store) {
  const state = store.getState();
  if (state.doorStatus === 'CLOSED') return false;

  const now = getEffectiveDate(state);
  state.doorStatus = 'CLOSED';
  state.doorOpenedAt = null;
  state.lastDoorEvent = formatTime(now, { includeSeconds: false, use24Hour: state.settings.use24HourClock });

  createSecurityEvent(store, {
    category: 'Door closed',
    event: 'Protected door closed and magnetic reed circuit continuous',
    source: 'Door Sensor',
    zone: 'Zone 1 - Main Entrance',
    severity: 'INFO',
    status: 'Secure'
  });

  if (state.alarmStatus === 'ACTIVE') {
    recordRuleExecution(store, 'RULE-04', 'Door closed while alarm active; alarm kept latched');
  }

  store.emit('security');
  store.emit('hardware');
  return true;
}

export function triggerAlarm(store, reason = 'Protected door opened after closing hours.') {
  const state = store.getState();
  if (state.alarmStatus === 'ACTIVE') return false;

  state.alarmStatus = 'ACTIVE';
  const now = getEffectiveDate(state);
  const timeStr = formatTime(now, { includeSeconds: false, use24Hour: state.settings.use24HourClock });

  createSecurityEvent(store, {
    category: 'Alarm activated',
    event: `Perimeter alarm activated: ${reason}`,
    source: 'Security System',
    zone: 'Zone 1 - Main Entrance',
    severity: 'CRITICAL',
    status: 'ACTIVE',
    incidentState: 'OPEN',
    assignee: 'Unassigned'
  });

  const notif = {
    id: `NTF-${Date.now().toString(36).toUpperCase()}`,
    title: 'SHOP SECURITY ALERT',
    message: reason,
    time: timeStr,
    rawTime: now.getTime(),
    status: 'SENT (SIMULATED)',
    read: false
  };
  state.activeNotification = notif;
  state.notifications.unshift(notif);
  if (state.notifications.length > 30) state.notifications.length = 30;

  createSecurityEvent(store, {
    category: 'Notification',
    event: 'Simulated owner push notification dispatched',
    source: 'Notification',
    zone: 'Mobile Endpoint',
    severity: 'WARNING',
    status: 'SENT'
  });

  if (!state.settings.sirenMuted) {
    audioSiren.start();
  }

  store.emit('security');
  store.emit('hardware');
  return true;
}

export function resetAlarm(store) {
  const state = store.getState();
  if (state.alarmStatus !== 'ACTIVE') return false;

  state.alarmStatus = 'INACTIVE';
  state.activeNotification = null;
  audioSiren.stop();

  createSecurityEvent(store, {
    category: 'Alarm reset',
    event: `Alarm acknowledged and manually reset by ${state.operator.id}`,
    source: 'Security System',
    zone: 'Zone 1 - Main Entrance',
    severity: 'WARNING',
    status: 'Normal',
    incidentState: 'RESOLVED',
    assignee: state.operator.id
  });

  store.emit('security');
  store.emit('hardware');
  return true;
}

/**
 * Simulates CCTV motion on a camera.
 * INVARIANT: CCTV motion NEVER activates the perimeter alarm.
 */
export function simulateCameraMotion(store, cameraId = 'CAM-01') {
  const state = store.getState();
  const cam = state.cameras.find((c) => c.id === cameraId);
  if (!cam || cam.status !== 'ONLINE') return false;

  const now = getEffectiveDate(state);
  cam.motionActive = true;
  cam.motionCount += 1;
  cam.lastMotionAt = now.getTime();

  createSecurityEvent(store, {
    category: 'CCTV motion detected',
    event: `${cam.id} (${cam.name}) motion detected — Surveillance log only`,
    source: 'CCTV',
    zone: `${cam.id} - ${cam.name}`,
    severity: 'INFO',
    status: 'MONITORING',
    incidentState: 'RESOLVED',
    assignee: 'Auto-Verified'
  });

  recordRuleExecution(store, 'RULE-03', `${cam.id} motion logged (perimeter alarm isolated)`);

  if (motionTimers.has(cam.id)) {
    clearTimeout(motionTimers.get(cam.id));
  }
  const timer = setTimeout(() => {
    cam.motionActive = false;
    motionTimers.delete(cam.id);
    store.emit('cameras');
  }, 3500);
  motionTimers.set(cam.id, timer);

  store.emit('cameras');
  store.emit('hardware');
  return true;
}

export function toggleCameraStatus(store, cameraId) {
  const state = store.getState();
  const cam = state.cameras.find((c) => c.id === cameraId);
  if (!cam) return false;

  cam.status = cam.status === 'ONLINE' ? 'OFFLINE' : 'ONLINE';
  if (cam.status === 'OFFLINE') cam.motionActive = false;

  createSecurityEvent(store, {
    category: cam.status === 'OFFLINE' ? 'Camera offline' : 'System',
    event: `${cam.id} (${cam.name}) ${cam.status === 'OFFLINE' ? 'disconnected (simulated)' : 'reconnected'}`,
    source: 'CCTV',
    zone: `${cam.id} - ${cam.name}`,
    severity: cam.status === 'OFFLINE' ? 'WARNING' : 'INFO',
    status: cam.status === 'OFFLINE' ? 'ALERT' : 'Normal',
    incidentState: cam.status === 'OFFLINE' ? 'OPEN' : 'RESOLVED',
    assignee: cam.status === 'OFFLINE' ? 'Unassigned' : state.operator.id
  });

  store.emit('cameras');
  store.emit('hardware');
  return true;
}

export function toggleDeviceStatus(store, deviceKey = 'esp32Online') {
  const state = store.getState();
  if (!(deviceKey in state.devices)) return false;

  state.devices[deviceKey] = !state.devices[deviceKey];
  const online = state.devices[deviceKey];
  state.systemStatus = state.devices.esp32Online ? 'ONLINE' : 'DEGRADED';

  createSecurityEvent(store, {
    category: online ? 'System' : 'Device disconnected',
    event: `${deviceKey.replace('Online', '').toUpperCase()} ${online ? 'reconnected' : 'disconnected (simulated)'}`,
    source: 'System',
    zone: 'Hardware Bus',
    severity: online ? 'INFO' : 'WARNING',
    status: online ? 'Normal' : 'ALERT',
    incidentState: online ? 'RESOLVED' : 'OPEN'
  });

  store.emit('security');
  store.emit('hardware');
  return true;
}

export function updateIncidentWorkflow(store, eventId, { incidentState, assignee, notes }) {
  const state = store.getState();
  const item = state.events.find((e) => e.id === eventId);
  if (!item) return false;

  if (incidentState) item.incidentState = incidentState;
  if (assignee !== undefined) item.assignee = assignee;
  if (notes !== undefined) item.notes = notes;

  store.persistEvents();
  store.emit('events');
  return true;
}

export function clearMotionTimers() {
  for (const t of motionTimers.values()) {
    clearTimeout(t);
  }
  motionTimers.clear();
}
