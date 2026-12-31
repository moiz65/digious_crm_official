import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, RefreshCw, Trash2, Network } from "lucide-react";
import { endpoints } from "../config/api";
import { useTheme, tokens } from "../utils/theme";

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
  const { isDark } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;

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
  const singular = section.label.slice(0, -1);
  const busy = saving || deletingId !== null;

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
      toast.success(`${singular} added`);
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
      <div className={`flex items-center justify-center rounded-2xl p-16 ${t.card} ${t.muted}`}>
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
        Loading organization structure…
      </div>
    );
  }

  const rows = lists[active] || [];

  const inputClass = `w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 disabled:opacity-60 ${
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
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${t.hero.pill}`}>
              <Network className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold !text-white">Organization structure</h2>
              <p className={`text-sm ${t.hero.sub}`}>These appear in the onboarding dropdowns</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadAll}
            disabled={busy}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-white/20 disabled:opacity-60 ${t.hero.pill}`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload
          </button>
        </div>
      </div>

      <section className={`space-y-5 rounded-2xl p-5 sm:p-6 ${t.card}`}>
        {/* Section switcher */}
        <div className={`grid grid-cols-1 gap-1 rounded-xl sm:inline-grid sm:grid-cols-3 ${t.seg}`}>
          {SECTIONS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={active === item.key}
              onClick={() => setActive(item.key)}
              disabled={busy}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${
                active === item.key ? t.segOn : t.segOff
              }`}
            >
              {item.label}
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${t.track}`}>
                {lists[item.key]?.length ?? 0}
              </span>
            </button>
          ))}
        </div>

        {/* Add row */}
        <form onSubmit={handleAdd}>
          <label htmlFor="org-new-name" className={`block text-sm font-medium ${t.text}`}>
            New {singular.toLowerCase()} name
          </label>
          <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
            <input
              id="org-new-name"
              type="text"
              required
              maxLength={150}
              value={names[active]}
              disabled={saving}
              onChange={(e) =>
                setNames((prev) => ({ ...prev, [active]: e.target.value }))
              }
              className={`min-w-0 sm:flex-1 ${inputClass}`}
            />
            <button
              type="submit"
              disabled={busy}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60 ${t.endBtn}`}
            >
              <Plus className="h-4 w-4" />
              {saving ? "Saving…" : "Add"}
            </button>
          </div>
        </form>

        {/* List */}
        {rows.length === 0 ? (
          <div className={`rounded-xl py-10 text-center text-sm ${t.track} ${t.muted}`}>
            None yet
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((row) => (
              <li key={row.id} className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 ${t.card}`}>
                <div className="min-w-0">
                  <p className={`break-words text-sm font-semibold ${t.text}`}>{row.name}</p>
                  {row.department_name && (
                    <p className={`text-xs ${t.faint}`}>{row.department_name}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(row)}
                  disabled={busy}
                  className={`shrink-0 rounded-lg p-2 disabled:opacity-50 ${t.iconBtn}`}
                  title="Deactivate"
                  aria-label={`Deactivate ${row.name}`}
                >
                  {deletingId === row.id ? (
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