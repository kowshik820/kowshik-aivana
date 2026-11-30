import { useCallback, useEffect, useRef, useState } from "react";
import { AudioLines, Keyboard, Mic, MicOff, Send, Sparkles, Square, Volume2 } from "lucide-react";
import Modal from "./Modal";
import { useAivana } from "../services/AivanaContext";
import { executeCommand } from "../services/commands";
import { createRecognition, findVoice, recognitionConstructor, speakText, stopSpeaking } from "../services/speech";
import { translate } from "../services/translations";

export default function VoiceAssistant({ open, onClose }) {
  const api = useAivana();
  const { state } = api;
  const language = state.settings.language;
  const t = useCallback((key, vars) => translate(language, key, vars), [language]);
  const [status, setStatus] = useState("idle");
  const [transcript, setTranscript] = useState("");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [notice, setNotice] = useState("");
  const [voiceAvailability, setVoiceAvailability] = useState("unknown");
  const recognitionRef = useRef(null);
  const processingTimer = useRef(null);
  const supported = Boolean(recognitionConstructor());

  useEffect(() => {
    const updateVoices = () => {
      if (!window.speechSynthesis) return setVoiceAvailability("unsupported");
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return setVoiceAvailability("unknown");
      return setVoiceAvailability(findVoice(language) ? "available" : "unavailable");
    };
    updateVoices();
    window.speechSynthesis?.addEventListener("voiceschanged", updateVoices);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", updateVoices);
  }, [language]);

  useEffect(() => {
    if (!open) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      stopSpeaking();
      clearTimeout(processingTimer.current);
      setStatus("idle");
    }
  }, [open]);

  useEffect(() => () => {
    recognitionRef.current?.abort();
    stopSpeaking();
    clearTimeout(processingTimer.current);
  }, []);

  const runCommand = useCallback(async (rawText) => {
    const clean = rawText.trim();
    if (!clean) return;
    recognitionRef.current?.stop();
    stopSpeaking();
    setTranscript(clean);
    setNotice("");
    setStatus("processing");
    clearTimeout(processingTimer.current);
    processingTimer.current = setTimeout(() => {
      const result = executeCommand(clean, api);
      setMessages((current) => [...current.slice(-5), { id: `${Date.now()}`, user: clean, assistant: result.response }]);
      setInput("");
      if (!state.settings.voiceReplies) {
        setStatus("idle");
        return;
      }
      const speech = speakText(result.response, language, {
        onStart: () => setStatus("speaking"),
        onEnd: () => setStatus("idle"),
        onError: () => {
          setNotice(t("speechVoiceUnavailable"));
          setStatus("idle");
        },
      });
      if (!speech.started) {
        setNotice(t("speechVoiceUnavailable"));
        setStatus("idle");
      }
    }, 420);
  }, [api, language, state.settings.voiceReplies, t]);

  const startListening = () => {
    if (status === "listening") {
      recognitionRef.current?.stop();
      return;
    }
    if (!supported) {
      setNotice(t("voiceUnsupported"));
      return;
    }
    stopSpeaking();
    setNotice("");
    setTranscript("");
    const recognition = createRecognition({
      language,
      onStart: () => setStatus("listening"),
      onResult: ({ finalText, interim }) => {
        if (interim) setTranscript(interim);
        if (finalText) runCommand(finalText);
      },
      onError: (error) => {
        setNotice(error === "not-allowed" || error === "service-not-allowed" ? t("micDenied") : t("transcriptError"));
        setStatus("idle");
      },
      onEnd: () => {
        recognitionRef.current = null;
        setStatus((current) => current === "listening" ? "idle" : current);
      },
    });
    if (!recognition) return;
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setNotice(t("micDenied"));
      setStatus("idle");
    }
  };

  const statusLabel = status === "idle" ? t("ready") : t(status);
  return (
    <Modal open={open} onClose={onClose} title={t("voiceTitle")} eyebrow="AIVANA · VOICE COMPANION" className="voice-modal">
      <p className="voice-subtitle">{t("voiceSubtitle")}</p>
      <div className={`voice-console voice-${status}`}>
        <div className="voice-ambient" aria-hidden="true"><span /><span /><span /></div>
        <button
          className="microphone-button"
          onClick={startListening}
          aria-label={t(status === "listening" ? "stopListening" : "startListening")}
          aria-pressed={status === "listening"}
          disabled={status === "processing"}
        >
          {status === "listening" ? <Square aria-hidden="true" /> : supported ? <Mic aria-hidden="true" /> : <MicOff aria-hidden="true" />}
        </button>
        <div className="voice-status" role="status" aria-live="polite">
          <AudioLines aria-hidden="true" /><strong>{statusLabel}</strong>
        </div>
        <div className="sound-bars" aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <span key={index} style={{ "--bar": index }} />)}</div>
        <p className="recognized-speech">{transcript || (status === "listening" ? "…" : t("voiceExample1"))}</p>
      </div>

      {!supported && <div className="inline-notice notice-warning"><Keyboard aria-hidden="true" /><p>{t("voiceUnsupported")}</p></div>}
      {voiceAvailability === "unavailable" && <div className="inline-notice"><Volume2 aria-hidden="true" /><p>{t("speechVoiceUnavailable")}</p></div>}
      {notice && <div className="inline-notice notice-warning" role="alert"><MicOff aria-hidden="true" /><p>{notice}</p></div>}

      <form className="voice-text-form" onSubmit={(event) => { event.preventDefault(); runCommand(input); }}>
        <label htmlFor="voice-text-input" className="sr-only">{t("typePlaceholder")}</label>
        <input id="voice-text-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder={t("typePlaceholder")} />
        <button className="button button-primary" type="submit" disabled={!input.trim() || status === "processing"}><Send aria-hidden="true" />{t("send")}</button>
      </form>

      {messages.length > 0 && (
        <div className="conversation" aria-live="polite">
          {messages.map((message) => (
            <div className="conversation-pair" key={message.id}>
              <div className="speech-bubble bubble-user"><span>{t("youSaid")}</span><p>{message.user}</p></div>
              <div className="speech-bubble bubble-aivana"><span><Sparkles aria-hidden="true" />{t("aivanaSaid")}</span><p>{message.assistant}</p></div>
            </div>
          ))}
        </div>
      )}

      <div className="voice-examples">
        <p>{t("trySaying")}</p>
        <div>{["voiceExample1", "voiceExample2", "voiceExample3"].map((key) => <button key={key} onClick={() => runCommand(t(key))}>{t(key)}</button>)}</div>
      </div>
      <p className="voice-privacy-note">{t("voiceLocalNote")}</p>
    </Modal>
  );
}
