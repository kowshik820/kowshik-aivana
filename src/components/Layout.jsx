import { AudioLines, CalendarDays, HeartHandshake, History, Home, Languages, Mic, Pill, Settings2, ShieldCheck } from "lucide-react";
import { useAivana } from "../services/AivanaContext";
import { languages, translate } from "../services/translations";

const navItems = [
  { id: "today", label: "today", icon: Home },
  { id: "medicines", label: "medicines", icon: Pill },
  { id: "history", label: "history", icon: History },
  { id: "family", label: "family", icon: HeartHandshake },
  { id: "daily", label: "daily", icon: CalendarDays },
];

export default function Layout({ page, onNavigate, onVoice, onPreferences, children }) {
  const { state, canStore, updateSettings } = useAivana();
  const language = state.settings.language;
  const t = (key, vars) => translate(language, key, vars);
  return (
    <div className={`app-shell text-${state.settings.textSize} ${state.settings.reduceMotion ? "reduce-motion" : ""}`}>
      <a className="skip-link" href="#main-content">{t("skipToContent")}</a>
      <header className="app-header">
        <div className="header-inner">
          <button className="brand" onClick={() => onNavigate("today")} aria-label="Aivana home">
            <span className="brand-mark"><AudioLines aria-hidden="true" /></span>
            <span><strong>Aivana</strong><small>{t("appTagline")}</small></span>
          </button>
          <nav className="desktop-nav" aria-label={t("menu")}>
            {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? "active" : ""} onClick={() => onNavigate(id)} aria-current={page === id ? "page" : undefined}><Icon aria-hidden="true" />{t(label)}</button>)}
          </nav>
          <div className="header-tools">
            <label className="language-select"><Languages aria-hidden="true" /><span className="sr-only">{t("language")}</span><select value={language} onChange={(event) => updateSettings({ language: event.target.value })}>{languages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}</select></label>
            <button className="icon-button preferences-button" onClick={onPreferences} aria-label={t("preferences")}><Settings2 aria-hidden="true" /></button>
          </div>
        </div>
      </header>

      {!canStore && <div className="storage-warning" role="alert">{t("storageUnavailable")}</div>}
      <main id="main-content" className="app-main" tabIndex={-1}><div key={page} className="page-transition">{children}</div></main>

      <footer className="app-footer">
        <div><ShieldCheck aria-hidden="true" /><p><strong>{t("safetyTitle")}</strong><span>{t("safetyCopy")}</span></p></div>
        <p>{t("reminderLimits")}</p>
      </footer>

      <button className="global-voice-button" onClick={onVoice} aria-label={t("openVoice")}><span className="global-voice-icon"><Mic aria-hidden="true" /></span><span>{t("talkToAivana")}</span></button>
      <nav className="mobile-nav" aria-label={t("menu")}>
        {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? "active" : ""} onClick={() => onNavigate(id)} aria-current={page === id ? "page" : undefined}><Icon aria-hidden="true" /><span>{t(label)}</span></button>)}
      </nav>
    </div>
  );
}
