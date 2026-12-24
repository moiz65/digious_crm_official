import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Palmtree } from "lucide-react";
import { endpoints } from "../config/api";
import CardHeader from "./CardHeader";

const emptyPolicy = {
  casual_total: 8,
  sick_total: 8,
  annual_total: 12,
};

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const authHeaders = (json) => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  Authorization: `Bearer ${getToken()}`,
});

export default function LeavePolicySettingsPanel() {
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
      <div className="flex items-center justify-center p-16 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading leave policy…
      </div>
    );
  }

  return (
    <div className="w-full space-y-8">
      <form
        onSubmit={savePolicy}
        className="ui-card space-y-6"
      >
        <CardHeader icon={Palmtree} title="Default totals" description="Days per year given to a new employee" />
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            ["casual_total", "Casual"],
            ["sick_total", "Sick"],
            ["annual_total", "Annual"],
          ].map(([key, label]) => (
            <label key={key} className="block text-sm font-medium text-slate-700">
              {label}
              <input
                type="number"
                required
                min={0}
                max={365}
                value={policy[key]}
                onChange={(e) => updatePolicy(key, e.target.value)}
                className="ui-input"
              />
            </label>
          ))}
        </div>
        <div className="ui-card-footer">
          <button
            type="button"
            onClick={loadAll}
            className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1"
          >
            <RefreshCw className="h-4 w-4" />
            Reload
          </button>
          <button
            type="submit"
            disabled={savingPolicy}
            className="ui-btn-primary"
          >
            <Save className="h-4 w-4" />
            {savingPolicy ? "Saving…" : "Save defaults"}
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6">
          <div className="ui-card-header !mt-0 !mb-0">
            <div>
              <h2 className="text-base font-bold text-slate-900">Employee allotments</h2>
              <p className="text-xs text-slate-500">Totals cannot be lower than days already used.</p>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left font-medium px-4 py-3">Employee</th>
                <th className="text-left font-medium px-4 py-3">Casual</th>
                <th className="text-left font-medium px-4 py-3">Sick</th>
                <th className="text-left font-medium px-4 py-3">Annual</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No leave records yet
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.employee_id} className="border-t border-slate-100 hover:bg-blue-50/40">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{row.name || "—"}</div>
                      <div className="text-xs text-slate-400">
                        {row.employee_code || row.email || `#${row.employee_id}`}
                      </div>
                    </td>
                    {[
                      ["casual_leaves_total", "casual_leaves_used"],
                      ["sick_leaves_total", "sick_leaves_used"],
                      ["annual_leaves_total", "annual_leaves_used"],
                    ].map(([totalKey, usedKey]) => (
                      <td key={totalKey} className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          max={365}
                          value={row[totalKey] ?? 0}
                          onChange={(e) =>
                            updateRow(row.employee_id, totalKey, e.target.value)
                          }
                          className="w-20 rounded-lg border border-slate-200 px-2 py-1"
                        />
                        <div className="text-xs text-slate-400 mt-1">
                          used {row[usedKey] ?? 0}
                        </div>
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => saveRow(row)}
                        disabled={savingId === row.employee_id}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#349dff] text-white text-xs font-semibold hover:bg-[#1e87e6] disabled:opacity-60"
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
