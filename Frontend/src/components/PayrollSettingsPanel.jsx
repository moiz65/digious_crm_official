import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Wallet } from "lucide-react";
import { endpoints } from "../config/api";
import CardHeader from "./CardHeader";

const emptyForm = {
  salary_days_divisor: 30,
  lates_per_deduction_day: 3,
  half_days_per_absent: 2,
  issue_day_of_month: 5,
  default_fx_rate: 280,
};

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

export default function PayrollSettingsPanel() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch(endpoints.settings.payroll, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load payroll settings");
      }
      setForm({ ...emptyForm, ...data.data });
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load payroll settings");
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

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(endpoints.settings.payroll, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          salary_days_divisor: Number(form.salary_days_divisor),
          lates_per_deduction_day: Number(form.lates_per_deduction_day),
          half_days_per_absent: Number(form.half_days_per_absent),
          issue_day_of_month: Number(form.issue_day_of_month),
          default_fx_rate: Number(form.default_fx_rate),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save payroll settings");
      }
      setForm({ ...emptyForm, ...data.data });
      toast.success("Payroll rules saved");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save payroll settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading payroll rules…
      </div>
    );
  }

  const fields = [
    ["salary_days_divisor", "Salary days divisor", "1–31. Daily rate = salary / this"],
    ["lates_per_deduction_day", "Lates per deduction day", "How many lates equal one deducted day"],
    ["half_days_per_absent", "Half days per absent", "How many half days equal one absent"],
    ["issue_day_of_month", "Issue day of month", "1–28"],
    ["default_fx_rate", "Default FX rate", "Used when a salary currency needs conversion"],
  ];

  return (
    <div className="w-full">
      <form
        onSubmit={handleSave}
        className="ui-card space-y-6"
      >
        <CardHeader icon={Wallet} title="Salary calculation" description="Applied the next time payroll is generated" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {fields.map(([key, label, hint]) => (
            <label key={key} className="block text-sm font-medium text-slate-700">
              {label}
              <input
                type="number"
                required
                min={key === "default_fx_rate" ? "0.01" : 1}
                max={
                  key === "default_fx_rate"
                    ? 1000000
                    : key === "issue_day_of_month"
                      ? 28
                      : 31
                }
                step={key === "default_fx_rate" ? "0.01" : "1"}
                value={form[key]}
                onChange={(e) => updateField(key, e.target.value)}
                className="ui-input"
              />
              <span className="text-xs text-slate-400">{hint}</span>
            </label>
          ))}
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
            {saving ? "Saving…" : "Save payroll"}
          </button>
        </div>
      </form>
    </div>
  );
}
