/**
 * Date, time, and duration formatting utilities.
 */

/**
 * Formats a Date or epoch timestamp into 12h or 24h time string.
 * @param {Date|number|string} input
 * @param {{ includeSeconds?: boolean, use24Hour?: boolean }} [options]
 * @returns {string}
 */
export function formatTime(input, { includeSeconds = true, use24Hour = false } = {}) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '--:--';

  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  if (use24Hour) {
    const h = String(hours24).padStart(2, '0');
    return includeSeconds ? `${h}:${minutes}:${seconds}` : `${h}:${minutes}`;
  }

  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const h12 = hours24 % 12 || 12;
  const hStr = String(h12).padStart(2, '0');
  return includeSeconds ? `${hStr}:${minutes}:${seconds} ${ampm}` : `${hStr}:${minutes} ${ampm}`;
}

/**
 * Formats a Date or epoch timestamp into full date + time for audit logs.
 * @param {Date|number|string} input
 * @param {{ use24Hour?: boolean }} [options]
 * @returns {string}
 */
export function formatDateTime(input, { use24Hour = false } = {}) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '--';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d} ${formatTime(date, { includeSeconds: true, use24Hour })}`;
}

/**
 * Formats a Date into a readable header date (e.g., "Wed, Dec 16, 2026").
 * @param {Date|number} input
 * @returns {string}
 */
export function formatHeaderDate(input) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Formats a duration in seconds into MM:SS or HH:MM:SS.
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Formats byte count into KB / MB string.
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
