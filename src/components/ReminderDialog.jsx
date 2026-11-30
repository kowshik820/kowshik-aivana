import { BellRing, Check, Clock3, ShieldCheck } from "lucide-react";
import Modal from "./Modal";
import { useAivana } from "../services/AivanaContext";
import { translate } from "../services/translations";
import { formatTime } from "../utils/date";

export default function ReminderDialog({ reminder, onConfirm, onDismiss }) {
  const { state } = useAivana();
  const language = state.settings.language;
  const t = (key, vars) => translate(language, key, vars);
  const medicine = reminder?.medicine;
  return (
    <Modal open={Boolean(reminder)} onClose={onDismiss} title={medicine ? t("reminderTitle", { name: medicine.name }) : t("nextReminder")} eyebrow="AIVANA · MEDICINE REMINDER" className="reminder-modal">
      {medicine && <>
        <div className="reminder-bell" aria-hidden="true"><span /><BellRing /></div>
        <div className="reminder-scheduled"><Clock3 aria-hidden="true" /><span>{t("scheduled")}</span><strong>{formatTime(medicine.time, language)}</strong></div>
        <p className="reminder-copy">{t("reminderBody")}</p>
        <button className="button button-primary button-full button-confirm" onClick={() => onConfirm(reminder)}><Check aria-hidden="true" />{t("confirmIntake")}</button>
        <button className="button button-secondary button-full" onClick={onDismiss}>{t("later")}</button>
        <div className="safety-note"><ShieldCheck aria-hidden="true" /><p>{t("medicineSafety")}</p></div>
      </>}
    </Modal>
  );
}
