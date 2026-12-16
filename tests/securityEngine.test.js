import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Store } from '../src/core/store.js';
import { setSimulatedTime } from '../src/core/clock.js';
import {
  evaluateSecurityMode,
  openDoor,
  closeDoor,
  resetAlarm,
  simulateCameraMotion,
  clearMotionTimers
} from '../src/core/securityEngine.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

describe('Security Engine Invariants', () => {
  let store;

  beforeEach(() => {
    store = new Store(createMemoryStorage());
  });

  afterEach(() => {
    clearMotionTimers();
  });

  it('1. Door opens in NORMAL (14:30) -> alarm remains INACTIVE', () => {
    setSimulatedTime(store, 14, 30);
    evaluateSecurityMode(store);
    expect(store.getState().securityMode).toBe('NORMAL');

    openDoor(store);
    expect(store.getState().doorStatus).toBe('OPEN');
    expect(store.getState().alarmStatus).toBe('INACTIVE');
  });

  it('2. Door opens in AFTER_HOURS (23:15) -> alarm becomes ACTIVE', () => {
    setSimulatedTime(store, 23, 15);
    evaluateSecurityMode(store);
    expect(store.getState().securityMode).toBe('AFTER_HOURS');

    openDoor(store);
    expect(store.getState().doorStatus).toBe('OPEN');
    expect(store.getState().alarmStatus).toBe('ACTIVE');
    expect(store.getState().activeNotification).not.toBeNull();
  });

  it('3. Door ALREADY OPEN at 23:00 transition -> alarm becomes ACTIVE', () => {
    setSimulatedTime(store, 22, 55);
    evaluateSecurityMode(store);
    openDoor(store);
    expect(store.getState().alarmStatus).toBe('INACTIVE');

    setSimulatedTime(store, 23, 0);
    evaluateSecurityMode(store);
    expect(store.getState().securityMode).toBe('AFTER_HOURS');
    expect(store.getState().alarmStatus).toBe('ACTIVE');
  });

  it('4. Door closes while alarm is ACTIVE -> alarm remains latched ACTIVE', () => {
    setSimulatedTime(store, 23, 15);
    evaluateSecurityMode(store);
    openDoor(store);
    expect(store.getState().alarmStatus).toBe('ACTIVE');

    closeDoor(store);
    expect(store.getState().doorStatus).toBe('CLOSED');
    expect(store.getState().alarmStatus).toBe('ACTIVE');
  });

  it('5 & 6. Manual reset clears active alarm while preserving event history', () => {
    setSimulatedTime(store, 23, 15);
    evaluateSecurityMode(store);
    openDoor(store);
    const countBeforeReset = store.getState().events.length;

    const didReset = resetAlarm(store);
    expect(didReset).toBe(true);
    expect(store.getState().alarmStatus).toBe('INACTIVE');
    expect(store.getState().activeNotification).toBeNull();
    expect(store.getState().events.length).toBeGreaterThan(countBeforeReset);
  });

  it('7. CCTV motion in NORMAL -> no perimeter alarm', () => {
    setSimulatedTime(store, 14, 30);
    evaluateSecurityMode(store);
    simulateCameraMotion(store, 'CAM-01');
    expect(store.getState().alarmStatus).toBe('INACTIVE');
    expect(store.getState().cameras[0].motionActive).toBe(true);
  });

  it('8. CCTV motion in AFTER_HOURS -> no perimeter alarm', () => {
    setSimulatedTime(store, 23, 45);
    evaluateSecurityMode(store);
    simulateCameraMotion(store, 'CAM-02');
    expect(store.getState().alarmStatus).toBe('INACTIVE');
    expect(store.getState().cameras[1].motionActive).toBe(true);
  });
});
