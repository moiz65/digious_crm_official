import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Plus, RefreshCw, Trash2, Calendar } from "lucide-react";
import { endpoints } from "../config/api";
import { useTheme, tokens } from "../utils/theme";

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const authHeaders = (json) => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  Authorization: `Bearer ${getToken()}`,
});

// Format "YYYY-MM-DD" in UTC so the day never shifts with the viewer's timezone
const formatDate = (value, options) => {
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
};

export default function HolidayCalendarSettingsPanel() {
  const { isDark } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;

  const [rows, setRows] = useState([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingDate, setDeletingDate] = useState(null);

  const loadCalendar = async () => {
    setLoading(true);
    try {
      const res = await fetch(endpoints.companyCalendar.base, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load holidays");
      }
      setRows(Array.isArray(data.data) ? data.data : []);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load holidays");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalendar();
  }, []);

  const years = useMemo(() => {
    const found = rows
      .map((row) => Number(String(row.date || "").slice(0, 4)))
      .filter((value) => Number.isInteger(value) && value > 0);
    return Array.from(
      new Set([year - 1, year, year + 1, new Date().getFullYear(), ...found]),
    ).sort((a, b) => b - a);
  }, [rows, year]);

  const holidays = rows
    .filter(
      (row) =>
        row.type === "holiday" && String(row.date || "").startsWith(`${year}-`),
    )
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  const handleAdd = async (event) => {
    event.preventDefault();
    if (!date || !title.trim()) {
      toast.error("Date and title are required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(endpoints.companyCalendar.byDate(date), {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify({ title: title.trim(), type: "holiday" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save holiday");
      }
      setRows((prev) => [
        ...prev.filter((row) => row.date !== data.data.date),
        data.data,
      ]);
      setYear(Number(date.slice(0, 4)));
      setDate("");
      setTitle("");
      toast.success("Holiday saved");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save holiday");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (holiday) => {
    if (!window.confirm(`Remove ${holiday.name} (${holiday.date})?`)) return;
    setDeletingDate(holiday.date);
    try {
      const res = await fetch(endpoints.companyCalendar.byDate(holiday.date), {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to remove holiday");
      }
      setRows((prev) => prev.filter((row) => row.date !== holiday.date));
      toast.success("Holiday removed");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to remove holiday");
    } finally {
      setDeletingDate(null);
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center rounded-2xl p-16 ${t.card} ${t.muted}`}>
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
        Loading holidays…
      </div>
    );
  }

  const busy = saving || deletingDate !== null;

  const inputClass = `mt-1.5 h-11 w-full min-w-0 rounded-xl border px-3.5 text-sm outline-none transition focus:ring-2 disabled:opacity-60 ${
    isDark
      ? "border-white/10 bg-white/[0.04] text-slate-100 focus:border-sky-400 focus:ring-sky-400/20"
      : "border-[#D6E3F1] bg-white text-[#10243C] focus:border-[#349DFF] focus:ring-[#349DFF]/20"
  }`;

  return (
    <div className="w-full space-y-5">
      {/* Header banner */}
      <div className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 ${t.hero.wrap}`}>
        <div className={`pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full ${t.hero.glowA}`} />
        <div className={`pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full ${t.hero.glowB}`} />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${t.hero.pill}`}>
              <Calendar className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold !text-white">Holiday calendar</h2>
              <p className={`text-sm ${t.hero.sub}`}>Paid holidays for everyone</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadCalendar}
            disabled={busy}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-white/20 disabled:opacity-60 ${t.hero.pill}`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload
          </button>
        </div>
      </div>

      <section className={`space-y-5 rounded-2xl p-5 sm:p-6 ${t.card}`}>
        {/* Add row */}
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 sm:grid-cols-[13rem_minmax(0,1fr)_auto] sm:items-end"
        >
          <label className={`block text-sm font-medium ${t.text}`}>
            Date
            <input
              type="date"
              required
              value={date}
              disabled={saving}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className={`block text-sm font-medium ${t.text}`}>
            Title
            <input
              type="text"
              required
              maxLength={150}
              value={title}
              disabled={saving}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold disabled:opacity-60 ${t.endBtn}`}
          >
            <Plus className="h-4 w-4" />
            {saving ? "Saving…" : "Add holiday"}
          </button>
        </form>

        {/* Year filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={`text-sm ${t.muted}`}>
            {holidays.length} {holidays.length === 1 ? "holiday" : "holidays"} in {year}
          </p>
          <label className={`flex items-center gap-2 text-sm font-medium ${t.text}`}>
            Year
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className={`rounded-xl border px-3 py-1.5 text-sm outline-none focus:ring-2 ${
                isDark
                  ? "border-white/10 bg-[#11151D] text-slate-100 focus:ring-sky-400/20"
                  : "border-[#D6E3F1] bg-white text-[#10243C] focus:ring-[#349DFF]/20"
              }`}
            >
              {years.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* List */}
        {holidays.length === 0 ? (
          <div className={`rounded-xl py-10 text-center text-sm ${t.track} ${t.muted}`}>
            No holidays in {year}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {holidays.map((holiday) => (
              <li key={holiday.date} className={`flex items-center gap-3 rounded-xl p-3 ${t.card}`}>
                <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${t.track}`}>
                  <span className={`text-base font-bold leading-none tabular-nums ${t.tones.blue}`}>
                    {formatDate(holiday.date, { day: "numeric" })}
                  </span>
                  <span className={`mt-0.5 text-xs ${t.muted}`}>
                    {formatDate(holiday.date, { month: "short" })}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`break-words text-sm font-semibold ${t.text}`}>{holiday.name}</p>
                  <p className={`text-xs ${t.faint}`}>
                    {formatDate(holiday.date, { weekday: "long" })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(holiday)}
                  disabled={busy}
                  className={`shrink-0 rounded-lg p-2 disabled:opacity-50 ${t.iconBtn}`}
                  title="Remove"
                  aria-label={`Remove ${holiday.name}`}
                >
                  {deletingDate === holiday.date ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className={`h-4 w-4 ${t.tones.rose}`} />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}