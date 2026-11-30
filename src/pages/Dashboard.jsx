import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight, CalendarCheck, Check, CheckCircle2, Clock3, HeartHandshake, Mic, Pill, Sparkles } from "lucide-react";
import { useAivana } from "../services/AivanaContext";
import { formatClockTime, formatDate, formatDateTime, formatTime, greetingFor, minutesUntil } from "../utils/date";
import { appointmentDate, getCounts, getNextReminder, getTodayItems, getUpcomingAppointments } from "../utils/schedule";
import { translate } from "../services/translations";
import MedicationCard from "../components/MedicationCard";
import Reveal from "../components/Reveal";

export default function Dashboard({ onVoice, onNavigate, onAddMedicine, onTaken }) {
  const { state, updateSettings } = useAivana();
  const language = state.settings.language;
  const t = (key, vars) => translate(language, key, vars);
  const [now, setNow] = useState(new Date());
  const heroRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let frame = null;
    const update = () => {
      frame = null;
      if (!heroRef.current) return;
      const rect = heroRef.current.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, -rect.top / Math.max(rect.height * 0.8, 1)));
      heroRef.current.style.setProperty("--hero-progress", progress.toFixed(3));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (frame) cancelAnimationFrame(frame); };
  }, []);

  const items = useMemo(() => getTodayItems(state, now), [state, now]);
  const counts = getCounts(items);
  const next = getNextReminder(state, now);
  const upcomingAppointments = getUpcomingAppointments(state.appointments, now);
  const today = new Date().toISOString().slice(0, 10);
  const doneActivities = state.activities.filter((item) => item.completedDates.includes(today)).length;
  const nextTiming = next ? next.status === "due" ? t("dueNow") : next.day === "tomorrow" ? t("tomorrowAt", { time: formatTime(next.time, language) })
    : (() => { const minutes = minutesUntil(next.date, next.time, now); return minutes < 60 ? t("inMinutes", { count: Math.max(1, minutes) }) : t("inHours", { count: Math.ceil(minutes / 60) }); })() : "";

  return (
    <>
      <section className="today-hero" ref={heroRef}>
        <div className="hero-background" aria-hidden="true"><span className="wash wash-one" /><span className="wash wash-two" /><span className="hero-grid" /></div>
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="hero-live hero-enter" style={{ "--enter-order": 0 }}><span className="live-dot" />{formatDate(now, language, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
            <h1 className="hero-enter" style={{ "--enter-order": 1 }}>{t(greetingFor(now))}{state.settings.userName ? `, ${state.settings.userName}` : ""}.<span>{t("welcome")}</span></h1>
            <p className="hero-description hero-enter" style={{ "--enter-order": 2 }}>{t("heroCopy")}</p>
            <div className="hero-actions hero-enter" style={{ "--enter-order": 3 }}>
              <button className="button button-hero" onClick={onVoice}><span className="button-mic"><Mic aria-hidden="true" /></span>{t("talkToAivana")}<ArrowRight aria-hidden="true" /></button>
              <button className="button button-text" onClick={() => document.getElementById("today-schedule")?.scrollIntoView({ behavior: state.settings.reduceMotion ? "auto" : "smooth" })}>{t("todaysSchedule")}<ArrowDown aria-hidden="true" /></button>
            </div>
            <div className="hero-clock hero-enter" style={{ "--enter-order": 4 }}>
              <Clock3 aria-hidden="true" /><time dateTime={now.toISOString()}>{formatClockTime(now, language)}</time><span>{new Intl.DateTimeFormat(language === "en" ? "en-IN" : `${language}-IN`, { second: "2-digit" }).format(now)}s</span>
            </div>
          </div>

          <div className="next-reminder-stage hero-enter" style={{ "--enter-order": 2 }}>
            <div className="care-orbit" aria-hidden="true"><span className="orbit orbit-outer" /><span className="orbit orbit-middle" /><span className="orbit-dot dot-one" /><span className="orbit-dot dot-two" /><div className="aivana-presence"><AudioWave /></div></div>
            <article className="next-reminder-card">
              <div className="next-card-top"><span><Sparkles aria-hidden="true" />{t("nextReminder")}</span><span className="soft-badge">{nextTiming || t("ready")}</span></div>
              {next ? <>
                <div className="next-medicine-icon"><Pill aria-hidden="true" /></div>
                <h2>{next.name}</h2>
                <p className="next-time">{formatTime(next.time, language)}</p>
                <p className="next-day">{next.day === "tomorrow" ? t("dayTomorrow") : t("dayToday")} · {t("repeatDaily")}</p>
                {next.day === "today" && next.status === "due" && <button className="button button-taken button-full" onClick={() => onTaken(next)}><Check aria-hidden="true" />{t("markTaken")}</button>}
              </> : <div className="next-empty"><CheckCircle2 aria-hidden="true" /><h2>{counts.total ? t("allTaken") : t("noNextReminder")}</h2><p>{t("noMedicinesYet")}</p><button className="button button-secondary" onClick={onAddMedicine}>{t("addMedicine")}</button></div>}
            </article>
            <div className="next-card-shadow" aria-hidden="true" />
          </div>
        </div>
        <div className="scroll-cue" aria-hidden="true"><span />{t("todaysSchedule")}</div>
      </section>

      <div className="dashboard-content">
        {state.settings.starterNoticeVisible && state.medicines.some((item) => item.isExample) && <div className="starter-notice"><Sparkles aria-hidden="true" /><p>{t("starterNotice")}</p><button onClick={() => updateSettings({ starterNoticeVisible: false })}>{t("dismiss")}</button></div>}
        <Reveal className="schedule-section" >
          <div id="today-schedule" className="section-heading">
            <div><p className="eyebrow">AIVANA · {formatDate(now, language, { day: "2-digit", month: "short", year: false }).toUpperCase()}</p><h2>{t("todaysSchedule")}</h2></div>
            <button className="button button-secondary" onClick={() => onNavigate("medicines")}>{t("viewAll")}<ArrowRight aria-hidden="true" /></button>
          </div>
          <div className="daily-stats">
            <div className="stat-block stat-total"><span><Pill aria-hidden="true" /></span><strong>{counts.total}</strong><p>{t("todaysSchedule")}</p></div>
            <div className="stat-block stat-complete"><span><CheckCircle2 aria-hidden="true" /></span><strong>{counts.completed}</strong><p>{t("completed")}</p></div>
            <div className="stat-block stat-pending"><span><Clock3 aria-hidden="true" /></span><strong>{counts.pending}</strong><p>{t("pending")}</p></div>
          </div>
          <div className="medicine-list dashboard-medicine-list">
            {items.length ? items.map((medicine, index) => <div className="stagger-item" style={{ "--item-order": index }} key={medicine.id}><MedicationCard medicine={medicine} onTaken={onTaken} compact /></div>) : <div className="empty-state"><Pill aria-hidden="true" /><h3>{t("noSchedule")}</h3><p>{t("noMedicinesYet")}</p><button className="button button-primary" onClick={onAddMedicine}>{t("addFirst")}</button></div>}
          </div>
        </Reveal>

        <Reveal className="daily-glance" delay={100}>
          <div className="section-heading"><div><p className="eyebrow">BEYOND MEDICINES</p><h2>{t("quickDaily")}</h2></div><button className="button button-text" onClick={() => onNavigate("daily")}>{t("daily")}<ArrowRight aria-hidden="true" /></button></div>
          <div className="glance-grid">
            <button className="glance-card" onClick={() => onNavigate("daily")}><span className="glance-icon"><CalendarCheck aria-hidden="true" /></span><span><small>{t("nextAppointment")}</small><strong>{upcomingAppointments[0]?.doctor || t("noAppointments")}</strong><p>{upcomingAppointments[0] ? formatDateTime(appointmentDate(upcomingAppointments[0]), language) : t("noDailyPlans")}</p></span><ArrowRight aria-hidden="true" /></button>
            <button className="glance-card" onClick={() => onNavigate("daily")}><span className="glance-icon sage"><CheckCircle2 aria-hidden="true" /></span><span><small>{t("activities")}</small><strong>{t("activityCount", { done: doneActivities, total: state.activities.length })}</strong><p>{state.activities.length ? t("doneToday") : t("noActivities")}</p></span><ArrowRight aria-hidden="true" /></button>
            <button className="glance-card" onClick={() => onNavigate("family")}><span className="glance-icon peach"><HeartHandshake aria-hidden="true" /></span><span><small>{t("family")}</small><strong>{state.contacts[0]?.name || t("noContacts")}</strong><p>{t("familyMonitor")}</p></span><ArrowRight aria-hidden="true" /></button>
          </div>
        </Reveal>
      </div>
    </>
  );
}

function AudioWave() {
  return <div className="audio-wave">{[1, 2, 3, 4, 5].map((bar) => <span key={bar} />)}</div>;
}
