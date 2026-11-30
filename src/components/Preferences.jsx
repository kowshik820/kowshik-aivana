import { useRef, useState } from "react";
import { Bell, BellOff, Database, Download, RotateCcw, Upload, Volume2 } from "lucide-react";
import Modal from "./Modal";
import { useAivana } from "../services/AivanaContext";
import { translate } from "../services/translations";

function Toggle({ checked, onChange, label, icon: Icon }) {
  return <div className="preference-row"><span className="preference-label">{Icon && <Icon aria-hidden="true" />}{label}</span><button type="button" className={`toggle ${checked ? "is-on" : ""}`} role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><span /></button></div>;
}

export default function Preferences({ open, onClose, notify }) {
  const { state, updateSettings, importBackup, resetAll } = useAivana();
  const language = state.settings.language;
  const t = (key, vars) => translate(language, key, vars);
  const [notificationState, setNotificationState] = useState(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  const [resetArmed, setResetArmed] = useState(false);
  const fileRef = useRef(null);

  const requestNotifications = async () => {
    if (typeof Notification === "undefined") return setNotificationState("unsupported");
    try {
      const permission = await Notification.requestPermission();
      setNotificationState(permission);
      if (permission === "granted") new Notification("Aivana", { body: t("notificationsEnabled"), tag: "aivana-permission-check" });
    } catch {
      setNotificationState("denied");
    }
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ aivana: true, version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `aivana-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const success = importBackup(parsed);
      notify(t(success ? "importSuccess" : "importError"), success ? "success" : "error");
      if (success) onClose();
    } catch {
      notify(t("importError"), "error");
    }
    event.target.value = "";
  };

  const notificationLabel = notificationState === "granted" ? t("notificationsEnabled")
    : notificationState === "denied" ? t("notificationsDenied")
      : notificationState === "unsupported" ? t("notificationsUnsupported") : t("enableNotifications");

  return (
    <Modal open={open} onClose={onClose} title={t("preferences")} eyebrow="AIVANA · YOUR COMFORT" className="preferences-modal">
      <div className="preference-group">
        <h3>{t("textSize")}</h3>
        <div className="segmented-control" aria-label={t("textSize")}>{[["standard", "standard"], ["large", "large"], ["extra", "extraLarge"]].map(([value, key]) => <button key={value} className={state.settings.textSize === value ? "active" : ""} onClick={() => updateSettings({ textSize: value })}>{t(key)}</button>)}</div>
        <Toggle checked={state.settings.reduceMotion} onChange={(value) => updateSettings({ reduceMotion: value })} label={t("reduceMotion")} />
        <Toggle checked={state.settings.spokenReminders} onChange={(value) => updateSettings({ spokenReminders: value })} label={t("spokenReminders")} icon={Volume2} />
        <Toggle checked={state.settings.voiceReplies} onChange={(value) => updateSettings({ voiceReplies: value })} label={t("voiceReplies")} icon={Volume2} />
      </div>
      <div className="preference-group">
        <h3>{t("browserNotifications")}</h3><p>{t("notificationsCopy")}</p>
        <button className="button button-secondary button-full" onClick={requestNotifications} disabled={notificationState === "granted" || notificationState === "unsupported"}>{notificationState === "denied" || notificationState === "unsupported" ? <BellOff aria-hidden="true" /> : <Bell aria-hidden="true" />}{notificationLabel}</button>
      </div>
      <div className="preference-group">
        <h3><Database aria-hidden="true" />{t("dataStorage")}</h3><p>{t("dataStorageCopy")}</p>
        <div className="backup-actions"><button className="button button-secondary" onClick={exportBackup}><Download aria-hidden="true" />{t("exportData")}</button><button className="button button-secondary" onClick={() => fileRef.current?.click()}><Upload aria-hidden="true" />{t("importData")}</button><input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={importFile} /></div>
      </div>
      <div className="preference-group danger-zone">
        {!resetArmed ? <button className="button button-danger-quiet" onClick={() => setResetArmed(true)}><RotateCcw aria-hidden="true" />{t("resetData")}</button> : <div className="reset-confirm"><h3>{t("resetTitle")}</h3><p>{t("resetBody")}</p><div><button className="button button-secondary" onClick={() => setResetArmed(false)}>{t("cancel")}</button><button className="button button-danger" onClick={() => { resetAll(); setResetArmed(false); onClose(); }}>{t("confirmReset")}</button></div></div>}
      </div>
    </Modal>
  );
}
