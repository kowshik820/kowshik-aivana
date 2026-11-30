import { addDays, dateTimeFor, timeToMinutes, toDateKey } from "./date";

export const CONFIRMATION_WINDOW_MINUTES = 60;

export function recordFor(history, medicineId, dateKey) {
  return history.find((entry) => entry.medicineId === medicineId && entry.date === dateKey);
}

export function getTodayItems(state, now = new Date()) {
  const date = toDateKey(now);
  return state.medicines
    .filter((medicine) => medicine.enabled)
    .map((medicine) => {
      const record = recordFor(state.history, medicine.id, date);
      const scheduledAt = dateTimeFor(date, medicine.time);
      const elapsed = now - scheduledAt;
      let status = "upcoming";
      if (record?.status === "taken") status = "taken";
      else if (record?.status === "missed") status = "missed";
      else if (elapsed >= 0) status = "due";
      return { ...medicine, date, scheduledAt, record, status };
    })
    .sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
}

export function getCounts(items) {
  return {
    total: items.length,
    completed: items.filter((item) => item.status === "taken").length,
    pending: items.filter((item) => item.status === "pending" || item.status === "upcoming" || item.status === "due").length,
    missed: items.filter((item) => item.status === "missed").length,
  };
}

export function getNextReminder(state, now = new Date()) {
  const today = toDateKey(now);
  const todayItems = getTodayItems(state, now).filter((item) => {
    if (item.record) return false;
    const elapsed = now - item.scheduledAt;
    return elapsed <= CONFIRMATION_WINDOW_MINUTES * 60 * 1000;
  });
  if (todayItems.length) {
    const currentOrUpcoming = todayItems.sort((a, b) => {
      const aDue = a.scheduledAt <= now;
      const bDue = b.scheduledAt <= now;
      if (aDue !== bDue) return aDue ? -1 : 1;
      return a.scheduledAt - b.scheduledAt;
    });
    return { ...currentOrUpcoming[0], day: "today" };
  }
  const tomorrow = toDateKey(addDays(now, 1));
  const first = state.medicines
    .filter((medicine) => medicine.enabled)
    .sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time))[0];
  return first ? { ...first, date: tomorrow, day: "tomorrow", status: "upcoming" } : null;
}

export function getHistoryItems(state, now = new Date()) {
  const date = toDateKey(now);
  const saved = state.history.map((entry) => ({ ...entry, kind: "record" }));
  const pending = getTodayItems(state, now)
    .filter((item) => !item.record)
    .map((item) => ({
      id: `pending-${item.id}-${date}`,
      medicineId: item.id,
      medicineName: item.name,
      date,
      time: item.time,
      status: "pending",
      kind: "pending",
    }));
  return [...saved, ...pending].sort((a, b) => {
    const aValue = dateTimeFor(a.date, a.time).getTime();
    const bValue = dateTimeFor(b.date, b.time).getTime();
    return bValue - aValue;
  });
}

export function appointmentDate(appointment) {
  return dateTimeFor(appointment.date, appointment.time || "09:00");
}

export function getUpcomingAppointments(appointments, now = new Date()) {
  return appointments
    .filter((item) => appointmentDate(item) >= now)
    .sort((a, b) => appointmentDate(a) - appointmentDate(b));
}

export function familySummaryMessage(state, language = "en") {
  const items = getTodayItems(state);
  const counts = getCounts(items);
  const pendingNames = items.filter((item) => item.status !== "taken").map((item) => item.name).join(", ");
  if (language === "hi") {
    return `आइवाना काल्पनिक अपडेट: आज ${counts.total} में से ${counts.completed} दवाओं की पुष्टि हुई। बाकी: ${pendingNames || "कोई नहीं"}। कोई संदेश नहीं भेजा गया।`;
  }
  if (language === "te") {
    return `ఐవానా అనుకరణ అప్‌డేట్: ఈరోజు ${counts.total}లో ${counts.completed} మందులు నిర్ధారించబడ్డాయి. పెండింగ్: ${pendingNames || "ఏమీ లేదు"}. ఏ సందేశం పంపలేదు.`;
  }
  return `Aivana simulated update: ${counts.completed} of ${counts.total} medicines confirmed today. Still unresolved: ${pendingNames || "none"}. No message was sent.`;
}
