import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { addDays, dateTimeFor, formatDateTime, formatTime, toDateKey, uid } from "../utils/date";
import { familySummaryMessage } from "../utils/schedule";
import { clearSavedState, loadSavedState, saveState, storageAvailable, validateBackup } from "./storage";

const AivanaContext = createContext(null);
const DEFAULT_SETTINGS = {
  language: "en",
  userName: "",
  spokenReminders: true,
  voiceReplies: true,
  textSize: "large",
  reduceMotion: false,
  starterNoticeVisible: true,
};

function initialState(withExamples = true) {
  const createdAt = new Date().toISOString();
  return {
    version: 1,
    medicines: withExamples ? [
      { id: uid("med"), name: "Morning prescription", time: "08:00", enabled: true, isExample: true, createdAt },
      { id: uid("med"), name: "Evening prescription", time: "20:00", enabled: true, isExample: true, createdAt },
    ] : [],
    history: [],
    alerts: {},
    contacts: [],
    appointments: [],
    activities: [],
    familyEvents: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function hydrate(saved) {
  const base = initialState(!saved);
  if (!saved) return base;
  return {
    ...base,
    ...saved,
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    medicines: (saved.medicines || []).map((medicine) => ({ enabled: true, isExample: false, createdAt: new Date().toISOString(), ...medicine })),
    history: saved.history || [],
    alerts: saved.alerts || {},
    contacts: saved.contacts || [],
    appointments: saved.appointments || [],
    activities: (saved.activities || []).map((activity) => ({ ...activity, completedDates: Array.isArray(activity.completedDates) ? activity.completedDates : [] })),
    familyEvents: saved.familyEvents || [],
  };
}

export function AivanaProvider({ children }) {
  const [state, setState] = useState(() => hydrate(loadSavedState()));
  const stateRef = useRef(state);
  const [canStore] = useState(() => storageAvailable());

  const commit = useCallback((producer) => {
    const next = producer(stateRef.current);
    stateRef.current = next;
    setState(next);
    saveState(next);
    return next;
  }, []);

  const updateSettings = useCallback((patch) => {
    commit((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
  }, [commit]);

  const addMedicine = useCallback(({ name, time }) => {
    const medicine = {
      id: uid("med"), name: name.trim(), time, enabled: true, isExample: false, createdAt: new Date().toISOString(),
    };
    commit((current) => ({ ...current, medicines: [...current.medicines, medicine] }));
    return medicine;
  }, [commit]);

  const updateMedicine = useCallback((id, patch) => {
    commit((current) => ({
      ...current,
      medicines: current.medicines.map((item) => item.id === id
        ? { ...item, ...patch, name: patch.name === undefined ? item.name : patch.name.trim(), isExample: patch.name || patch.time ? false : item.isExample }
        : item),
    }));
  }, [commit]);

  const deleteMedicine = useCallback((id) => {
    commit((current) => ({ ...current, medicines: current.medicines.filter((item) => item.id !== id) }));
  }, [commit]);

  const confirmMedicine = useCallback((medicineId, date = toDateKey()) => {
    const current = stateRef.current;
    const medicine = current.medicines.find((item) => item.id === medicineId);
    if (!medicine) return { status: "unavailable" };
    const existing = current.history.find((entry) => entry.medicineId === medicineId && entry.date === date);
    if (existing?.status === "taken") return { status: "already", record: existing, medicine };
    const confirmedAt = new Date().toISOString();
    const record = {
      id: existing?.id || uid("dose"),
      medicineId,
      medicineName: medicine.name,
      date,
      time: medicine.time,
      status: "taken",
      confirmedAt,
      wasLate: existing?.status === "missed" || false,
    };
    const confirmationEvent = current.contacts.length ? {
      id: uid("family"), doseKey: `${medicineId}:${date}`, type: "confirmation", simulated: true,
      createdAt: confirmedAt,
      message: `SIMULATED — ${medicine.name} confirmed taken at ${formatDateTime(confirmedAt, current.settings.language)}. No message was sent.`,
    } : null;
    commit((latest) => ({
      ...latest,
      history: [...latest.history.filter((entry) => !(entry.medicineId === medicineId && entry.date === date)), record],
      familyEvents: [
        ...(confirmationEvent ? [confirmationEvent] : []),
        ...latest.familyEvents.map((event) => event.doseKey === `${medicineId}:${date}` ? { ...event, resolvedAt: confirmedAt } : event),
      ].slice(0, 60),
    }));
    return { status: "confirmed", record, medicine };
  }, [commit]);

  const saveContact = useCallback((contact) => {
    const saved = { ...contact, id: contact.id || uid("contact"), name: contact.name.trim(), phone: contact.phone.trim() };
    commit((current) => ({
      ...current,
      contacts: current.contacts.some((item) => item.id === saved.id)
        ? current.contacts.map((item) => item.id === saved.id ? saved : item)
        : [...current.contacts, saved],
    }));
    return saved;
  }, [commit]);

  const deleteContact = useCallback((id) => {
    commit((current) => ({ ...current, contacts: current.contacts.filter((item) => item.id !== id) }));
  }, [commit]);

  const saveAppointment = useCallback((appointment) => {
    const saved = { ...appointment, id: appointment.id || uid("appointment") };
    commit((current) => ({
      ...current,
      appointments: current.appointments.some((item) => item.id === saved.id)
        ? current.appointments.map((item) => item.id === saved.id ? saved : item)
        : [...current.appointments, saved],
    }));
    return saved;
  }, [commit]);

  const deleteAppointment = useCallback((id) => {
    commit((current) => ({ ...current, appointments: current.appointments.filter((item) => item.id !== id) }));
  }, [commit]);

  const saveActivity = useCallback((activity) => {
    const saved = { ...activity, id: activity.id || uid("activity"), completedDates: activity.completedDates || [] };
    commit((current) => ({
      ...current,
      activities: current.activities.some((item) => item.id === saved.id)
        ? current.activities.map((item) => item.id === saved.id ? saved : item)
        : [...current.activities, saved],
    }));
    return saved;
  }, [commit]);

  const deleteActivity = useCallback((id) => {
    commit((current) => ({ ...current, activities: current.activities.filter((item) => item.id !== id) }));
  }, [commit]);

  const toggleActivity = useCallback((id) => {
    const today = toDateKey();
    commit((current) => ({
      ...current,
      activities: current.activities.map((item) => item.id === id ? {
        ...item,
        completedDates: item.completedDates.includes(today)
          ? item.completedDates.filter((date) => date !== today)
          : [...item.completedDates, today],
      } : item),
    }));
  }, [commit]);

  const previewFamilyUpdate = useCallback(() => {
    const current = stateRef.current;
    const event = {
      id: uid("family"), type: "summary", simulated: true, createdAt: new Date().toISOString(),
      message: familySummaryMessage(current, current.settings.language),
    };
    commit((latest) => ({ ...latest, familyEvents: [event, ...latest.familyEvents].slice(0, 60) }));
    return event;
  }, [commit]);

  const runReminderCheck = useCallback((now = new Date()) => {
    const current = stateRef.current;
    const today = toDateKey(now);
    const alerts = { ...current.alerts };
    const history = [...current.history];
    const familyEvents = [...current.familyEvents];
    const due = [];
    let changed = false;

    current.medicines.filter((medicine) => medicine.enabled).forEach((medicine) => {
      for (let offset = 0; offset >= -6; offset -= 1) {
        const date = toDateKey(addDays(now, offset));
        const scheduledAt = dateTimeFor(date, medicine.time);
        if (scheduledAt > now || date < toDateKey(new Date(medicine.createdAt))) continue;
        const key = `${medicine.id}:${date}`;
        const existingIndex = history.findIndex((entry) => entry.medicineId === medicine.id && entry.date === date);
        if (existingIndex >= 0) continue;
        const elapsedMinutes = (now - scheduledAt) / 60000;
        if (date === today && elapsedMinutes >= 0 && elapsedMinutes <= 60 && !alerts[key]) {
          alerts[key] = new Date().toISOString();
          due.push({ medicine, date, key });
          changed = true;
        } else if (elapsedMinutes > 60) {
          const detectedAt = new Date().toISOString();
          history.push({
            id: uid("dose"), medicineId: medicine.id, medicineName: medicine.name, date, time: medicine.time,
            status: "missed", detectedAt,
          });
          if (current.contacts.length && offset >= -1) {
            familyEvents.unshift({
              id: uid("family"), doseKey: key, type: "missed", simulated: true, createdAt: detectedAt,
              message: `SIMULATED — ${medicine.name} was not confirmed for ${date} at ${formatTime(medicine.time, current.settings.language)}. No message was sent.`,
            });
          }
          changed = true;
        }
      }
    });

    if (changed) {
      commit((latest) => ({ ...latest, alerts, history, familyEvents: familyEvents.slice(0, 60) }));
    }
    return { due, changed };
  }, [commit]);

  const importBackup = useCallback((payload) => {
    const valid = validateBackup(payload);
    if (!valid) return false;
    const next = hydrate(valid);
    commit(() => next);
    return true;
  }, [commit]);

  const resetAll = useCallback(() => {
    clearSavedState();
    const next = initialState(false);
    next.settings = { ...stateRef.current.settings, starterNoticeVisible: false };
    commit(() => next);
  }, [commit]);

  const value = useMemo(() => ({
    state, canStore, updateSettings, addMedicine, updateMedicine, deleteMedicine, confirmMedicine,
    saveContact, deleteContact, saveAppointment, deleteAppointment, saveActivity, deleteActivity,
    toggleActivity, previewFamilyUpdate, runReminderCheck, importBackup, resetAll,
  }), [state, canStore, updateSettings, addMedicine, updateMedicine, deleteMedicine, confirmMedicine,
    saveContact, deleteContact, saveAppointment, deleteAppointment, saveActivity, deleteActivity,
    toggleActivity, previewFamilyUpdate, runReminderCheck, importBackup, resetAll]);

  return <AivanaContext.Provider value={value}>{children}</AivanaContext.Provider>;
}

export function useAivana() {
  const value = useContext(AivanaContext);
  if (!value) throw new Error("useAivana must be used inside AivanaProvider");
  return value;
}
