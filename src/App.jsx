import { useCallback, useEffect, useState } from "react";
import "./App.css";
import { AivanaProvider, useAivana } from "./services/AivanaContext";
import { formatClockTime } from "./utils/date";
import { speakText } from "./services/speech";
import { translate } from "./services/translations";
import Layout from "./components/Layout";
import VoiceAssistant from "./components/VoiceAssistant";
import Preferences from "./components/Preferences";
import ReminderDialog from "./components/ReminderDialog";
import Toast from "./components/Toast";
import Dashboard from "./pages/Dashboard";
import Medicines from "./pages/Medicines";
import History from "./pages/History";
import Family from "./pages/Family";
import Daily from "./pages/Daily";

const validPages = ["today", "medicines", "history", "family", "daily"];

function AivanaApp() {
  const { state, confirmMedicine, runReminderCheck } = useAivana();
  const language = state.settings.language;
  const t = useCallback((key, vars) => translate(language, key, vars), [language]);
  const [page, setPage] = useState(() => {
    const hash = window.location.hash.slice(1);
    return validPages.includes(hash) ? hash : "today";
  });
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [medicineFormOpen, setMedicineFormOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [reminderQueue, setReminderQueue] = useState([]);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, tone = "success") => setToast({ id: Date.now(), message, tone }), []);
  const closeToast = useCallback(() => setToast(null), []);
  const closeVoice = useCallback(() => setVoiceOpen(false), []);
  const closePreferences = useCallback(() => setPreferencesOpen(false), []);

  const navigate = useCallback((nextPage) => {
    if (!validPages.includes(nextPage)) return;
    setPage(nextPage);
    if (window.location.hash !== `#${nextPage}`) window.location.hash = nextPage;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const next = window.location.hash.slice(1);
      if (validPages.includes(next)) setPage(next);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = "Aivana — Multilingual Voice Companion";
  }, [language]);

  useEffect(() => {
    document.documentElement.style.fontSize = { standard: "16px", large: "18px", extra: "20px" }[state.settings.textSize] || "18px";
    document.documentElement.classList.toggle("reduce-motion", state.settings.reduceMotion);
    return () => document.documentElement.classList.remove("reduce-motion");
  }, [state.settings.textSize, state.settings.reduceMotion]);

  useEffect(() => {
    const checkReminders = () => {
      const { due } = runReminderCheck(new Date());
      if (!due.length) return;
      setReminderQueue((current) => {
        const existing = new Set(current.map((item) => item.key));
        return [...current, ...due.filter((item) => !existing.has(item.key))];
      });
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        due.forEach(({ medicine, key }) => {
          try {
            const notification = new Notification(t("reminderTitle", { name: medicine.name }), {
              body: t("reminderBody"), tag: key,
            });
            notification.onclick = () => window.focus();
          } catch {
            // The in-app reminder remains available if system notifications fail.
          }
        });
      }
      if (state.settings.spokenReminders) {
        const message = due.map(({ medicine }) => `${t("reminderTitle", { name: medicine.name })}. ${t("reminderBody")}`).join(" ");
        speakText(message, language, { onError: () => notify(t("speechVoiceUnavailable"), "error") });
      }
    };
    const initial = setTimeout(checkReminders, 500);
    const timer = setInterval(checkReminders, 15000);
    const onVisibility = () => { if (!document.hidden) checkReminders(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [runReminderCheck, language, state.settings.spokenReminders, t]);

  const openMedicineForm = useCallback((medicine = null) => {
    setEditingMedicine(medicine);
    setMedicineFormOpen(true);
    if (page !== "medicines") navigate("medicines");
  }, [navigate, page]);
  const closeMedicineForm = useCallback(() => { setMedicineFormOpen(false); setEditingMedicine(null); }, []);

  const handleTaken = useCallback((medicine) => {
    const result = confirmMedicine(medicine.id, medicine.date);
    if (result.status === "confirmed") notify(t("intakeSaved", { name: result.medicine.name, time: formatClockTime(result.record.confirmedAt, language) }));
    else if (result.status === "already") notify(t("responseTakenAlready", { name: result.medicine.name }));
    return result;
  }, [confirmMedicine, language, notify, t]);

  useEffect(() => {
    setReminderQueue((current) => current.filter((reminder) => {
      const medicineExists = state.medicines.some((medicine) => medicine.id === reminder.medicine.id && medicine.enabled);
      const confirmed = state.history.some((entry) => entry.medicineId === reminder.medicine.id && entry.date === reminder.date && entry.status === "taken");
      return medicineExists && !confirmed;
    }));
  }, [state.medicines, state.history]);

  const activeReminder = reminderQueue[0] || null;
  const dismissReminder = useCallback(() => {
    setReminderQueue((current) => current.slice(1));
    notify(t("reminderDismissed"));
  }, [notify, t]);
  const confirmReminder = useCallback((reminder) => {
    handleTaken({ ...reminder.medicine, date: reminder.date });
    setReminderQueue((current) => current.slice(1));
  }, [handleTaken]);

  let content;
  if (page === "medicines") content = <Medicines formOpen={medicineFormOpen} editingMedicine={editingMedicine} onOpenForm={openMedicineForm} onCloseForm={closeMedicineForm} onVoice={() => setVoiceOpen(true)} onTaken={handleTaken} notify={notify} />;
  else if (page === "history") content = <History notify={notify} />;
  else if (page === "family") content = <Family notify={notify} />;
  else if (page === "daily") content = <Daily onNavigate={navigate} />;
  else content = <Dashboard onVoice={() => setVoiceOpen(true)} onNavigate={navigate} onAddMedicine={() => openMedicineForm(null)} onTaken={handleTaken} />;

  return (
    <>
      <Layout page={page} onNavigate={navigate} onVoice={() => setVoiceOpen(true)} onPreferences={() => setPreferencesOpen(true)}>{content}</Layout>
      <VoiceAssistant open={voiceOpen} onClose={closeVoice} />
      <Preferences open={preferencesOpen} onClose={closePreferences} notify={notify} />
      <ReminderDialog reminder={activeReminder} onConfirm={confirmReminder} onDismiss={dismissReminder} />
      <Toast toast={toast} onClose={closeToast} />
    </>
  );
}

export default function App() {
  return <AivanaProvider><AivanaApp /></AivanaProvider>;
}
