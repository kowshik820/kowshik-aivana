export const STORAGE_KEY = "aivana.companion.v1";

export function storageAvailable() {
  try {
    const key = "__aivana_test__";
    localStorage.setItem(key, "1");
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.medicines)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // The application still works in memory if storage is blocked.
  }
}

export function validateBackup(payload) {
  const data = payload?.aivana === true ? payload.data : payload;
  if (!data || typeof data !== "object") return null;
  const arrays = ["medicines", "history", "contacts", "appointments", "activities", "familyEvents"];
  if (!arrays.every((key) => Array.isArray(data[key]))) return null;
  if (!data.settings || typeof data.settings !== "object") return null;
  if (!data.medicines.every((item) => typeof item.id === "string" && typeof item.name === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.time))) {
    return null;
  }
  return data;
}
