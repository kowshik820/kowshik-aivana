import { useMemo, useState } from "react";
import { Check, CheckCircle2, CircleAlert, Clock3, History as HistoryIcon } from "lucide-react";
import { useAivana } from "../services/AivanaContext";
import { formatClockTime, formatDate, formatDateTime, formatTime, relativeDayLabel } from "../utils/date";
import { getHistoryItems } from "../utils/schedule";
import { translate } from "../services/translations";

export default function History({ notify }) {
  const { state, confirmMedicine } = useAivana();
  const language = state.settings.language;
  const t = (key, vars) => translate(language, key, vars);
  const [filter, setFilter] = useState("all");
  const items = useMemo(() => getHistoryItems(state), [state]);
  const visible = filter === "all" ? items : items.filter((item) => item.status === filter);
  const counts = { all: items.length, taken: items.filter((item) => item.status === "taken").length, pending: items.filter((item) => item.status === "pending").length, missed: items.filter((item) => item.status === "missed").length };

  const confirm = (item) => {
    const result = confirmMedicine(item.medicineId, item.date);
    if (result.status === "confirmed") notify(t("intakeSaved", { name: result.medicine.name, time: formatClockTime(result.record.confirmedAt, language) }));
  };

  return (
    <div className="page-container history-page">
      <header className="page-hero-small"><div><p className="eyebrow">AIVANA · YOUR RECORD</p><h1>{t("historyTitle")}</h1><p>{t("historyCopy")}</p></div><span className="page-hero-icon"><HistoryIcon aria-hidden="true" /></span></header>
      <div className="history-tabs" role="tablist" aria-label={t("history")}>
        {["all", "taken", "pending", "missed"].map((key) => <button role="tab" aria-selected={filter === key} className={filter === key ? "active" : ""} key={key} onClick={() => setFilter(key)}><span>{t(key === "taken" ? "completed" : key)}</span><strong>{counts[key]}</strong></button>)}
      </div>
      <p className="history-explanation">{t("pendingExplanation")}</p>
      <section className="history-list" aria-live="polite">
        {visible.length ? visible.map((item) => {
          const Icon = item.status === "taken" ? CheckCircle2 : item.status === "missed" ? CircleAlert : Clock3;
          return <article className={`history-item history-${item.status}`} key={item.id}>
            <div className="history-status-icon"><Icon aria-hidden="true" /></div>
            <div className="history-main"><div><h2>{item.medicineName}</h2><span className={`status-badge badge-${item.status}`}>{t(item.status === "taken" ? "completed" : item.status)}</span></div><p>{relativeDayLabel(item.date, language)} · {formatDate(`${item.date}T12:00:00`, language, { year: true })}</p><div className="history-times"><span>{t("scheduled")}: <strong>{formatTime(item.time, language)}</strong></span>{item.confirmedAt && <span>{t("confirmedOn")}: <strong>{formatDateTime(item.confirmedAt, language)}</strong></span>}{item.detectedAt && <span>{t("detected")}: <strong>{formatDateTime(item.detectedAt, language)}</strong></span>}</div></div>
            {(item.status === "pending" || item.status === "missed") && state.medicines.some((medicine) => medicine.id === item.medicineId) && <button className="button button-taken" onClick={() => confirm(item)}><Check aria-hidden="true" />{t("markTaken")}</button>}
          </article>;
        }) : <div className="empty-state"><HistoryIcon aria-hidden="true" /><h2>{t("noHistory")}</h2><p>{t("noHistoryBody")}</p></div>}
      </section>
    </div>
  );
}
