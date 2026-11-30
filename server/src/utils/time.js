/**
 * Time and Calendar Utility Functions for Session Scheduling
 */

/**
 * Convert time string (e.g. "18:30" or "09:15") to minutes from midnight
 * @param {string} timeStr - "HH:MM" 24-hour format
 * @returns {number|null} Minutes from midnight (0 to 1439) or null if invalid
 */
export const timeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string") return null;
  const parts = timeStr.trim().split(":");
  if (parts.length < 2) return null;

  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);

  if (
    isNaN(hours) ||
    isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return hours * 60 + minutes;
};

/**
 * Convert minutes from midnight back to "HH:MM" 24-hour string
 * @param {number} minutes - Minutes from midnight
 * @returns {string} "HH:MM" formatted string
 */
export const minutesToTime = (minutes) => {
  if (typeof minutes !== "number" || isNaN(minutes)) return "00:00";
  const norm = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
};

/**
 * Check if two time intervals [startA, endA] and [startB, endB] overlap
 * Overlap condition: startA < endB AND startB < endA
 * @param {number} startA - Start in minutes
 * @param {number} endA - End in minutes
 * @param {number} startB - Start in minutes
 * @param {number} endB - End in minutes
 * @returns {boolean} True if intervals overlap
 */
export const doIntervalsOverlap = (startA, endA, startB, endB) => {
  return startA < endB && startB < endA;
};

/**
 * Get weekday name from a Date object
 * @param {Date|string} dateInput
 * @returns {string} "Monday", "Tuesday", etc.
 */
export const getDayOfWeek = (dateInput) => {
  const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const d = new Date(dateInput);
  return days[d.getDay()];
};

/**
 * Get start and end of day in Date format for querying single-day documents
 * @param {Date|string} dateInput
 * @returns {{ startOfDay: Date, endOfDay: Date }}
 */
export const getDayBoundaries = (dateInput) => {
  const d = new Date(dateInput);
  const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  return { startOfDay, endOfDay };
};
