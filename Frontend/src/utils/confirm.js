import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { tokens, useTheme } from "./theme";

const VARIANTS = {
  danger: {
    title: "Are you sure?",
    icon: "M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4h6v3",
  },
  warning: {
    title: "Please check",
    icon: "M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z",
  },
  info: {
    title: "Confirm action",
    icon: "M12 16v-4m0-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  },
};

const BUTTON_BASE = "min-w-[7rem] px-5 py-2.5 text-sm font-semibold rounded-xl transition-colors duration-200";

/* Rendered into document.body, so it can cover the whole screen */
function ConfirmModal({ t, message, title, confirmText, cancelText, type, onClose }) {
  const { theme } = useTheme();
  const c = tokens[theme];
  const variant = VARIANTS[type] ?? VARIANTS.info;
  const titleId = `confirm-title-${t.id}`;
  const messageId = `confirm-message-${t.id}`;

  // fade and scale in after the first paint, out when the toast is dismissed
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const open = mounted && t.visible;

  const onKeyDown = (e) => {
    if (e.key === "Escape") onClose(false);
    if (e.key !== "Tab") return;
    // keep keyboard focus inside the dialog
    const items = e.currentTarget.querySelectorAll("button");
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[10000] flex items-center justify-center p-4 transition-opacity duration-200 ${
        open ? "opacity-100" : "opacity-0"
      } ${t.visible ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={() => onClose(false)} />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onKeyDown={onKeyDown}
        className={`relative w-full max-w-md overflow-hidden rounded-3xl text-left shadow-2xl transition-transform duration-200 ${c.card} ${
          open ? "scale-100" : "scale-95"
        }`}
      >
        {/* Hero header, same gradient as the dashboard */}
        <div className={`relative overflow-hidden px-6 py-5 ${c.hero.wrap}`}>
          <div className={`absolute -right-8 -top-10 h-32 w-32 rounded-full ${c.hero.glowA}`} />
          <div className="relative flex items-center gap-4">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${c.hero.pill}`}>
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={variant.icon} />
              </svg>
            </div>
            <h2 id={titleId} className="text-lg font-bold text-white">
              {title ?? variant.title}
            </h2>
          </div>
        </div>

        <p id={messageId} className={`break-words px-6 py-6 text-[15px] leading-relaxed ${c.text}`}>
          {message}
        </p>

        <div className={`flex justify-end gap-3 px-6 pb-6`}>
          <button type="button" autoFocus onClick={() => onClose(false)} className={`${BUTTON_BASE} ${c.iconBtn}`}>
            {cancelText}
          </button>
          <button type="button" onClick={() => onClose(true)} className={`${BUTTON_BASE} ${c.endBtn}`}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Shows a themed toast-based confirmation dialog.
 * Returns a Promise<boolean> — true if confirmed, false if cancelled.
 *
 * @param {string} message - The confirmation message to display.
 * @param {object} [options]
 * @param {string} [options.title] - Heading. Defaults to one that matches the type.
 * @param {string} [options.confirmText='Confirm'] - Label for the confirm button.
 * @param {string} [options.cancelText='Cancel'] - Label for the cancel button.
 * @param {'danger'|'warning'|'info'} [options.type='danger'] - Visual style.
 */
export const confirmDialog = (
  message,
  { title, confirmText = "Confirm", cancelText = "Cancel", type = "danger" } = {},
) =>
  new Promise((resolve) => {
    toast.custom(
      (t) => (
        <ConfirmModal
          t={t}
          message={message}
          title={title}
          confirmText={confirmText}
          cancelText={cancelText}
          type={type}
          onClose={(result) => {
            toast.dismiss(t.id);
            resolve(result);
          }}
        />
      ),
      { duration: Infinity, position: "top-center" },
    );
  });