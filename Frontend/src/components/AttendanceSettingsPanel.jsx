import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Clock } from "lucide-react";
import { endpoints } from "../config/api";
import CardHeader from "./CardHeader";

const WEEKDAY_OPTIONS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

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

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

export default function AttendanceSettingsPanel() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch(endpoints.settings.attendance, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load settings");
      }
      setForm({
        ...emptyForm,
        ...data.data,
        weekly_off_days: data.data.weekly_off_days || [0, 6],
      });
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load attendance settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleOffDay = (day) => {
    setForm((prev) => {
      const set = new Set(prev.weekly_off_days || []);
      if (set.has(day)) set.delete(day);
      else set.add(day);
      return { ...prev, weekly_off_days: Array.from(set).sort() };
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.weekly_off_days?.length) {
      toast.error("Select at least one weekly off day");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(endpoints.settings.attendance, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          ...form,
          late_grace_minutes: Number(form.late_grace_minutes),
          expected_working_minutes: Number(form.expected_working_minutes),
          weekly_off_days: form.weekly_off_days,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save");
      }
      setForm({
        ...emptyForm,
        ...data.data,
        weekly_off_days: data.data.weekly_off_days || [],
      });
      toast.success("Attendance rules saved — live for new check-ins");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save attendance settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading attendance rules…
      </div>
    );
  }

  return (
    <div className="w-full">
      <form
        onSubmit={handleSave}
        className="ui-card space-y-6"
      >
        <CardHeader icon={Clock} title="Shift and timing" description="Used to mark present, late and half day" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block text-sm font-medium text-slate-700">
            Shift start
            <input
              type="time"
              required
              value={form.shift_start}
              onChange={(e) => updateField("shift_start", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Shift end
            <input
              type="time"
              required
              value={form.shift_end}
              onChange={(e) => updateField("shift_end", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Late grace (minutes)
            <input
              type="number"
              min={0}
              max={180}
              required
              value={form.late_grace_minutes}
              onChange={(e) => updateField("late_grace_minutes", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Full day (minutes)
            <input
              type="number"
              min={60}
              max={960}
              required
              value={form.expected_working_minutes}
              onChange={(e) =>
                updateField("expected_working_minutes", e.target.value)
              }
              className="ui-input"
            />
            <span className="text-xs text-slate-400">
              {(Number(form.expected_working_minutes) / 60).toFixed(1)} hours —
              overtime after this
            </span>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Half-day window start
            <input
              type="time"
              required
              value={form.half_day_start}
              onChange={(e) => updateField("half_day_start", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Half-day window end
            <input
              type="time"
              required
              value={form.half_day_end}
              onChange={(e) => updateField("half_day_end", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Day / early check-in allowed from
            <input
              type="time"
              required
              value={form.day_window_start}
              onChange={(e) => updateField("day_window_start", e.target.value)}
              className="ui-input"
            />
            <span className="text-xs text-slate-400">
              Times between half-day end and this are rejected (invalid gap)
            </span>
          </label>
        </div>

        <div>
          <p className="text-sm font-medium text-slate-700 mb-2">Weekly off days</p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAY_OPTIONS.map((day) => {
              const active = (form.weekly_off_days || []).includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleOffDay(day.value)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition ${
                    active
                      ? "bg-[#349dff] text-white border-[#349dff]"
                      : "bg-white text-slate-600 border-slate-200 hover:border-[#349dff]"
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="ui-card-footer">
          <button
            type="button"
            onClick={loadSettings}
            className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1"
          >
            <RefreshCw className="h-4 w-4" />
            Reload
          </button>
          <button
            type="submit"
            disabled={saving}
            className="ui-btn-primary"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Save rules"}
          </button>
        </div>
      </form>
    </div>
  );
}
