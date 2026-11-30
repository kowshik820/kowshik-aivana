import { useState } from "react";
import { CheckCircle2, Clipboard, Clock3, HeartHandshake, Pencil, Phone, Plus, Send, ShieldAlert, Trash2, UsersRound } from "lucide-react";
import Modal from "../components/Modal";
import { useAivana } from "../services/AivanaContext";
import { formatDateTime, formatTime } from "../utils/date";
import { getCounts, getTodayItems } from "../utils/schedule";
import { translate } from "../services/translations";

export default function Family({ notify }) {
  const { state, saveContact, deleteContact, previewFamilyUpdate } = useAivana();
  const language = state.settings.language;
  const t = (key, vars) => translate(language, key, vars);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", relationship: "" });
  const [error, setError] = useState("");
  const items = getTodayItems(state);
  const counts = getCounts(items);
  const latestEvent = state.familyEvents[0];

  const openForm = (contact = null) => {
    setEditing(contact);
    setForm(contact ? { name: contact.name, phone: contact.phone, relationship: contact.relationship || "" } : { name: "", phone: "", relationship: "" });
    setError("");
    setFormOpen(true);
  };
  const submit = (event) => {
    event.preventDefault();
    if (!form.name.trim() || form.phone.replace(/\D/g, "").length < 7) return setError(`${t("contactName")} / ${t("phoneNumber")}`);
    saveContact({ ...form, id: editing?.id });
    setFormOpen(false);
    notify(t("contactSaved"));
  };
  const copyLatest = async () => {
    if (!latestEvent) return;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(latestEvent.message);
      else {
        const area = document.createElement("textarea");
        area.value = latestEvent.message;
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      notify(t("copied"));
    } catch {
      try {
        const area = document.createElement("textarea");
        area.value = latestEvent.message;
        document.body.appendChild(area);
        area.select();
        const copied = document.execCommand("copy");
        area.remove();
        notify(t(copied ? "copied" : "copyError"), copied ? "success" : "error");
      } catch { notify(t("copyError"), "error"); }
    }
  };

  return (
    <div className="page-container family-page">
      <header className="page-hero-small"><div><p className="eyebrow">AIVANA · CARE CIRCLE</p><h1>{t("familyTitle")}</h1><p>{t("familyCopy")}</p></div><button className="button button-primary" onClick={() => openForm()}><Plus aria-hidden="true" />{t("add")}</button></header>
      <div className="family-layout">
        <section className="family-status-panel">
          <div className="panel-heading"><span><HeartHandshake aria-hidden="true" /></span><div><h2>{t("familyStatus")}</h2><p>{t("familyMonitor")}</p></div></div>
          <div className="family-counts"><div><strong>{counts.completed}</strong><span>{t("completed")}</span></div><div><strong>{counts.pending}</strong><span>{t("pending")}</span></div><div><strong>{counts.missed}</strong><span>{t("missed")}</span></div></div>
          <div className="family-medicine-status">{items.map((item) => <div key={item.id}><span className={`status-dot dot-${item.status}`} /><strong>{item.name}</strong><span>{formatTime(item.time, language)}</span><span className={`status-badge badge-${item.status}`}>{t(item.status === "taken" ? "completed" : item.status === "due" ? "dueNow" : item.status)}</span></div>)}</div>
        </section>
        <section className="contacts-panel">
          <div className="panel-heading"><span><UsersRound aria-hidden="true" /></span><div><h2>{t("primaryContact")}</h2><p>{t("emergencyContacts")}</p></div></div>
          {state.contacts.length ? <div className="contact-list">{state.contacts.map((contact) => <article className="contact-card" key={contact.id}><div className="contact-avatar">{contact.name.charAt(0).toUpperCase()}</div><div><h3>{contact.name}</h3><p>{contact.relationship || t("family")} · {contact.phone}</p></div><div className="contact-actions"><a className="button button-secondary" href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}><Phone aria-hidden="true" />{t("callContact")}</a><button className="icon-button" onClick={() => openForm(contact)} aria-label={`${t("edit")} ${contact.name}`}><Pencil aria-hidden="true" /></button><button className="icon-button danger-icon" onClick={() => { deleteContact(contact.id); notify(t("contactDeleted")); }} aria-label={`${t("delete")} ${contact.name}`}><Trash2 aria-hidden="true" /></button></div></article>)}</div> : <div className="small-empty"><UsersRound aria-hidden="true" /><p>{t("noContacts")}</p><button className="button button-secondary" onClick={() => openForm()}>{t("add")}</button></div>}
          <p className="call-note"><ShieldAlert aria-hidden="true" />{t("callNote")}</p>
        </section>
      </div>
      <section className="simulation-panel">
        <div className="simulation-heading"><div><span className="simulation-badge">{t("simulated")}</span><h2>{t("simulatedTitle")}</h2><p>{t("simulatedCopy")}</p></div><Send aria-hidden="true" /></div>
        <div className="simulation-actions"><button className="button button-primary" onClick={() => previewFamilyUpdate()}><Plus aria-hidden="true" />{t("previewUpdate")}</button><button className="button button-secondary" onClick={copyLatest} disabled={!latestEvent}><Clipboard aria-hidden="true" />{t("copyUpdate")}</button></div>
        <div className="family-event-list">{state.familyEvents.length ? state.familyEvents.map((event) => <article key={event.id} className="family-event"><div><span className="simulation-badge">{t("simulated")}</span>{event.resolvedAt && <span className="resolved-badge"><CheckCircle2 aria-hidden="true" />{t("confirmed")}</span>}<time>{formatDateTime(event.createdAt, language)}</time></div><p>{event.message}</p></article>) : <div className="small-empty"><Clock3 aria-hidden="true" /><p>{t("noEvents")}</p></div>}</div>
      </section>
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={t("primaryContact")} eyebrow="AIVANA · CARE CIRCLE" className="form-modal">
        <form className="stack-form" onSubmit={submit}><label className="field-label"><span>{t("contactName")}</span><input value={form.name} onChange={(event) => { setForm({ ...form, name: event.target.value }); setError(""); }} maxLength={60} /></label><label className="field-label"><span>{t("phoneNumber")}</span><input type="tel" value={form.phone} onChange={(event) => { setForm({ ...form, phone: event.target.value }); setError(""); }} placeholder="+91 98765 43210" /></label><label className="field-label"><span>{t("relationship")} ({t("optional")})</span><input value={form.relationship} onChange={(event) => setForm({ ...form, relationship: event.target.value })} placeholder={t("relationshipPlaceholder")} maxLength={50} /></label>{error && <p className="field-error" role="alert">{error}: enter a name and valid phone number.</p>}<div className="form-actions"><button type="button" className="button button-secondary" onClick={() => setFormOpen(false)}>{t("cancel")}</button><button className="button button-primary" type="submit">{t("save")}</button></div></form>
      </Modal>
    </div>
  );
}
