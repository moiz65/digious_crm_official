import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, RotateCcw, Palmtree, CalendarDays, Users } from "lucide-react";
import { endpoints } from "../config/api";
import { useTheme, tokens } from "../utils/theme";
import { confirmDialog } from "../utils/confirm";

const emptyPolicy = {
  casual_total: 8,
  sick_total: 8,
  annual_total: 12,
};

const policyFields = [
  ["casual_total", "Casual"],
  ["sick_total", "Sick"],
  ["annual_total", "Annual"],
];

const leaveColumns = [
  ["Casual", "casual_leaves_total", "casual_leaves_used"],
  ["Sick", "sick_leaves_total", "sick_leaves_used"],
  ["Annual", "annual_leaves_total", "annual_leaves_used"],
];

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const authHeaders = (json) => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  Authorization: `Bearer ${getToken()}`,
});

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

export default function LeavePolicySettingsPanel() {
  const { isDark } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;

  const [policy, setPolicy] = useState(emptyPolicy);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [savingId, setSavingId] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [policyRes, allotmentRes] = await Promise.all([
        fetch(endpoints.settings.leavePolicy, { headers: authHeaders() }),
        fetch(endpoints.settings.leaveAllotments, { headers: authHeaders() }),
      ]);
      const policyData = await policyRes.json();
      const allotmentData = await allotmentRes.json();
      if (!policyRes.ok || !policyData.success) {
        throw new Error(policyData.message || "Failed to load leave policy");
      }
      if (!allotmentRes.ok || !allotmentData.success) {
        throw new Error(allotmentData.message || "Failed to load allotments");
      }
      setPolicy({ ...emptyPolicy, ...policyData.data });
      setRows(Array.isArray(allotmentData.data) ? allotmentData.data : []);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load leave settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // No row means everyone.
  const resetUsed = async (row) => {
    const who = row ? row.name || "this employee" : "ALL employees";
    const ok = await confirmDialog(
      `Set used leave back to 0 for ${who}? Totals and past applications stay as they are.`,
      { title: "Reset used leave", confirmText: "Reset" },
    );
    if (!ok) return;
    setSavingId(row ? row.employee_id : "all");
    try {
      const res = await fetch(endpoints.leaves.resetYear, {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify(row ? { employeeId: row.employee_id } : { all: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to reset used leave");
      }
      // Only the counters change here, so unsaved totals in the inputs stay.
      setRows((prev) =>
        prev.map((item) =>
          !row || item.employee_id === row.employee_id
            ? { ...item, casual_leaves_used: 0, sick_leaves_used: 0, annual_leaves_used: 0 }
            : item,
        ),
      );
      toast.success(`Used leave reset for ${who}`);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to reset used leave");
    } finally {
      setSavingId(null);
    }
  };

  const updatePolicy = (key, value) => {
    setPolicy((prev) => ({ ...prev, [key]: value }));
  };

  const updateRow = (employeeId, key, value) => {
    setRows((prev) =>
      prev.map((row) =>
        row.employee_id === employeeId ? { ...row, [key]: value } : row,
      ),
    );
  };

  const savePolicy = async (event) => {
    event.preventDefault();
    setSavingPolicy(true);
    try {
      const res = await fetch(endpoints.settings.leavePolicy, {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify({
          casual_total: Number(policy.casual_total),
          sick_total: Number(policy.sick_total),
          annual_total: Number(policy.annual_total),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save leave policy");
      }
      setPolicy({ ...emptyPolicy, ...data.data });
      toast.success("Default leave totals saved");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save leave policy");
    } finally {
      setSavingPolicy(false);
    }
  };

  const saveRow = async (row) => {
    setSavingId(row.employee_id);
    try {
      const res = await fetch(
        endpoints.settings.leaveAllotmentById(row.employee_id),
        {
          method: "PUT",
          headers: authHeaders(true),
          body: JSON.stringify({
            casual_total: Number(row.casual_leaves_total),
            sick_total: Number(row.sick_leaves_total),
            annual_total: Number(row.annual_leaves_total),
          }),
        },
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save allotment");
      }
      if (data.data) {
        setRows((prev) =>
          prev.map((item) =>
            item.employee_id === row.employee_id ? data.data : item,
          ),
        );
      }
      toast.success(`Leave totals saved for ${row.name || "employee"}`);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save allotment");
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center rounded-2xl p-16 ${t.card} ${t.muted}`}>
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
        Loading leave policy…
      </div>
    );
  }

  const inputClass = `rounded-xl border text-sm tabular-nums outline-none transition focus:ring-2 disabled:opacity-60 ${
    isDark
      ? "border-white/10 bg-white/[0.04] text-slate-100 focus:border-sky-400 focus:ring-sky-400/20"
      : "border-[#D6E3F1] bg-white text-[#10243C] focus:border-[#349DFF] focus:ring-[#349DFF]/20"
  }`;
  const divider = isDark ? "border-white/[0.08]" : "border-[#DCE7F3]";

  return (
    <div className="w-full space-y-5">
      {/* Header banner */}
      <div className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 ${t.hero.wrap}`}>
        <div className={`pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full ${t.hero.glowA}`} />
        <div className={`pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full ${t.hero.glowB}`} />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${t.hero.pill}`}>
              <Palmtree className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold !text-white">Leave policy</h2>
              <p className={`text-sm ${t.hero.sub}`}>Set default totals and adjust each employee</p>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums ${t.hero.pill}`}>
            {rows.length} {rows.length === 1 ? "employee" : "employees"}
          </span>
        </div>
      </div>

      {/* Default totals */}
      <form onSubmit={savePolicy} className={`space-y-5 rounded-2xl p-5 sm:p-6 ${t.card}`}>
        <SectionTitle t={t} icon={CalendarDays} title="Default totals" description="Days per year given to a new employee" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {policyFields.map(([key, label]) => (
            <label key={key} className={`block text-sm font-medium ${t.text}`}>
              {label}
              <input
                type="number"
                required
                min={0}
                max={365}
                value={policy[key]}
                disabled={savingPolicy}
                onChange={(e) => updatePolicy(key, e.target.value)}
                className={`mt-1.5 w-full px-3.5 py-2.5 ${inputClass}`}
              />
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={loadAll}
            disabled={savingPolicy || savingId !== null}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60 ${t.iconBtn}`}
          >
            <RefreshCw className="h-4 w-4" />
            Reload
          </button>
          <button
            type="submit"
            disabled={savingPolicy}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60 ${t.endBtn}`}
          >
            <Save className="h-4 w-4" />
            {savingPolicy ? "Saving…" : "Save defaults"}
          </button>
        </div>
      </form>

      {/* Employee allotments */}
      <div className={`overflow-hidden rounded-2xl ${t.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-6">
          <SectionTitle t={t} icon={Users} title="Employee Allotments" description="Used leave restarts at 0 every new year. Totals cannot be lower than days already used" />
          <button
            type="button"
            onClick={() => resetUsed()}
            disabled={savingId !== null || rows.length === 0}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60 ${t.iconBtn}`}
          >
            <RotateCcw className="h-4 w-4" />
            Reset all used
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className={`${t.track} ${t.muted}`}>
              <tr>
                <th className="px-5 py-3 text-left font-semibold sm:px-6">Employee</th>
                {leaveColumns.map(([label]) => (
                  <th key={label} className="px-4 py-3 text-left font-semibold">{label}</th>
                ))}
                <th className="px-5 py-3 sm:px-6">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className={`px-4 py-10 text-center ${t.faint}`}>
                    No leave records yet
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.employee_id}
                    className={`border-t ${divider} ${isDark ? "hover:bg-white/[0.03]" : "hover:bg-[#F7FBFF]"}`}
                  >
                    <td className="px-5 py-3 sm:px-6">
                      <div className={`font-semibold ${t.text}`}>{row.name || "—"}</div>
                      <div className={`text-xs ${t.faint}`}>
                        {row.employee_code || row.email || `#${row.employee_id}`}
                      </div>
                    </td>
                    {leaveColumns.map(([label, totalKey, usedKey]) => (
                      <td key={totalKey} className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          max={365}
                          aria-label={`${label} total for ${row.name || "employee"}`}
                          value={row[totalKey] ?? 0}
                          disabled={savingId === row.employee_id}
                          onChange={(e) => updateRow(row.employee_id, totalKey, e.target.value)}
                          className={`w-20 px-2.5 py-1.5 ${inputClass}`}
                        />
                        <div className={`mt-1 text-xs tabular-nums ${t.faint}`}>
                          used {row[usedKey] ?? 0}
                        </div>
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-5 py-3 text-right sm:px-6">
                      <button
                        type="button"
                        onClick={() => resetUsed(row)}
                        disabled={savingId !== null}
                        aria-label={`Reset used leave for ${row.name || "employee"}`}
                        className={`mr-2 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60 ${t.iconBtn}`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset used
                      </button>
                      <button
                        type="button"
                        onClick={() => saveRow(row)}
                        disabled={savingId !== null}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60 ${t.endBtn}`}
                      >
                        <Save className="h-3.5 w-3.5" />
                        {savingId === row.employee_id ? "Saving…" : "Save"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}