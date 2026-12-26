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

    /* ---- Dark mode safety net (scoped to main content) ---- */
    .dark main h1,
    .dark main h2,
    .dark main h3,
    .dark main h4 {
      color: #f8fafc !important;
    }

    .dark main p,
    .dark main li,
    .dark main label {
      color: #cbd5e1 !important;
    }

    .dark main .text-gray-900, .dark main .text-slate-900, .dark main .text-black,
    .dark main .text-\[\#10243C\], .dark main .text-\[\#111827\] {
      color: #f8fafc !important;
    }

    .dark main .text-gray-800, .dark main .text-slate-800,
    .dark main .text-\[\#1f2937\] {
      color: #e2e8f0 !important;
    }

    .dark main .text-gray-700, .dark main .text-slate-700,
    .dark main .text-\[\#334155\], .dark main .text-\[\#374151\] {
      color: #cbd5e1 !important;
    }

    .dark main .text-gray-600, .dark main .text-slate-600,
    .dark main .text-gray-500, .dark main .text-slate-500 {
      color: #94a3b8 !important;
    }

    .dark main .text-gray-400, .dark main .text-slate-400 {
      color: #94a3b8 !important;
    }

    .dark main .bg-white { background-color: #11151D !important; }
    .dark main .bg-gray-50, .dark main .bg-gray-100 { background-color: #0A0D13 !important; }
    .dark main .border-gray-200, .dark main .border-gray-100 { border-color: rgba(255,255,255,0.08) !important; }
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
    faint: "text-[#5D718A]",

    track: "bg-[#E3EDF8]",
    ringTrack: "rgba(22,112,201,0.12)",
    topbar: "bg-white/90 backdrop-blur border-b border-[#DCE7F3]",
    iconBtn: "bg-white border border-[#D6E3F1] text-[#4A6078] hover:bg-[#EAF4FF] hover:text-[#1263B3] transition-colors",

    seg: "bg-[#E8F1FB] p-1",
    segOn: "bg-white text-[#1263B3] shadow-sm ring-1 ring-[#D6E3F1]",
    segOff: "text-[#4A6078] hover:text-[#10243C]",

    tile: "border border-[#E0EAF5] bg-white text-[#10243C] shadow-[0_1px_2px_rgba(22,112,201,0.05)] hover:-translate-y-0.5 hover:border-[#8AC8FF] hover:bg-[#F7FBFF] hover:shadow-md hover:shadow-[#349dff]/10 transition-all duration-200",
    tileOff: "cursor-not-allowed border border-[#E8EEF5] bg-[#EEF3F9] text-[#8A9AAD]",
    tileIcon: "text-[#1670C9]",
    tileIconOff: "text-[#AEBCCD]",
    tileNote: "text-[#5D718A]",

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
    faint: "text-slate-500",

    track: "bg-white/[0.07]",
    ringTrack: "rgba(148,163,184,0.18)",
    topbar: "bg-[#11151D]/90 backdrop-blur border-b border-white/[0.08]",
    iconBtn: "bg-white/[0.04] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-colors",

    seg: "bg-white/[0.06] p-1",
    segOn: "bg-white/10 text-white shadow-sm",
    segOff: "text-slate-400 hover:text-slate-100",

    tile: "border border-white/[0.08] bg-white/[0.03] text-slate-100 hover:-translate-y-0.5 hover:border-sky-400/50 hover:bg-white/[0.06] transition-all duration-200",
    tileOff: "cursor-not-allowed border border-white/5 bg-transparent text-slate-600",
    tileIcon: "text-sky-400",
    tileIconOff: "text-slate-700",
    tileNote: "text-slate-500",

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
      subFaint: "text-slate-500",
      ringColor: "#38bdf8",
      ringTrack: "rgba(255,255,255,0.08)",
      checkIn: "bg-sky-400 text-slate-950 hover:bg-sky-300 disabled:bg-white/10 disabled:text-slate-500",
      checkOut: "border border-white/15 bg-white/5 text-white hover:bg-white/10 disabled:border-white/5 disabled:text-slate-600 disabled:hover:bg-white/5",
      skeleton: "bg-white/10 animate-pulse",
    },
  },
};