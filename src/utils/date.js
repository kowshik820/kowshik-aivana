export const DAY_MS = 24 * 60 * 60 * 1000;

export function toDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function dateTimeFor(dateKey, time = "00:00") {
  const [hours, minutes] = time.split(":").map(Number);
  const date = fromDateKey(dateKey);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function to12Hour(time = "00:00") {
  const [rawHour, minute = "00"] = time.split(":");
  const hour = Number(rawHour);
  return {
    hour: String(hour % 12 || 12).padStart(2, "0"),
    minute,
    period: hour >= 12 ? "PM" : "AM",
  };
}

export function to24Hour(hour, minute, period) {
  let value = Number(hour) % 12;
  if (period === "PM") value += 12;
  return `${String(value).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function formatTime(time, language = "en") {
  if (!time) return "—";
  const locale = { en: "en-IN", hi: "hi-IN", te: "te-IN" }[language] || "en-IN";
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(dateTimeFor(toDateKey(), time));
}

export function formatClockTime(value, language = "en") {
  const locale = { en: "en-IN", hi: "hi-IN", te: "te-IN" }[language] || "en-IN";
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(value));
}

export function formatDate(value, language = "en", options = {}) {
  if (!value) return "—";
  const locale = { en: "en-IN", hi: "hi-IN", te: "te-IN" }[language] || "en-IN";
  const date = value instanceof Date ? value : new Date(value);
  const { year = "numeric", weekday, ...rest } = options;
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: year === false ? undefined : year,
    weekday: weekday === true ? "long" : weekday,
    ...rest,
  }).format(date);
}

export function formatDateTime(value, language = "en") {
  if (!value) return "—";
  const locale = { en: "en-IN", hi: "hi-IN", te: "te-IN" }[language] || "en-IN";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(value));
}

export function relativeDayLabel(dateKey, language = "en") {
  const today = toDateKey();
  if (dateKey === today) return { en: "Today", hi: "आज", te: "ఈరోజు" }[language];
  if (dateKey === toDateKey(addDays(new Date(), 1))) {
    return { en: "Tomorrow", hi: "कल", te: "రేపు" }[language];
  }
  if (dateKey === toDateKey(addDays(new Date(), -1))) {
    return { en: "Yesterday", hi: "बीता कल", te: "నిన్న" }[language];
  }
  return formatDate(fromDateKey(dateKey), language, { year: false });
}

export function greetingFor(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "goodMorning";
  if (hour < 17) return "goodAfternoon";
  return "goodEvening";
}

export function minutesUntil(dateKey, time, now = new Date()) {
  return Math.round((dateTimeFor(dateKey, time) - now) / 60000);
}

export function uid(prefix = "item") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
