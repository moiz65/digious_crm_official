import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Save, Trash2, RefreshCw } from "lucide-react";
import { endpoints } from "../config/api";

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const emptyForm = {
  rule_name: "",
  break_type: "",
  break_duration_minutes: 10,
  description: "",
  priority: 2,
};

export default function BreakRulesPanel() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const loadRules = async () => {
    setLoading(true);
    try {
      const res = await fetch(endpoints.rules.base, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load rules");
      }
      const breaks = (data.data || []).filter(
        (rule) => rule.rule_type === "BREAK_TIME",
      );
      setRules(breaks);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load break rules");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRules();
  }, []);

  const updateLocal = (id, field, value) => {
    setRules((prev) =>
      prev.map((rule) =>
        rule.id === id ? { ...rule, [field]: value } : rule,
      ),
    );
  };

  const handleSaveRow = async (rule) => {
    setSavingId(rule.id);
    try {
      const res = await fetch(endpoints.rules.byId(rule.id), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          rule_name: rule.rule_name,
          break_type: rule.break_type,
          break_duration_minutes: Number(rule.break_duration_minutes),
          description: rule.description,
          priority: Number(rule.priority) || 0,
          is_active: rule.is_active ? 1 : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save");
      }
      toast.success(`Saved ${rule.break_type || rule.rule_name}`);
      await loadRules();
    } catch (error) {
      toast.error(error.message || "Save failed");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (rule) => {
    if (!window.confirm(`Delete break rule “${rule.rule_name}”?`)) return;
    try {
      const res = await fetch(endpoints.rules.byId(rule.id), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to delete");
      }
      toast.success("Break rule deleted");
      await loadRules();
    } catch (error) {
      toast.error(error.message || "Delete failed");
    }
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    if (!form.rule_name.trim() || !form.break_type.trim()) {
      toast.error("Name and break type are required");
      return;
    }
    try {
      const res = await fetch(endpoints.rules.base, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          rule_name: form.rule_name.trim(),
          rule_type: "BREAK_TIME",
          break_type: form.break_type.trim(),
          break_duration_minutes: Number(form.break_duration_minutes) || 10,
          description: form.description || null,
          priority: Number(form.priority) || 2,
          is_active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to add");
      }
      toast.success("Break rule added");
      setForm(emptyForm);
      setShowAdd(false);
      await loadRules();
    } catch (error) {
      toast.error(error.message || "Add failed");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading break rules…
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadRules}
            className="ui-btn-secondary"
          >
            Reload
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="ui-btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add break
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="ui-card grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <label className="text-sm font-medium text-slate-700">
            Rule name
            <input
              className="ui-input"
              value={form.rule_name}
              onChange={(e) =>
                setForm((p) => ({ ...p, rule_name: e.target.value }))
              }
              placeholder="Tea Break"
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Break type (employee label)
            <input
              className="ui-input"
              value={form.break_type}
              onChange={(e) =>
                setForm((p) => ({ ...p, break_type: e.target.value }))
              }
              placeholder="Tea"
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Allowed minutes
            <input
              type="number"
              min={1}
              max={240}
              className="ui-input"
              value={form.break_duration_minutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  break_duration_minutes: e.target.value,
                }))
              }
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            Description
            <input
              className="ui-input"
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
            />
          </label>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="ui-btn-primary"
            >
              <Save className="h-4 w-4" />
              Create
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gradient-to-r from-blue-50 to-slate-50 text-slate-600 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Allowed (min)</th>
              <th className="px-4 py-3 font-medium w-36">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id} className="border-t border-slate-100 hover:bg-blue-50/40">
                <td className="px-4 py-3">
                  <input
                    className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
                    value={rule.rule_name || ""}
                    onChange={(e) =>
                      updateLocal(rule.id, "rule_name", e.target.value)
                    }
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    className="w-full rounded-lg border border-slate-200 px-2 py-1.5"
                    value={rule.break_type || ""}
                    onChange={(e) =>
                      updateLocal(rule.id, "break_type", e.target.value)
                    }
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min={1}
                    max={240}
                    className="w-24 rounded-lg border border-slate-200 px-2 py-1.5"
                    value={rule.break_duration_minutes ?? ""}
                    onChange={(e) =>
                      updateLocal(
                        rule.id,
                        "break_duration_minutes",
                        e.target.value,
                      )
                    }
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={savingId === rule.id}
                      onClick={() => handleSaveRow(rule)}
                      className="p-2 rounded-lg bg-[#349dff] text-white disabled:opacity-50"
                      title="Save"
                    >
                      <Save className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rule)}
                      className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rules.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  No break rules yet — add one above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
