import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Clock } from "lucide-react";
import { endpoints } from "../config/api";
import { tokens, useTheme } from "../utils/theme";

const WEEKDAY_OPTIONS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

// Form controls have no token in theme.js, so they are built from its palette.
const INPUT_STYLES = {
  light:
    "border-[#D6E3F1] bg-white text-[#10243C] placeholder:text-[#5D718A] focus:border-[#1670C9] focus:ring-[#1670C9]/20",
  dark:
    "border-white/10 bg-white/[0.04] text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-sky-400/20",
};

const emptyForm = {
  shift_start: "21:00",
  shift_end: "06:00",
  late_grace_minutes: 15,
  half_day_start: "00:00",
  half_day_end: "06:00",
  day_window_start: "09:00",
  expected_working_minutes: 540,
  weekly_off_days: [0, 6],
};

const TIME_KEYS = [
  "shift_start",
  "shift_end",
  "half_day_start",
  "half_day_end",
  "day_window_start",
];

const normalizeDays = (days) =>
  [...new Set(days.map(Number))].sort((a, b) => a - b);

// Uses ?? and not ||, so a saved value of 0 (no late grace) is kept.
const toForm = (data) => {
  const next = {};
  Object.keys(emptyForm).forEach((key) => {
    next[key] = data?.[key] ?? emptyForm[key];
  });
  // Time inputs use HH:MM; the database may return HH:MM:SS.
  TIME_KEYS.forEach((key) => {
    next[key] = String(next[key]).slice(0, 5);
  });
  next.weekly_off_days = normalizeDays(next.weekly_off_days);
  return next;
};

const toMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const formatDuration = (total) => {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
};

const validate = (form) => {
  if (form.shift_start === form.shift_end) {
    return "Shift start and end cannot be the same time";
  }
  if (form.half_day_start === form.half_day_end) {
    return "Half-day window start and end cannot be the same time";
  }
  if (!form.weekly_off_days.length) return "Select at least one weekly off day";
  if (form.weekly_off_days.length === WEEKDAY_OPTIONS.length) {
    return "Leave at least one working day";
  }
  return null;
};

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

// Gives a readable error when the server answers with HTML (502, proxy page, etc.).
const request = async (options, fallbackMessage) => {
  const res = await fetch(endpoints.settings.attendance, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${getToken()}` },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    throw new Error(body?.message || `${fallbackMessage} (HTTP ${res.status})`);
  }
  return body.data;
};

function Field({ label, hint, id, className = "", as = "input", children, ...props }) {
  const { theme } = useTheme();
  const t = tokens[theme];
  const Control = as;
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className={`mb-1.5 block text-sm font-medium ${t.text}`}>
        {label}
      </label>
      <Control
        id={id}
        name={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`block min-h-11 w-full min-w-0 rounded-xl border px-3 py-2 text-base outline-none transition-colors focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${INPUT_STYLES[theme]}`}
        {...props}
      >
        {children}
      </Control>
      {hint && (
        <p id={`${id}-hint`} className={`mt-1.5 text-xs ${t.faint}`}>
          {hint}
        </p>
      )}
    </div>
  );
}

function Section({ title, children, className = "" }) {
  const { theme } = useTheme();
  const t = tokens[theme];
  return (
    <section className={`min-w-0 rounded-2xl p-4 sm:p-5 ${t.card} ${className}`}>
      <h3 className={`mb-4 text-sm ${t.title}`}>{title}</h3>
      {children}
    </section>
  );
}

export default function AttendanceSettingsPanel() {
  const { theme } = useTheme();
  const t = tokens[theme];
  const [form, setForm] = useState(emptyForm);
  const [saved, setSaved] = useState(null); // null until the first successful load
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isDirty =
    saved !== null &&
    Object.keys(emptyForm).some((key) => String(form[key]) !== String(saved[key]));

  const loadSettings = useCallback(async (signal) => {
    setLoading(true);
    try {
      const next = toForm(await request({ signal }, "Failed to load attendance settings"));
      setForm(next);
      setSaved(next);
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error(error);
      toast.error(error.message || "Failed to load attendance settings");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadSettings(controller.signal);
    return () => controller.abort();
  }, [loadSettings]);

  // Warn before closing or refreshing the tab with unsaved changes.
  useEffect(() => {
    if (!isDirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const bind = (key) => ({
    id: key,
    value: form[key],
    required: true,
    onChange: (event) => {
      const { value } = event.target;
      setForm((prev) => ({ ...prev, [key]: value }));
    },
  });

  const toggleOffDay = (day) => {
    setForm((prev) => ({
      ...prev,
      weekly_off_days: prev.weekly_off_days.includes(day)
        ? prev.weekly_off_days.filter((value) => value !== day)
        : normalizeDays([...prev.weekly_off_days, day]),
    }));
  };

  const handleReload = () => {
    if (isDirty && !window.confirm("Discard your unsaved changes?")) return;
    loadSettings();
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const problem = validate(form);
    if (problem) {
      toast.error(problem);
      return;
    }
    const payload = {
      ...form,
      late_grace_minutes: Number(form.late_grace_minutes),
      expected_working_minutes: Number(form.expected_working_minutes),
    };
    setSaving(true);
    try {
      const data = await request(
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        "Failed to save attendance settings"
      );
      // If the API returns no body data, keep what was sent.
      const next = toForm(data || payload);
      setForm(next);
      setSaved(next);
      toast.success("Attendance rules saved — live for new check-ins");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save attendance settings");
    } finally {
      setSaving(false);
    }
  };

  if (saved === null) {
    return (
      <div
        role="status"
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center sm:p-16 ${t.card} ${t.muted}`}
      >
        {loading ? (
          <>
            <RefreshCw className="h-5 w-5 animate-spin" />
            Loading attendance rules…
          </>
        ) : (
          <>
            <p>Attendance rules could not be loaded.</p>
            <button type="button" className={`min-h-11 rounded-xl px-5 text-sm font-semibold ${t.endBtn}`} onClick={() => loadSettings()}>
              Try again
            </button>
          </>
        )}
      </div>
    );
  }

  const busy = loading || saving;

  return (
    <div className="w-full min-w-0">
      <form onSubmit={handleSave} className="space-y-4" aria-busy={busy}>
        <header className={`flex items-center gap-3 rounded-2xl p-4 sm:p-5 ${t.card}`}>
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${t.track}`}>
            <Clock className={`h-5 w-5 ${t.tileIcon}`} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className={`text-lg ${t.title}`}>Shift and timing</h2>
            <p className={`text-sm ${t.muted}`}>Used to mark present, late and half day</p>
          </div>
        </header>

        <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
          <Section title="Shift">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Shift start" type="time" {...bind("shift_start")} />
              <Field
                label="Shift end"
                type="time"
                hint={
                  form.shift_start && form.shift_end
                    ? `Shift length: ${formatDuration((toMinutes(form.shift_end) - toMinutes(form.shift_start) + 1440) % 1440)}`
                    : undefined
                }
                {...bind("shift_end")}
              />
              <Field label="Late grace (minutes)" type="number" inputMode="numeric" min={0} max={180} {...bind("late_grace_minutes")} />
              <Field
                label="Full day (minutes)"
                type="number"
                inputMode="numeric"
                min={60}
                max={960}
                hint={`${formatDuration(Number(form.expected_working_minutes) || 0)}, overtime after this`}
                {...bind("expected_working_minutes")}
              />
            </div>
          </Section>

          <Section title="Check-in windows">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Half-day window start" type="time" {...bind("half_day_start")} />
              <Field label="Half-day window end" type="time" {...bind("half_day_end")} />
              <Field
                label="Day / early check-in allowed from"
                type="time"
                className="sm:col-span-2"
                hint="Times between half-day end and this are rejected (invalid gap)"
                {...bind("day_window_start")}
              />
            </div>
          </Section>

          <Section title="Weekly off days" className="xl:col-span-2">
            <div role="group" aria-label="Weekly off days" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {WEEKDAY_OPTIONS.map((day) => {
                const active = form.weekly_off_days.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleOffDay(day.value)}
                    className={`min-h-11 rounded-xl px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60 ${
                      active ? `border border-transparent ${t.endBtn}` : t.iconBtn
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </Section>
        </fieldset>

        <div className={`flex flex-col-reverse gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${t.card}`}>
          <button
            type="button"
            onClick={handleReload}
            disabled={busy}
            className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${t.iconBtn}`}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Reload
          </button>
          <button
            type="submit"
            disabled={busy}
            className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${t.endBtn}`}
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Save rules"}
          </button>
        </div>
      </form>
    </div>
  );
}