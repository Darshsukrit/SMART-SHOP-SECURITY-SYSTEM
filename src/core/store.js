/**
 * Centralized reactive pub/sub store (Single Source of Truth for all 9 sections).
 */

import { INITIAL_CAMERAS } from '../data/camerasData.js';
import { STORES, DEFAULT_OPERATOR } from '../data/storesData.js';
import { createSeedEvents, DEFAULT_RULES } from '../data/seedEvents.js';
import {
  STORAGE_KEYS,
  isValidEventRecord,
  readVersioned,
  writeVersioned
} from './storage.js';

export const MAX_EVENTS = 100;

export function createInitialState(storageOverride) {
  const defaultSettings = {
    closingHour: 23,
    openingHour: 6,
    use24HourClock: false,
    sirenMuted: false,
    notificationsEnabled: true,
    activeStoreId: STORES[0].id
  };

  const settingsResult = readVersioned(
    STORAGE_KEYS.SETTINGS,
    (p) => Boolean(p && typeof p === 'object' && typeof p.closingHour === 'number'),
    defaultSettings,
    storageOverride
  );

  const eventsResult = readVersioned(
    STORAGE_KEYS.EVENTS,
    (p) => Array.isArray(p) && p.every(isValidEventRecord),
    null,
    storageOverride
  );

  const rulesResult = readVersioned(
    STORAGE_KEYS.RULES,
    (p) => Array.isArray(p) && p.every((r) => r && typeof r.id === 'string' && typeof r.enabled === 'boolean'),
    DEFAULT_RULES,
    storageOverride
  );

  const uiResult = readVersioned(
    STORAGE_KEYS.UI,
    (p) => Boolean(p && typeof p === 'object'),
    { sidebarCollapsed: false, cameraLayout: '2x3' },
    storageOverride
  );

  const initialEvents = eventsResult.data ?? createSeedEvents();
  if (!eventsResult.data) {
    writeVersioned(STORAGE_KEYS.EVENTS, initialEvents, storageOverride);
  }

  return {
    storageWarnings: [settingsResult, eventsResult, rulesResult]
      .filter((r) => r.recovered && r.error)
      .map((r) => r.error),
    clockMode: 'LIVE',
    simulatedDate: new Date(),
    lastSyncTime: Date.now(),

    systemStatus: 'ONLINE',
    securityMode: 'NORMAL',
    doorStatus: 'CLOSED',
    doorOpenedAt: null,
    alarmStatus: 'INACTIVE',

    selectedHwComponent: 'esp32',
    hwViewMode: 'system',
    circuitZoom: 1.0,
    autoFlowRunning: false,

    devices: {
      esp32Online: true,
      doorSensorOnline: true,
      buzzerOnline: true,
      wifiOnline: true,
      powerOnline: true
    },

    cameras: INITIAL_CAMERAS.map((c) => ({ ...c })),
    events: initialEvents,
    rules: rulesResult.data,
    ruleExecutions: [],
    notifications: [],
    activeNotification: null,
    lastDoorEvent: null,

    operator: { ...DEFAULT_OPERATOR },
    settings: { ...defaultSettings, ...settingsResult.data },
    ui: {
      activeSection: 'overview',
      sidebarCollapsed: Boolean(uiResult.data.sidebarCollapsed),
      cameraLayout: uiResult.data.cameraLayout || '2x3',
      selectedCameraId: 'CAM-01',
      selectedIncidentId: null,
      simBarOpen: false,
      notificationDrawerOpen: false
    }
  };
}

export class Store {
  constructor(storageOverride) {
    this.storageOverride = storageOverride;
    this.state = createInitialState(storageOverride);
    this.listeners = new Map();
  }

  getState() {
    return this.state;
  }

  /**
   * Subscribe to specific topics: 'clock' | 'security' | 'cameras' | 'events' | 'hardware' | 'rules' | 'ui' | '*'
   * @param {string|string[]} topics
   * @param {(state: object, topic: string) => void} listener
   * @returns {() => void} unsubscribe
   */
  subscribe(topics, listener) {
    const topicList = Array.isArray(topics) ? topics : [topics];
    for (const topic of topicList) {
      if (!this.listeners.has(topic)) {
        this.listeners.set(topic, new Set());
      }
      this.listeners.get(topic).add(listener);
    }
    return () => {
      for (const topic of topicList) {
        this.listeners.get(topic)?.delete(listener);
      }
    };
  }

  emit(topic) {
    const set = this.listeners.get(topic);
    if (set) {
      for (const fn of set) fn(this.state, topic);
    }
    const wildcard = this.listeners.get('*');
    if (wildcard) {
      for (const fn of wildcard) fn(this.state, topic);
    }
  }

  persistEvents() {
    return writeVersioned(STORAGE_KEYS.EVENTS, this.state.events, this.storageOverride);
  }

  persistSettings() {
    return writeVersioned(STORAGE_KEYS.SETTINGS, this.state.settings, this.storageOverride);
  }

  persistRules() {
    return writeVersioned(STORAGE_KEYS.RULES, this.state.rules, this.storageOverride);
  }

  persistUi() {
    return writeVersioned(
      STORAGE_KEYS.UI,
      {
        sidebarCollapsed: this.state.ui.sidebarCollapsed,
        cameraLayout: this.state.ui.cameraLayout
      },
      this.storageOverride
    );
  }
}

export const store = new Store();
