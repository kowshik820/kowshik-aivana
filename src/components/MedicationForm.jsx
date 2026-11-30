import { useEffect, useState } from "react";
import { Clock3, ShieldCheck } from "lucide-react";
import Modal from "./Modal";
import { useAivana } from "../services/AivanaContext";
import { translate } from "../services/translations";
import { to12Hour, to24Hour } from "../utils/date";

export default function MedicationForm({ open, medicine, onClose, onSave }) {
  const { state } = useAivana();
  const language = state.settings.language;
  const t = (key, vars) => translate(language, key, vars);
  const [name, setName] = useState("");
  const [hour, setHour] = useState("08");
  const [minute, setMinute] = useState("00");
  const [period, setPeriod] = useState("AM");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const time = to12Hour(medicine?.time || "08:00");
    setName(medicine?.name || "");
    setHour(time.hour);
    setMinute(time.minute);
    setPeriod(time.period);
    setError("");
  }, [open, medicine]);

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) {
      setError(t("medicineName"));
      return;
    }
    onSave({ name: name.trim(), time: to24Hour(hour, minute, period) });
  };

  return (
    <Modal open={open} onClose={onClose} title={t(medicine ? "editMedicine" : "addMedicine")} eyebrow="AIVANA · DAILY REMINDER" className="form-modal">
      <form onSubmit={submit} className="stack-form">
        <label className="field-label">
          <span>{t("medicineName")}</span>
          <input value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder={t("medicinePlaceholder")} maxLength={80} autoComplete="off" aria-invalid={Boolean(error)} />
          {error && <small className="field-error">{error} is required.</small>}
        </label>
        <fieldset className="time-fieldset">
          <legend><Clock3 aria-hidden="true" /> {t("reminderTime")}</legend>
          <div className="time-selects">
            <label><span>{t("hour")}</span><select value={hour} onChange={(event) => setHour(event.target.value)}>{Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0")).map((value) => <option key={value}>{value}</option>)}</select></label>
            <span className="time-colon" aria-hidden="true">:</span>
            <label><span>{t("minute")}</span><select value={minute} onChange={(event) => setMinute(event.target.value)}>{Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0")).map((value) => <option key={value}>{value}</option>)}</select></label>
            <label><span>{t("period")}</span><select value={period} onChange={(event) => setPeriod(event.target.value)}><option>AM</option><option>PM</option></select></label>
          </div>
          <p className="repeat-note">{t("repeatDaily")}</p>
        </fieldset>
        <div className="safety-note"><ShieldCheck aria-hidden="true" /><p>{t("medicineSafety")}</p></div>
        <div className="form-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>{t("cancel")}</button>
          <button type="submit" className="button button-primary">{t("save")}</button>
        </div>
      </form>
    </Modal>
  );
}
