import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Wallet, Calculator, CalendarClock, ListChecks } from "lucide-react";
import { endpoints } from "../config/api";
import { useTheme, tokens } from "../utils/theme";

const emptyForm = {
  salary_days_divisor: 30,
  lates_per_deduction_day: 3,
  half_days_per_absent: 2,
  issue_day_of_month: 5,
  default_fx_rate: 280,
};

const deductionFields = [
  { key: "salary_days_divisor", label: "Salary days divisor", hint: "1–31. Daily rate = salary / this", min: 1, max: 31, step: "1" },
  { key: "lates_per_deduction_day", label: "Lates per deduction day", hint: "How many lates equal one deducted day", min: 1, max: 31, step: "1" },
  { key: "half_days_per_absent", label: "Half days per absent", hint: "How many half days equal one absent", min: 1, max: 31, step: "1" },
];

const issueFields = [
  { key: "issue_day_of_month", label: "Issue day of month", hint: "1–28", min: 1, max: 28, step: "1" },
  { key: "default_fx_rate", label: "Default FX rate", hint: "Used when a salary currency needs conversion", min: "0.01", max: 1000000, step: "0.01" },
];

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

function SectionTitle({ t, icon: Icon, title, description }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.track}`}>
        <Icon className={`h-4 w-4 ${t.tileIcon}`} />
      </span>
      <div>
        <h3 className={`text-sm ${t.title}`}>{title}</h3>
        <p className={`text-xs ${t.faint}`}>{description}</p>
      </div>
    </div>
  );
}

export default function PayrollSettingsPanel() {
  const { isDark } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;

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
      <div className={`flex items-center justify-center rounded-2xl p-16 ${t.card} ${t.muted}`}>
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
        Loading payroll rules…
      </div>
    );
  }

  const inputClass = `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm tabular-nums outline-none transition focus:ring-2 disabled:opacity-60 ${
    isDark
      ? "border-white/10 bg-white/[0.04] text-slate-100 focus:border-sky-400 focus:ring-sky-400/20"
      : "border-[#D6E3F1] bg-white text-[#10243C] focus:border-[#349DFF] focus:ring-[#349DFF]/20"
  }`;

  const renderField = ({ key, label, hint, ...limits }) => (
    <label key={key} className={`block text-sm font-medium ${t.text}`}>
      {label}
      <input
        type="number"
        required
        {...limits}
        value={form[key]}
        onChange={(e) => updateField(key, e.target.value)}
        className={inputClass}
      />
      <span className={`mt-1 block text-xs font-normal ${t.faint}`}>{hint}</span>
    </label>
  );

  const show = (value) => (value === "" ? "—" : value);
  const summary = [
    ["Daily rate", `Salary ÷ ${show(form.salary_days_divisor)}`],
    ["1 deducted day", `Lates: ${show(form.lates_per_deduction_day)}`],
    ["1 absent", `Half days: ${show(form.half_days_per_absent)}`],
    ["Issue day", `Day ${show(form.issue_day_of_month)} of the month`],
    ["Default FX rate", show(form.default_fx_rate)],
  ];

  return (
    <div className="w-full space-y-5">
      {/* Header banner */}
      <div className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 ${t.hero.wrap}`}>
        <div className={`pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full ${t.hero.glowA}`} />
        <div className={`pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full ${t.hero.glowB}`} />
        <div className="relative flex items-center gap-4">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${t.hero.pill}`}>
            <Wallet className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-lg font-semibold !text-white">Salary calculation</h2>
            <p className={`text-sm ${t.hero.sub}`}>Applied the next time payroll is generated</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        {/* Settings form */}
        <form onSubmit={handleSave} className={`rounded-2xl p-5 sm:p-6 lg:col-span-2 ${t.card}`}>
          <fieldset disabled={saving} className="space-y-6">
            <div className="space-y-4">
              <SectionTitle t={t} icon={Calculator} title="Deductions" description="How attendance affects pay" />
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                {deductionFields.map(renderField)}
              </div>
            </div>

            <div className="space-y-4">
              <SectionTitle t={t} icon={CalendarClock} title="Issue and currency" description="When salaries go out and how they convert" />
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                {issueFields.map(renderField)}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={loadSettings}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60 ${t.iconBtn}`}
              >
                <RefreshCw className="h-4 w-4" />
                Reload
              </button>
              <button
                type="submit"
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60 ${t.endBtn}`}
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving…" : "Save payroll"}
              </button>
            </div>
          </fieldset>
        </form>

        {/* Live summary */}
        <aside className={`space-y-4 rounded-2xl p-5 sm:p-6 ${t.card}`}>
          <SectionTitle t={t} icon={ListChecks} title="Rules at a glance" description="Reflects the form, including unsaved edits" />
          <dl className="space-y-3 text-sm">
            {summary.map(([label, value]) => (
              <div key={label} className={`flex justify-between gap-3 rounded-xl px-3.5 py-2.5 ${t.track}`}>
                <dt className={t.muted}>{label}</dt>
                <dd className={`text-right font-semibold tabular-nums ${t.text}`}>{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </div>
  );
}