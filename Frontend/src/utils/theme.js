import { useSyncExternalStore, useCallback } from "react";

/**
 * Shared light / dark theme store.
 * Save as: src/utils/theme.js   (requires React 18+)
 */

const KEY = "app-theme";
const listeners = new Set();

/* ------------------------------------------------------------------ */
/* Typography & Global Styles                                          */
/* ------------------------------------------------------------------ */

export const FONT_STACK =
  '"Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const injectFonts = () => {
  if (typeof document === "undefined" || document.getElementById("app-font-style")) return;
  const head = document.head;

  const pre1 = document.createElement("link");
  pre1.rel = "preconnect";
  pre1.href = "https://fonts.googleapis.com";
  const pre2 = document.createElement("link");
  pre2.rel = "preconnect";
  pre2.href = "https://fonts.gstatic.com";
  pre2.crossOrigin = "anonymous";
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.id = "app-font-link";
  css.href =
    "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";

  const style = document.createElement("style");
  style.id = "app-font-style";
  style.textContent = `
    :root { --font-ui: ${FONT_STACK}; }
    html, body, button, input, select, textarea, .font-sans { font-family: var(--font-ui); }
    body {
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      text-rendering: optimizeLegibility;
      font-feature-settings: "kern", "liga";
    }
    h1, h2, h3 { letter-spacing: -0.015em; }
    .tabular-nums { font-variant-numeric: tabular-nums; }
    :focus-visible { outline: 2px solid rgb(22 112 201 / 0.7); outline-offset: 2px; }
    .dark :focus-visible { outline-color: rgb(56 189 248 / 0.7); }

    /* ---- Dark mode safety net (scoped to main content) ----
       Only remaps hard-coded light colors. Elements with their own
       dark: class are left alone.                                  */
    :where(.dark main) :where(h1, h2, h3, h4) { color: #f8fafc; }

    .dark main .text-gray-900:not([class*="dark:text-"]),
    .dark main .text-slate-900:not([class*="dark:text-"]),
    .dark main .text-black:not([class*="dark:text-"]),
    .dark main .text-\\[\\#10243C\\]:not([class*="dark:text-"]),
    .dark main .text-\\[\\#111827\\]:not([class*="dark:text-"]) { color: #f8fafc !important; }

    .dark main .text-gray-800:not([class*="dark:text-"]),
    .dark main .text-slate-800:not([class*="dark:text-"]),
    .dark main .text-\\[\\#1f2937\\]:not([class*="dark:text-"]) { color: #e2e8f0 !important; }

    .dark main .text-gray-700:not([class*="dark:text-"]),
    .dark main .text-slate-700:not([class*="dark:text-"]),
    .dark main .text-\\[\\#334155\\]:not([class*="dark:text-"]),
    .dark main .text-\\[\\#374151\\]:not([class*="dark:text-"]),
    .dark main .text-\\[\\#334960\\]:not([class*="dark:text-"]) { color: #cbd5e1 !important; }

    .dark main .text-gray-600:not([class*="dark:text-"]),
    .dark main .text-gray-500:not([class*="dark:text-"]),
    .dark main .text-gray-400:not([class*="dark:text-"]),
    .dark main .text-slate-600:not([class*="dark:text-"]),
    .dark main .text-slate-500:not([class*="dark:text-"]),
    .dark main .text-slate-400:not([class*="dark:text-"]),
    .dark main .text-\\[\\#4A6078\\]:not([class*="dark:text-"]),
    .dark main .text-\\[\\#5D718A\\]:not([class*="dark:text-"]) { color: #94a3b8 !important; }

    .dark main .bg-white:not([class*="dark:bg-"]) { background-color: #11151D !important; }

    .dark main .bg-gray-50:not([class*="dark:bg-"]),
    .dark main .bg-gray-100:not([class*="dark:bg-"]),
    .dark main .bg-slate-50:not([class*="dark:bg-"]),
    .dark main .bg-slate-100:not([class*="dark:bg-"]) { background-color: #0A0D13 !important; }

    .dark main .border-gray-100:not([class*="dark:border-"]),
    .dark main .border-gray-200:not([class*="dark:border-"]),
    .dark main .border-slate-100:not([class*="dark:border-"]),
    .dark main .border-slate-200:not([class*="dark:border-"]) { border-color: rgba(255,255,255,0.08) !important; }

    .dark main .bg-red-50:not([class*="dark:bg-"]),
    .dark main .bg-rose-50:not([class*="dark:bg-"]) { background-color: rgba(251,113,133,0.10) !important; }

    .dark main .border-red-200:not([class*="dark:border-"]),
    .dark main .border-rose-200:not([class*="dark:border-"]) { border-color: rgba(251,113,133,0.25) !important; }

    .dark main .text-red-600:not([class*="dark:text-"]),
    .dark main .text-red-700:not([class*="dark:text-"]),
    .dark main .text-red-800:not([class*="dark:text-"]),
    .dark main .text-rose-600:not([class*="dark:text-"]),
    .dark main .text-rose-700:not([class*="dark:text-"]),
    .dark main .text-rose-800:not([class*="dark:text-"]) { color: #fda4af !important; }

    .dark main .bg-green-50:not([class*="dark:bg-"]),
    .dark main .bg-emerald-50:not([class*="dark:bg-"]) { background-color: rgba(52,211,153,0.10) !important; }

    .dark main .border-green-200:not([class*="dark:border-"]),
    .dark main .border-emerald-200:not([class*="dark:border-"]) { border-color: rgba(52,211,153,0.25) !important; }

    .dark main .text-green-600:not([class*="dark:text-"]),
    .dark main .text-green-700:not([class*="dark:text-"]),
    .dark main .text-green-800:not([class*="dark:text-"]),
    .dark main .text-emerald-600:not([class*="dark:text-"]),
    .dark main .text-emerald-700:not([class*="dark:text-"]),
    .dark main .text-emerald-800:not([class*="dark:text-"]) { color: #6ee7b7 !important; }

    .dark main .bg-amber-50:not([class*="dark:bg-"]),
    .dark main .bg-yellow-50:not([class*="dark:bg-"]) { background-color: rgba(251,191,36,0.10) !important; }

    .dark main .border-amber-200:not([class*="dark:border-"]),
    .dark main .border-yellow-200:not([class*="dark:border-"]) { border-color: rgba(251,191,36,0.25) !important; }

    .dark main .text-amber-600:not([class*="dark:text-"]),
    .dark main .text-amber-700:not([class*="dark:text-"]),
    .dark main .text-amber-800:not([class*="dark:text-"]),
    .dark main .text-yellow-600:not([class*="dark:text-"]),
    .dark main .text-yellow-700:not([class*="dark:text-"]),
    .dark main .text-yellow-800:not([class*="dark:text-"]) { color: #fcd34d !important; }

    .dark main .bg-blue-50:not([class*="dark:bg-"]),
    .dark main .bg-sky-50:not([class*="dark:bg-"]) { background-color: rgba(56,189,248,0.10) !important; }

    .dark main .border-blue-200:not([class*="dark:border-"]),
    .dark main .border-sky-200:not([class*="dark:border-"]) { border-color: rgba(56,189,248,0.25) !important; }

    .dark main .text-blue-600:not([class*="dark:text-"]),
    .dark main .text-blue-700:not([class*="dark:text-"]),
    .dark main .text-blue-800:not([class*="dark:text-"]),
    .dark main .text-sky-600:not([class*="dark:text-"]),
    .dark main .text-sky-700:not([class*="dark:text-"]),
    .dark main .text-sky-800:not([class*="dark:text-"]) { color: #7dd3fc !important; }
  `;
  head.append(pre1, pre2, css, style);
};
injectFonts();

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

const readInitial = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch (e) {
    /* storage unavailable */
  }
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
};

let current = typeof window !== "undefined" ? readInitial() : "light";

const apply = (t) => {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", t === "dark");
  document.documentElement.style.colorScheme = t;
};
apply(current);

/* Keep the page in step with the toggle, even if other code adds or removes "dark" */
const enforce = () => {
  const root = document.documentElement;
  if (root.classList.contains("dark") !== (current === "dark")) apply(current);
  if (current === "light" && document.body?.classList.contains("dark")) {
    document.body.classList.remove("dark");
  }
};

if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
  window.__themeObserver?.disconnect(); // avoids two observers after a hot reload
  window.__themeObserver = new MutationObserver(enforce);
  [document.documentElement, document.body].forEach((el) => {
    if (el) window.__themeObserver.observe(el, { attributes: true, attributeFilter: ["class"] });
  });
  enforce();
}

const subscribe = (cb) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const setTheme = (t) => {
  current = t;
  try {
    localStorage.setItem(KEY, t);
  } catch (e) {
    /* ignore */
  }
  apply(t);
  listeners.forEach((l) => l());
};

export const useTheme = () => {
  const theme = useSyncExternalStore(subscribe, () => current, () => "light");
  const toggle = useCallback(() => setTheme(current === "dark" ? "light" : "dark"), []);
  return { theme, isDark: theme === "dark", toggle, setTheme };
};

/* ------------------------------------------------------------------ */
/* Dashboard class tokens                                              */
/* ------------------------------------------------------------------ */

export const tokens = {
  light: {
    page: "bg-[#EFF4FA] text-[#334960] antialiased",
    card: "bg-white border border-[#DCE7F3] shadow-[0_1px_3px_rgba(16,36,60,0.06)]",

    title: "text-[#10243C] font-semibold tracking-tight",
    text: "text-[#334960]",
    muted: "text-[#4A6078]",
    faint: "text-[#55697F]",

    track: "bg-[#E3EDF8]",
    ringTrack: "rgba(22,112,201,0.12)",
    topbar: "bg-white/90 backdrop-blur border-b border-[#DCE7F3]",
    iconBtn: "bg-white border border-[#D6E3F1] text-[#4A6078] hover:bg-[#EAF4FF] hover:text-[#1263B3] transition-colors",

    seg: "bg-[#E8F1FB] p-1",
    segOn: "bg-white text-[#1263B3] shadow-sm ring-1 ring-[#D6E3F1]",
    segOff: "text-[#4A6078] hover:text-[#10243C]",

    tile: "border border-[#E0EAF5] bg-white text-[#10243C] shadow-[0_1px_2px_rgba(22,112,201,0.05)] hover:-translate-y-0.5 hover:border-[#8AC8FF] hover:bg-[#F7FBFF] hover:shadow-md hover:shadow-[#349dff]/10 transition-all duration-200",
    tileOff: "cursor-not-allowed border border-[#E8EEF5] bg-[#EEF3F9] text-[#5D718A]",
    tileIcon: "text-[#1670C9]",
    tileIconOff: "text-[#AEBCCD]",
    tileNote: "text-[#55697F]",

    breakOk: "bg-[#FFF8EB] border border-[#F8DFA8]",
    breakOver: "bg-[#FFF1F3] border border-[#FBCBD3]",
    banner: "border-[#F8DFA8] bg-[#FFF8EB] text-[#8A4B08]",
    runningChip: "bg-[#FFF8EB] text-[#9A5308] border border-[#F8DFA8]",
    endBtn: "bg-[#1670C9] text-white hover:bg-[#115FAC] shadow-sm transition-colors duration-200",

    tones: {
      blue: "text-[#1670C9]",
      amber: "text-[#B45309]",
      rose: "text-[#D11F45]",
      emerald: "text-[#047857]",
    },

    chart: {
      grid: "#E6EEF7",
      axis: "#5D718A",
      tipBg: "#ffffff",
      tipBorder: "#D6E3F1",
      tipText: "#10243C",
      bar: "#349DFF",
      area: "#1670C9",
      areaTop: "#349DFF",
      cursor: "#EEF5FD",
    },

    hero: {
      wrap: "bg-gradient-to-br from-[#0F5FAE] via-[#1670C9] to-[#1874CC] text-white shadow-lg shadow-[#1670C9]/20",
      glowA: "bg-[#8AC8FF]/25 blur-3xl",
      glowB: "bg-white/10 blur-3xl",
      pill: "border border-white/20 bg-white/10 text-white",
      pillSub: "text-blue-50",
      sub: "text-blue-50",
      subFaint: "text-blue-50",
      ringColor: "#ffffff",
      ringTrack: "rgba(255,255,255,0.22)",
      checkIn: "bg-white text-[#0F5FAE] hover:bg-[#EAF4FF] shadow-sm disabled:bg-white/20 disabled:text-white/60 disabled:shadow-none",
      checkOut: "border border-white/35 bg-white/10 text-white hover:bg-white/20 disabled:border-white/15 disabled:text-white/50 disabled:hover:bg-white/10",
      skeleton: "bg-white/25 animate-pulse",
    },
  },

  dark: {
    page: "bg-[#0A0D13] text-slate-300 antialiased",
    card: "bg-[#11151D] border border-white/[0.08]",

    title: "text-slate-50 font-semibold tracking-tight",
    text: "text-slate-300",
    muted: "text-slate-400",
    faint: "text-slate-400",

    track: "bg-white/[0.07]",
    ringTrack: "rgba(148,163,184,0.18)",
    topbar: "bg-[#11151D]/90 backdrop-blur border-b border-white/[0.08]",
    iconBtn: "bg-white/[0.04] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-colors",

    seg: "bg-white/[0.06] p-1",
    segOn: "bg-white/10 text-white shadow-sm",
    segOff: "text-slate-400 hover:text-slate-100",

    tile: "border border-white/[0.08] bg-white/[0.03] text-slate-100 hover:-translate-y-0.5 hover:border-sky-400/50 hover:bg-white/[0.06] transition-all duration-200",
    tileOff: "cursor-not-allowed border border-white/5 bg-transparent text-slate-500",
    tileIcon: "text-sky-400",
    tileIconOff: "text-slate-700",
    tileNote: "text-slate-400",

    breakOk: "bg-amber-400/10 border border-amber-400/20",
    breakOver: "bg-rose-400/10 border border-rose-400/20",
    banner: "border-amber-400/25 bg-amber-400/10 text-amber-200",
    runningChip: "bg-amber-400/10 text-amber-300 border border-amber-400/20",
    endBtn: "bg-sky-400 text-slate-950 hover:bg-sky-300 shadow-sm transition-colors duration-200",

    tones: {
      blue: "text-sky-400",
      amber: "text-amber-400",
      rose: "text-rose-400",
      emerald: "text-emerald-400",
    },

    chart: {
      grid: "#1c2230",
      axis: "#94a3b8",
      tipBg: "#11151D",
      tipBorder: "#2a3346",
      tipText: "#e2e8f0",
      bar: "#38bdf8",
      area: "#38bdf8",
      areaTop: "#0ea5e9",
      cursor: "#1c2230",
    },

    hero: {
      wrap: "bg-gradient-to-br from-[#111c36] via-[#0e1626] to-[#0A0D13] border border-white/10 text-white",
      glowA: "bg-sky-400/15 blur-3xl",
      glowB: "bg-blue-500/10 blur-3xl",
      pill: "border border-white/10 bg-white/5 text-slate-200",
      pillSub: "text-slate-400",
      sub: "text-slate-400",
      subFaint: "text-slate-400",
      ringColor: "#38bdf8",
      ringTrack: "rgba(255,255,255,0.08)",
      checkIn: "bg-sky-400 text-slate-950 hover:bg-sky-300 disabled:bg-white/10 disabled:text-slate-400",
      checkOut: "border border-white/15 bg-white/5 text-white hover:bg-white/10 disabled:border-white/5 disabled:text-slate-500 disabled:hover:bg-white/5",
      skeleton: "bg-white/10 animate-pulse",
    },
  },
};