import { useEffect } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 4800);
    return () => clearTimeout(timer);
  }, [toast, onClose]);
  if (!toast) return null;
  const Icon = toast.tone === "error" ? CircleAlert : CheckCircle2;
  return (
    <div className={`toast ${toast.tone === "error" ? "toast-error" : ""}`} role="status" aria-live="polite">
      <Icon aria-hidden="true" />
      <span>{toast.message}</span>
      <button onClick={onClose} aria-label="Dismiss notification"><X aria-hidden="true" /></button>
    </div>
  );
}
