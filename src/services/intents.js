import { to24Hour } from "../utils/date";

function cleanName(value = "") {
  const cleaned = value
    .replace(/^(my|the|a|to take|take)\s+/i, "")
    .replace(/\b(medicine|medication|pill|tablet)s?\b/gi, "medicine")
    .replace(/\s+(please|now)$/i, "")
    .trim();
  if (!cleaned || /^(my\s*)?(medicine|medication|pill|tablet)$/i.test(cleaned)) return "Medicine";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function parseSpokenTime(text, language = "en") {
  const normalized = text.toLowerCase().replace(/[०-९]/g, (digit) => "०१२३४५६७८९".indexOf(digit));
  const match = normalized.match(/(?:at|by|around|बजे|गंटलकु|గంటలకు|గంటల\s*కు)?\s*(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?|am|pm)?/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = match[2] || "00";
  if (hour > 23 || Number(minute) > 59) return null;
  let period = match[3]?.replaceAll(".", "").toUpperCase() || "";
  const hindiNight = /(रात|शाम|सायं|సాయంత్రం|रात्रि)/i.test(normalized);
  const teluguNight = /(రాత్రి|సాయంత్రం)/i.test(normalized);
  const morning = /(सुबह|उदयं|ఉదయం)/i.test(normalized);
  const afternoon = /(दोपहर|मध्याह्नं|మధ్యాహ్నం)/i.test(normalized);
  if (!period && hour <= 12) {
    if (hindiNight || teluguNight || afternoon) period = "PM";
    else if (morning) period = "AM";
  }
  if (period) return to24Hour(hour, minute, period);
  if (hour === 0) return `00:${minute}`;
  return `${String(hour).padStart(2, "0")}:${minute}`;
}

export function interpretCommand(rawText, language = "en") {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  if (!text) return { type: "unknown" };

  const addPattern = lower.match(/(?:remind me(?: to take)?|add|set(?: a)? reminder(?: for)?)(?:\s+(?:my|the))?\s+(.+?)\s+(?:at|by|around)\s+(\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?|am|pm)?)/i);
  const hindiAdd = /(याद दिला|रिमाइंडर|याद करा)/.test(text) && /(दवा|दवाई|మందు)/.test(text);
  const teluguAdd = /(గుర్తు చేయి|గుర్తుచేయి|रिमाइंडर)/.test(text) && /(మందు|मंदु)/.test(text);
  const time = parseSpokenTime(text, language);

  if (time && (addPattern || hindiAdd || teluguAdd)) {
    let name = "Medicine";
    if (addPattern?.[1]) name = cleanName(addPattern[1]);
    if (language === "hi") {
      const hindiName = text.match(/मेरी\s+([^0-9]+?)\s+(?:दवा|दवाई)/);
      if (hindiName?.[1] && !/(रात|सुबह|शाम|बजे)/.test(hindiName[1])) name = `${hindiName[1].trim()} दवा`;
    }
    if (language === "te") {
      const teluguName = text.match(/నా\s+([^0-9]+?)\s*మందు/);
      if (teluguName?.[1] && !/(రాత్రి|ఉదయం|సాయంత్రం|గంటల)/.test(teluguName[1])) name = `${teluguName[1].trim()} మందు`;
    }
    return { type: "addMedicine", name, time };
  }

  if (/(delete|remove).*(medicine|reminder)/i.test(lower)) return { type: "help" };

  if (/(next|upcoming).*(reminder|medicine)|कब.*(दवा|रिमाइंडर)|(अगला|अगली).*(दवा|रिमाइंडर)|తదుపరి.*(మందు|రిమైండర్)|తర్వాత.*(మందు|రిమైండర్)/i.test(text)) {
    return { type: "nextReminder" };
  }

  if (/(what|which|list|show).*(medicine|medication).*(today|schedule)|(?:today'?s).*(medicine|medication)|आज.*(कौन|क्या|सूची|दवा)|ఈరోజు.*(మందులు|మందు)/i.test(text)) {
    return { type: "listMedicines" };
  }

  if (/(i have|i've|i took|taken|mark|confirm).*(taken|took|medicine|confirm)|मैंने.*(दवा|दवाई).*(ले ली|ली|लिया)|दवा.*(ले ली|खा ली)|నేను.*(మందు|మందులు).*(తీసుకున్నాను|వేసుకున్నాను)/i.test(text)) {
    const named = lower.match(/(?:i have taken|i've taken|i took|mark|confirm)\s+(?:my\s+)?(.+?)(?:\s+(?:as\s+)?(?:taken|done))?[.!?]?$/i);
    const candidate = named?.[1]?.replace(/[.!?]$/g, "").trim();
    const isGeneric = !candidate || /^(my\s+)?(medicine|medication|pill|tablet|it)$/i.test(candidate);
    return { type: "confirmMedicine", name: isGeneric ? null : cleanName(candidate) };
  }

  if (/(what time|current time|time is it)|समय क्या|कितने बजे|సమయం ఎంత/i.test(text)) return { type: "currentTime" };
  if (/^(hello|hi|hey|namaste|नमस्ते|नमस्कार|హలో|నమస్కారం)\b/i.test(text)) return { type: "greeting" };
  if (/(help|what can you do)|मदद|सहायता|సహాయం/i.test(text)) return { type: "help" };
  return { type: "unknown" };
}
