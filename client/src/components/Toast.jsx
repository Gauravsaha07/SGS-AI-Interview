import React from "react";
import { AlertTriangle, ShieldAlert, X } from "lucide-react";

const Toast = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const isDanger = toast.variant === "danger";

  return (
    <div
      role="alert"
      aria-live={isDanger ? "assertive" : "polite"}
      className="fixed top-20 right-4 z-50 w-[calc(100vw-2rem)] sm:w-full max-w-md pointer-events-auto"
    >
      <div
        className={`rounded-2xl border p-4 shadow-xl flex items-start gap-3.5 transition-all ${
          isDanger
            ? "bg-rose-600 border-rose-700 text-white"
            : "bg-amber-50 border-amber-300 text-amber-950"
        }`}
      >
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            isDanger
              ? "bg-rose-700/80 text-white"
              : "bg-amber-100 border border-amber-200/80 text-amber-700"
          }`}
        >
          {isDanger ? (
            <ShieldAlert className="w-5 h-5" />
          ) : (
            <AlertTriangle className="w-5 h-5" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          {toast.title && (
            <div className="text-xs font-extrabold uppercase tracking-wider">
              {toast.title}
            </div>
          )}
          <p
            className={`text-xs leading-relaxed font-medium ${
              isDanger ? "text-rose-50" : "text-amber-900"
            }`}
          >
            {toast.message}
          </p>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss warning"
            className={`p-1 rounded-lg transition-colors shrink-0 ${
              isDanger
                ? "text-rose-100 hover:text-white hover:bg-rose-700/70"
                : "text-amber-600 hover:text-amber-950 hover:bg-amber-100"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default Toast;
