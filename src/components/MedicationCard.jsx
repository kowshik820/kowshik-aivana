import { BellOff, Check, Clock3, Pencil, Trash2 } from "lucide-react";
import { formatTime } from "../utils/date";
import { translate } from "../services/translations";
import { useAivana } from "../services/AivanaContext";

export default function MedicationCard({ medicine, onEdit, onDelete, onTaken, compact = false }) {
  const { state, updateMedicine } = useAivana();
  const language = state.settings.language;
  const t = (key, vars) => translate(language, key, vars);
  const status = medicine.status || (medicine.enabled ? "upcoming" : "paused");
  return (
    <article className={`medicine-card status-${status} ${compact ? "is-compact" : ""}`}>
      <div className="medicine-time-block">
        <Clock3 aria-hidden="true" />
        <strong>{formatTime(medicine.time, language)}</strong>
        <span>{t("repeatDaily")}</span>
      </div>
      <div className="medicine-card-main">
        <div className="medicine-name-row">
          <h3>{medicine.name}</h3>
          <span className={`status-badge badge-${status}`}>{t(status === "paused" ? "disabled" : status === "due" ? "dueNow" : status)}</span>
        </div>
        <p className="medicine-status-copy">
          {status === "taken" ? t("takenAt", { time: new Intl.DateTimeFormat(language === "en" ? "en-IN" : `${language}-IN`, { hour: "numeric", minute: "2-digit" }).format(new Date(medicine.record.confirmedAt)) })
            : status === "missed" ? t("missedAt") : status === "paused" ? t("pauseReminder") : t("dosePending")}
        </p>
        <div className="medicine-actions">
          {onTaken && medicine.enabled && status !== "taken" && (
            <button className="button button-taken" onClick={() => onTaken(medicine)}><Check aria-hidden="true" />{t("markTaken")}</button>
          )}
          {onEdit && <button className="button button-quiet" onClick={() => onEdit(medicine)}><Pencil aria-hidden="true" />{t("edit")}</button>}
          {onEdit && <button className="button button-quiet" onClick={() => updateMedicine(medicine.id, { enabled: !medicine.enabled })}><BellOff aria-hidden="true" />{t(medicine.enabled ? "pauseReminder" : "resumeReminder")}</button>}
          {onDelete && <button className="button button-quiet button-danger-quiet" onClick={() => onDelete(medicine)}><Trash2 aria-hidden="true" />{t("delete")}</button>}
        </div>
      </div>
    </article>
  );
}
