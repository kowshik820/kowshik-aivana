import { interpretCommand } from "./intents";
import { translate } from "./translations";
import { formatClockTime, formatTime, toDateKey } from "../utils/date";
import { getNextReminder, getTodayItems } from "../utils/schedule";

export function executeCommand(rawText, api) {
  const language = api.state.settings.language;
  const t = (key, variables) => translate(language, key, variables);
  const intent = interpretCommand(rawText, language);
  const localizedMedicine = { en: "Medicine", hi: "दवा", te: "మందు" }[language] || "Medicine";

  if (intent.type === "addMedicine") {
    const name = intent.name === "Medicine" ? localizedMedicine : intent.name;
    const existing = api.state.medicines.find((item) => item.enabled
      && item.name.toLowerCase() === name.toLowerCase() && item.time === intent.time);
    if (existing) return { response: t("responseAlready", { name, time: formatTime(intent.time, language) }), intent: intent.type };
    api.addMedicine({ name, time: intent.time });
    return { response: t("responseAdded", { name, time: formatTime(intent.time, language) }), intent: intent.type };
  }

  if (intent.type === "listMedicines") {
    const items = getTodayItems(api.state);
    if (!items.length) return { response: t("responseListEmpty"), intent: intent.type };
    const list = items.map((item) => `${item.name} ${t("at")} ${formatTime(item.time, language)}`).join(", ");
    return { response: t("responseList", { count: items.length, list }), intent: intent.type };
  }

  if (intent.type === "nextReminder") {
    const next = getNextReminder(api.state);
    if (!next) return { response: t("responseNextNone"), intent: intent.type };
    return {
      response: t("responseNext", {
        name: next.name,
        time: formatTime(next.time, language),
        day: t(next.day === "today" ? "dayToday" : "dayTomorrow"),
      }),
      intent: intent.type,
    };
  }

  if (intent.type === "confirmMedicine") {
    const items = getTodayItems(api.state).filter((item) => item.status !== "taken");
    const generic = !intent.name || /^(medicine|दवा|दवाई|మందు)$/i.test(intent.name);
    let candidates = items;
    if (!generic) {
      const query = intent.name.toLowerCase();
      candidates = items.filter((item) => item.name.toLowerCase().includes(query) || query.includes(item.name.toLowerCase()));
    }
    const priority = { due: 0, missed: 1, upcoming: 2 };
    candidates = [...candidates].sort((a, b) => priority[a.status] - priority[b.status] || a.scheduledAt - b.scheduledAt);
    if (!candidates.length) return { response: t("responseNoPending"), intent: intent.type };
    const result = api.confirmMedicine(candidates[0].id, toDateKey());
    if (result.status === "confirmed") {
      return {
        response: t("responseTaken", { name: result.medicine.name, time: formatClockTime(result.record.confirmedAt, language) }),
        intent: intent.type,
      };
    }
    if (result.status === "already") {
      return { response: t("responseTakenAlready", { name: result.medicine.name }), intent: intent.type };
    }
    return { response: t("responseNoPending"), intent: intent.type };
  }

  if (intent.type === "currentTime") {
    return { response: t("responseTime", { time: formatClockTime(new Date(), language) }), intent: intent.type };
  }
  if (intent.type === "greeting") return { response: t("responseGreeting"), intent: intent.type };
  if (intent.type === "help") return { response: t("responseHelp"), intent: intent.type };
  return { response: t("responseUnknown"), intent: "unknown" };
}
