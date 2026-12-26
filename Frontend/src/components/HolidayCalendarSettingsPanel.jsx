import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Trash2, Calendar } from "lucide-react";
import { endpoints } from "../config/api";
import CardHeader from "./CardHeader";

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const authHeaders = (json) => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  Authorization: `Bearer ${getToken()}`,
});

export default function HolidayCalendarSettingsPanel() {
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
      .filter((value) => Number.isInteger(value));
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
      <div className="flex items-center justify-center p-16 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading holidays…
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={loadCalendar}
          className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1"
        >
          <RefreshCw className="h-4 w-4" />
          Reload
        </button>
      </div>

      <form
        onSubmit={handleAdd}
        className="ui-card"
      >
        <CardHeader icon={Calendar} title="Add a holiday" description="Marked as a paid holiday for everyone" />
        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr_auto] gap-3 sm:items-end">
        <label className="block text-sm font-medium text-slate-700">
          Date
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="ui-input"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Title
          <input
            type="text"
            required
            maxLength={150}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="ui-input"
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="ui-btn-primary"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Add holiday"}
        </button>
        </div>
      </form>

      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-slate-700">Year</label>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
        >
          {years.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm divide-y divide-slate-100">
        {holidays.length === 0 ? (
          <div className="px-4 py-8 text-center text-slate-400">
            No holidays in {year}
          </div>
        ) : (
          holidays.map((holiday) => (
            <div
              key={holiday.date}
              className="flex items-center justify-between px-5 py-3 hover:bg-blue-50/50"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">{holiday.name}</p>
                <p className="text-xs text-slate-400">{holiday.date}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(holiday)}
                disabled={deletingDate === holiday.date}
                className="text-slate-400 hover:text-red-600 disabled:opacity-50"
                title="Remove"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
