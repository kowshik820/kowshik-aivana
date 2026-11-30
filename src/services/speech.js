import { languages } from "./translations";

export function recognitionConstructor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function getLocale(language) {
  return languages.find((item) => item.code === language)?.locale || "en-IN";
}

export function createRecognition({ language, onResult, onError, onEnd, onStart }) {
  const Recognition = recognitionConstructor();
  if (!Recognition) return null;
  const recognition = new Recognition();
  recognition.lang = getLocale(language);
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = onStart;
  recognition.onerror = (event) => onError?.(event.error || "unknown");
  recognition.onend = () => onEnd?.();
  recognition.onresult = (event) => {
    let interim = "";
    let finalText = "";
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const value = event.results[index][0].transcript;
      if (event.results[index].isFinal) finalText += value;
      else interim += value;
    }
    onResult?.({ finalText: finalText.trim(), interim: interim.trim() });
  };
  return recognition;
}

function availableVoices() {
  return typeof window !== "undefined" && window.speechSynthesis
    ? window.speechSynthesis.getVoices()
    : [];
}

export function findVoice(language) {
  const locale = getLocale(language).toLowerCase();
  const base = language.toLowerCase();
  const voices = availableVoices();
  return voices.find((voice) => voice.lang.toLowerCase() === locale)
    || voices.find((voice) => voice.lang.toLowerCase().startsWith(base))
    || null;
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
}

export function speakText(text, language = "en", handlers = {}) {
  stopSpeaking();
  if (typeof window === "undefined" || !window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    handlers.onError?.("unsupported");
    return { started: false, reason: "unsupported" };
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = getLocale(language);
  utterance.rate = 0.88;
  utterance.pitch = 1;
  utterance.volume = 1;
  const voice = findVoice(language);
  const voices = availableVoices();
  if (voices.length > 0 && !voice) {
    handlers.onError?.("voice-unavailable");
    return { started: false, reason: "voice-unavailable" };
  }
  if (voice) utterance.voice = voice;
  utterance.onstart = () => handlers.onStart?.(voice);
  utterance.onend = () => handlers.onEnd?.();
  utterance.onerror = (event) => {
    if (event.error !== "canceled" && event.error !== "interrupted") handlers.onError?.(event.error);
    else handlers.onEnd?.();
  };
  window.speechSynthesis.speak(utterance);
  return { started: true, reason: voice ? "matched" : "browser-default" };
}
