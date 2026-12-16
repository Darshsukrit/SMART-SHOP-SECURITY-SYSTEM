/**
 * Realistic initial seeded events for first-run demonstration and analytics.
 */

export function createSeedEvents(referenceTime = Date.now()) {
  const min = 60 * 1000;
  const hr = 60 * min;

  return [
    {
      id: 'EVT-1006',
      rawTime: referenceTime - 2 * min,
      category: 'Door closed',
      event: 'Door closed and magnetic circuit continuous',
      source: 'Door Sensor',
      zone: 'Zone 1 - Main Entrance',
      severity: 'INFO',
      status: 'Secure',
      incidentState: 'RESOLVED',
      assignee: 'Auto-Verified',
      notes: 'Reed switch continuity confirmed.'
    },
    {
      id: 'EVT-1005',
      rawTime: referenceTime - 10 * min,
      category: 'CCTV motion detected',
      event: 'CAM-01 motion detected at Main Entrance (Surveillance only)',
      source: 'CCTV',
      zone: 'CAM-01',
      severity: 'INFO',
      status: 'MONITORING',
      incidentState: 'RESOLVED',
      assignee: 'OP-01',
      notes: 'Routine pass-by; alarm remained isolated.'
    },
    {
      id: 'EVT-1004',
      rawTime: referenceTime - 35 * min,
      category: 'Door opened',
      event: 'Door opened during normal hours',
      source: 'Door Sensor',
      zone: 'Zone 1 - Main Entrance',
      severity: 'INFO',
      status: 'Normal',
      incidentState: 'RESOLVED',
      assignee: 'Auto-Verified',
      notes: 'Normal operating window.'
    },
    {
      id: 'EVT-1003',
      rawTime: referenceTime - 2 * hr,
      category: 'CCTV motion detected',
      event: 'CAM-03 motion detected on Retail Floor',
      source: 'CCTV',
      zone: 'CAM-03',
      severity: 'INFO',
      status: 'MONITORING',
      incidentState: 'RESOLVED',
      assignee: 'OP-01',
      notes: ''
    },
    {
      id: 'EVT-1002',
      rawTime: referenceTime - 5 * hr,
      category: 'System',
      event: 'ESP32 controller heartbeat & perimeter self-check passed',
      source: 'System',
      zone: 'Core MCU',
      severity: 'INFO',
      status: 'Normal',
      incidentState: 'RESOLVED',
      assignee: 'System',
      notes: ''
    },
    {
      id: 'EVT-1001',
      rawTime: referenceTime - 14 * hr,
      category: 'Alarm reset',
      event: 'Previous test breach acknowledged and alarm reset',
      source: 'Security System',
      zone: 'Zone 1 - Main Entrance',
      severity: 'WARNING',
      status: 'Normal',
      incidentState: 'RESOLVED',
      assignee: 'OP-01',
      notes: 'Verified test drill.'
    }
  ];
}

export const DEFAULT_RULES = [
  {
    id: 'RULE-01',
    name: 'After-Hours Door Breach Alarm',
    description: 'IF Door Sensor detects OPEN AND Security Mode is AFTER_HOURS THEN activate perimeter alarm, log CRITICAL incident, and dispatch mobile alert.',
    trigger: 'DOOR_OPEN',
    condition: 'AFTER_HOURS',
    action: 'ACTIVATE_ALARM_AND_NOTIFY',
    enabled: true,
    locked: true,
    executions: 1,
    lastTriggeredAt: null
  },
  {
    id: 'RULE-02',
    name: 'Daytime Door Activity Logging',
    description: 'IF Door Sensor detects OPEN AND Security Mode is NORMAL THEN log informational door event without sounding alarm.',
    trigger: 'DOOR_OPEN',
    condition: 'NORMAL',
    action: 'LOG_ONLY',
    enabled: true,
    locked: false,
    executions: 3,
    lastTriggeredAt: null
  },
  {
    id: 'RULE-03',
    name: 'CCTV Surveillance Isolation Policy',
    description: 'IF CCTV Camera detects MOTION THEN record surveillance event ONLY. Direct perimeter alarm activation is permanently disabled by architecture.',
    trigger: 'CCTV_MOTION',
    condition: 'ANY_MODE',
    action: 'SURVEILLANCE_LOG_ONLY',
    enabled: true,
    locked: true,
    executions: 6,
    lastTriggeredAt: null
  },
  {
    id: 'RULE-04',
    name: 'Door Close Latch Preservation',
    description: 'IF Door Sensor detects CLOSED WHILE Alarm is ACTIVE THEN log door closure and keep alarm latched until manual operator reset.',
    trigger: 'DOOR_CLOSE',
    condition: 'ALARM_ACTIVE',
    action: 'KEEP_ALARM_LATCHED',
    enabled: true,
    locked: true,
    executions: 0,
    lastTriggeredAt: null
  }
];
