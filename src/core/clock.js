/**
 * Clock service managing LIVE vs SIMULATED time.
 */

export function getEffectiveDate(state) {
  if (state.clockMode === 'SIMULATED' && state.simulatedDate) {
    return new Date(state.simulatedDate);
  }
  return new Date();
}

export function advanceSimulatedClock(store, ms = 1000) {
  const state = store.getState();
  if (state.clockMode === 'SIMULATED') {
    state.simulatedDate = new Date(state.simulatedDate.getTime() + ms);
  }
  state.lastSyncTime = Date.now();
  store.emit('clock');
}

export function setSimulatedTime(store, hour, minute = 0) {
  const state = store.getState();
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  state.simulatedDate = d;
  state.clockMode = 'SIMULATED';
  state.lastSyncTime = Date.now();
  store.emit('clock');
  return d;
}

export function setLiveClock(store) {
  const state = store.getState();
  state.clockMode = 'LIVE';
  state.lastSyncTime = Date.now();
  store.emit('clock');
}
