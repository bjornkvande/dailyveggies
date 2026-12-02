// Everything the app remembers lives in localStorage, on the phone only.

import { DEFAULT_PROFILE } from "./recommendations.js";

const PROFILE_KEY = "dailyveggies.profile";
const LOG_KEY = "dailyveggies.log";
const GRID_KEY = "dailyveggies.grid";

function read(key, fallback) {
  try {
    const text = localStorage.getItem(key);
    return text == null ? fallback : JSON.parse(text);
  } catch {
    // broken or blocked storage: start over rather than not starting at all
    return fallback;
  }
}

export function loadProfile() {
  return { ...DEFAULT_PROFILE, ...read(PROFILE_KEY, {}) };
}

export function saveProfile(profile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function loadLog() {
  return read(LOG_KEY, {});
}

export function saveLog(log) {
  localStorage.setItem(LOG_KEY, JSON.stringify(log));
}

// The ids on the daily grid, or null when it has never been changed
export function loadGrid() {
  return read(GRID_KEY, null);
}

export function saveGrid(ids) {
  localStorage.setItem(GRID_KEY, JSON.stringify(ids));
}

export function clearAll() {
  localStorage.removeItem(PROFILE_KEY);
  localStorage.removeItem(LOG_KEY);
  localStorage.removeItem(GRID_KEY);
}

// Adds (or with a negative number removes) portions of an item on a day,
// returning a new log. Days and items that reach zero are dropped.
export function changePortions(log, day, itemId, change) {
  const portions = Math.max(0, Math.round(((log[day]?.[itemId] ?? 0) + change) * 2) / 2);
  const nextDay = { ...log[day], [itemId]: portions };
  if (portions === 0) delete nextDay[itemId];
  const next = { ...log, [day]: nextDay };
  if (Object.keys(nextDay).length === 0) delete next[day];
  return next;
}
