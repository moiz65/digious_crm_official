import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Trash2, Network } from "lucide-react";
import { endpoints } from "../config/api";
import CardHeader from "./CardHeader";

const SECTIONS = [
  {
    key: "departments",
    label: "Departments",
    listUrl: endpoints.settings.departments,
    byId: endpoints.settings.departmentById,
  },
  {
    key: "designations",
    label: "Designations",
    listUrl: endpoints.settings.designations,
    byId: endpoints.settings.designationById,
  },
  {
    key: "subDepartments",
    label: "Sub-departments",
    listUrl: endpoints.settings.subDepartments,
    byId: endpoints.settings.subDepartmentById,
  },
];

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const authHeaders = (json) => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  Authorization: `Bearer ${getToken()}`,
});

const emptyLists = { departments: [], designations: [], subDepartments: [] };
const emptyNames = { departments: "", designations: "", subDepartments: "" };

export default function OrgStructureSettingsPanel() {
  const [active, setActive] = useState("departments");
  const [lists, setLists] = useState(emptyLists);
  const [names, setNames] = useState(emptyNames);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const results = await Promise.all(
        SECTIONS.map(async (section) => {
          const res = await fetch(section.listUrl, { headers: authHeaders() });
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.message || `Failed to load ${section.label}`);
          }
          return [section.key, Array.isArray(data.data) ? data.data : []];
        }),
      );
      setLists(Object.fromEntries(results));
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load organization structure");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const section = SECTIONS.find((item) => item.key === active);

  const handleAdd = async (event) => {
    event.preventDefault();
    const name = names[active].trim();
    if (!name) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(section.listUrl, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to add");
      }
      setLists((prev) => ({
        ...prev,
        [active]: [...prev[active], data.data].sort((a, b) =>
          String(a.name).localeCompare(String(b.name)),
        ),
      }));
      setNames((prev) => ({ ...prev, [active]: "" }));
      toast.success(`${section.label.slice(0, -1)} added`);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to add");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Deactivate “${row.name}”?`)) return;
    setDeletingId(row.id);
    try {
      const res = await fetch(section.byId(row.id), {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to deactivate");
      }
      setLists((prev) => ({
        ...prev,
        [active]: prev[active].filter((item) => item.id !== row.id),
      }));
      toast.success("Deactivated");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to deactivate");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading organization structure…
      </div>
    );
  }

  const rows = lists[active] || [];

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={loadAll}
          className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1"
        >
          <RefreshCw className="h-4 w-4" />
          Reload
        </button>
      </div>

      <div className="flex gap-2">
        {SECTIONS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setActive(item.key)}
            className={`px-3 py-1.5 rounded-lg text-sm border ${
              active === item.key
                ? "bg-[#349dff] text-white border-[#349dff]"
                : "bg-white text-slate-600 border-slate-200 hover:border-[#349dff]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleAdd}
        className="ui-card"
      >
        <CardHeader icon={Network} title={`Add to ${section.label}`} description="Appears in the onboarding dropdowns" />
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <label className="block text-sm font-medium text-slate-700 flex-1">
          New {section.label.toLowerCase().replace(/s$/, "")} name
          <input
            type="text"
            required
            maxLength={150}
            value={names[active]}
            onChange={(e) =>
              setNames((prev) => ({ ...prev, [active]: e.target.value }))
            }
            className="ui-input"
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="ui-btn-primary"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Add"}
        </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm divide-y divide-slate-100">
        {rows.length === 0 ? (
          <div className="px-4 py-8 text-center text-slate-400">None yet</div>
        ) : (
          rows.map((row) => (
            <div key={row.id} className="flex items-center justify-between px-5 py-3 hover:bg-blue-50/50">
              <div>
                <p className="text-sm font-medium text-slate-800">{row.name}</p>
                {row.department_name && (
                  <p className="text-xs text-slate-400">{row.department_name}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDelete(row)}
                disabled={deletingId === row.id}
                className="text-slate-400 hover:text-red-600 disabled:opacity-50"
                title="Deactivate"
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
