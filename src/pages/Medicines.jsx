import { useState } from "react";
import { Mic, Pill, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useAivana } from "../services/AivanaContext";
import { formatTime } from "../utils/date";
import { getTodayItems } from "../utils/schedule";
import { translate } from "../services/translations";
import MedicationCard from "../components/MedicationCard";
import MedicationForm from "../components/MedicationForm";
import Modal from "../components/Modal";

export default function Medicines({ formOpen, editingMedicine, onOpenForm, onCloseForm, onVoice, onTaken, notify }) {
  const { state, addMedicine, updateMedicine, deleteMedicine } = useAivana();
  const language = state.settings.language;
  const t = (key, vars) => translate(language, key, vars);
  const [deleting, setDeleting] = useState(null);
  const todayItems = getTodayItems(state);
  const items = state.medicines.map((medicine) => todayItems.find((item) => item.id === medicine.id) || { ...medicine, status: "paused" }).sort((a, b) => a.time.localeCompare(b.time));
  const active = state.medicines.filter((item) => item.enabled).length;

  const save = (values) => {
    if (editingMedicine) {
      updateMedicine(editingMedicine.id, values);
      notify(t("medicineUpdated"));
    } else {
      const saved = addMedicine(values);
      notify(t("medicineAdded", { name: saved.name, time: formatTime(saved.time, language) }));
    }
    onCloseForm();
  };

  const remove = () => {
    deleteMedicine(deleting.id);
    notify(t("medicineDeleted"));
    setDeleting(null);
  };

  return (
    <div className="page-container medicines-page">
      <header className="page-hero-small">
        <div><p className="eyebrow">AIVANA · YOUR ROUTINE</p><h1>{t("activeSchedule")}</h1><p>{t("scheduleSummary", { active, paused: state.medicines.length - active })}</p></div>
        <button className="button button-primary" onClick={() => onOpenForm(null)}><Plus aria-hidden="true" />{t("addMedicine")}</button>
      </header>
      <div className="safety-banner"><ShieldCheck aria-hidden="true" /><p>{t("medicineSafety")}</p></div>
      <section className="medicine-list page-medicine-list" aria-label={t("activeSchedule")}>
        {items.length ? items.map((medicine) => <MedicationCard key={medicine.id} medicine={medicine} onEdit={onOpenForm} onDelete={setDeleting} onTaken={onTaken} />) : <div className="empty-state"><Pill aria-hidden="true" /><h2>{t("emptyMedicines")}</h2><p>{t("emptyMedicinesBody")}</p><button className="button button-primary" onClick={() => onOpenForm(null)}><Plus aria-hidden="true" />{t("addFirst")}</button></div>}
      </section>
      <button className="voice-command-card" onClick={onVoice}><span><Mic aria-hidden="true" /></span><div><strong>{t("talkToAivana")}</strong><p>“{t("voiceExample3")}”</p></div></button>
      <MedicationForm open={formOpen} medicine={editingMedicine} onClose={onCloseForm} onSave={save} />
      <Modal open={Boolean(deleting)} onClose={() => setDeleting(null)} title={t("deleteMedicineTitle")} eyebrow="AIVANA · CONFIRM">
        <p className="modal-copy">{t("deleteMedicineBody", { name: deleting?.name || "" })}</p>
        <div className="form-actions"><button className="button button-secondary" onClick={() => setDeleting(null)}>{t("cancel")}</button><button className="button button-danger" onClick={remove}><Trash2 aria-hidden="true" />{t("remove")}</button></div>
      </Modal>
    </div>
  );
}
