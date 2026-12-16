/**
 * Versioned localStorage abstraction with schema validation and corruption recovery.
 */

export const STORAGE_KEYS = {
  EVENTS: 'sss_v2_events',
  SETTINGS: 'sss_v2_settings',
  RULES: 'sss_v2_rules',
  UI: 'sss_v2_ui',
  LEGACY_EVENTS: 'smart_shop_security_events_log'
};

export const SCHEMA_VERSION = 2;

function getStorage(storageOverride) {
  if (storageOverride) return storageOverride;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/**
 * Validates an event/incident record.
 * @param {unknown} item
 * @returns {boolean}
 */
export function isValidEventRecord(item) {
  if (!item || typeof item !== 'object') return false;
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.rawTime === 'number' &&
    Number.isFinite(item.rawTime) &&
    typeof item.event === 'string' &&
    typeof item.source === 'string' &&
    typeof item.status === 'string'
  );
}

/**
 * Reads and validates versioned JSON from storage; recovers safely on corruption.
 * @template T
 * @param {string} key
 * @param {(data: unknown) => boolean} validator
 * @param {T} fallback
 * @param {Storage} [storageOverride]
 * @returns {{ data: T, recovered: boolean, error?: string }}
 */
export function readVersioned(key, validator, fallback, storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) return { data: fallback, recovered: false };

  try {
    const raw = storage.getItem(key);
    if (!raw) return { data: fallback, recovered: false };

    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== SCHEMA_VERSION ||
      !validator(parsed.payload)
    ) {
      return { data: fallback, recovered: true, error: `Invalid schema for ${key}` };
    }

    return { data: parsed.payload, recovered: false };
  } catch (err) {
    return {
      data: fallback,
      recovered: true,
      error: err instanceof Error ? err.message : 'Corrupted storage JSON'
    };
  }
}

/**
 * Writes versioned JSON payload to storage.
 * @param {string} key
 * @param {unknown} payload
 * @param {Storage} [storageOverride]
 * @returns {{ ok: boolean, error?: string }}
 */
export function writeVersioned(key, payload, storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) return { ok: false, error: 'Storage unavailable' };

  try {
    const envelope = JSON.stringify({
      version: SCHEMA_VERSION,
      updatedAt: Date.now(),
      payload
    });
    storage.setItem(key, envelope);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to write storage'
    };
  }
}

/**
 * Removes all V2 keys from storage.
 * @param {Storage} [storageOverride]
 */
export function clearAllV2Storage(storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) return;
  for (const key of [STORAGE_KEYS.EVENTS, STORAGE_KEYS.SETTINGS, STORAGE_KEYS.RULES, STORAGE_KEYS.UI]) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage errors during reset
    }
  }
}

/**
 * Estimates total localStorage usage in bytes across V2 keys.
 * @param {Storage} [storageOverride]
 * @returns {number}
 */
export function getStorageUsageBytes(storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) return 0;
  let total = 0;
  for (const key of [STORAGE_KEYS.EVENTS, STORAGE_KEYS.SETTINGS, STORAGE_KEYS.RULES, STORAGE_KEYS.UI]) {
    try {
      const val = storage.getItem(key);
      if (val) total += (key.length + val.length) * 2;
    } catch {
      // ignore
    }
  }
  return total;
}
