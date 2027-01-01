import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Save, Trash2, RefreshCw, Coffee, RotateCcw, Loader2 } from "lucide-react";
import { endpoints } from "../config/api";
import { confirmDialog } from "../utils/confirm";
import { useTheme, tokens } from "../utils/theme";

const MIN_MINUTES = 1;
const MAX_MINUTES = 240;

const emptyForm = {
  rule_name: "",
  break_type: "",
  break_duration_minutes: 10,
  description: "",
  priority: 2,
};

const pageExt = {
  light: {
    line: "border-[#DCE7F3]",
    head: "bg-[#F5F9FE] text-[#4A6078]",
    input: "bg-white border-[#CBDAEA] text-[#10243C] placeholder:text-slate-400 focus:border-[#1670C9] focus:ring-[#1670C9]/20",
    edited: "bg-[#FFF8EB]/60",
    danger: "border-rose-200 text-rose-600 hover:bg-rose-50",
  },
  dark: {
    line: "border-white/[0.08]",
    head: "bg-white/[0.03] text-slate-400",
    input: "bg-[#11151D] border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-sky-400/20",
    edited: "bg-amber-400/[0.06]",
    danger: "border-rose-400/25 text-rose-300 hover:bg-rose-500/10",
  },
};

// Column widths shared by the header and every row on large screens
const COLUMNS = "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_7rem_minmax(0,1.5fr)_10rem]";

// One place for auth, JSON parsing and error messages
const request = async (url, options = {}) => {
  const token = localStorage.getItem("token") || localStorage.getItem("authToken") || "";
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  // A server error page is not JSON, so don't let parsing hide the real status
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
};

// Returns an error message, or null when the rule can be saved
const validate = (rule) => {
  if (!String(rule.rule_name || "").trim()) return "Rule name is required";
  if (!String(rule.break_type || "").trim()) return "Break type is required";
  const minutes = Number(rule.break_duration_minutes);
  if (!Number.isInteger(minutes) || minutes < MIN_MINUTES || minutes > MAX_MINUTES) {
    return `Allowed minutes must be a whole number from ${MIN_MINUTES} to ${MAX_MINUTES}`;
  }
  return null;
};

const Field = ({ label, className = "", labelClass, children }) => (
  <label className={`block min-w-0 ${className}`}>
    <span className={`mb-1 block text-[11px] font-semibold uppercase tracking-wider ${labelClass}`}>{label}</span>
    {children}
  </label>
);

export default function BreakRulesPanel() {
  const { theme } = useTheme();
  const t = tokens[theme];
  const ui = pageExt[theme];

  const [rules, setRules] = useState([]); // what the server has
  const [drafts, setDrafts] = useState({}); // unsaved edits, by rule id
  const [loading, setLoading] = useState(true); // first load only
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState({}); // rule id -> "save" | "delete"
  const [adding, setAdding] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const loadRules = useCallback(async () => {
    setRefreshing(true);
    try {
      // Disabled rules are listed too, so they can be switched back on
      const data = await request(`${endpoints.rules.base}?include_inactive=1`);
      setRules((data.data || []).filter((rule) => rule.rule_type === "BREAK_TIME"));
      return true;
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load break rules");
      return false;
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const unsavedCount = Object.keys(drafts).length;

  const dropDraft = (id) =>
    setDrafts(({ [id]: _removed, ...rest }) => rest);

  const setRowBusy = (id, action) =>
    setBusy(({ [id]: _previous, ...rest }) => (action ? { ...rest, [id]: action } : rest));

  const editRule = (rule, field, value) => {
    const next = { ...drafts[rule.id], [field]: value };
    // Typing a value back to the saved one is no longer a change
    if (String(value) === String(rule[field] ?? "")) delete next[field];
    if (Object.keys(next).length === 0) dropDraft(rule.id);
    else setDrafts((prev) => ({ ...prev, [rule.id]: next }));
  };

  const handleReload = async () => {
    if (unsavedCount && !(await confirmDialog("Discard your unsaved changes and reload?"))) return;
    if (await loadRules()) setDrafts({});
  };

  const handleSave = async (event, rule) => {
    event.preventDefault();
    if (!drafts[rule.id] || busy[rule.id]) return;
    const next = { ...rule, ...drafts[rule.id] };
    const problem = validate(next);
    if (problem) {
      toast.error(problem);
      return;
    }
    const changes = {
      rule_name: next.rule_name.trim(),
      break_type: next.break_type.trim(),
      break_duration_minutes: Number(next.break_duration_minutes),
      description: next.description || null,
      priority: Number(next.priority) || 0,
      is_active: next.is_active ? 1 : 0,
    };
    setRowBusy(rule.id, "save");
    try {
      await request(endpoints.rules.byId(rule.id), { method: "PUT", body: JSON.stringify(changes) });
      // Update only this row, so edits in other rows are kept
      setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, ...changes } : r)));
      dropDraft(rule.id);
      toast.success(`Saved ${changes.break_type}`);
    } catch (error) {
      toast.error(error.message || "Save failed");
    } finally {
      setRowBusy(rule.id, null);
    }
  };

  const handleDelete = async (rule) => {
    if (!(await confirmDialog(`Delete break rule "${rule.rule_name}"?`))) return;
    setRowBusy(rule.id, "delete");
    try {
      await request(endpoints.rules.byId(rule.id), { method: "DELETE" });
      setRules((prev) => prev.filter((r) => r.id !== rule.id));
      dropDraft(rule.id);
      toast.success("Break rule deleted");
    } catch (error) {
      toast.error(error.message || "Delete failed");
    } finally {
      setRowBusy(rule.id, null);
    }
  };

  const closeAdd = () => {
    setShowAdd(false);
    setForm(emptyForm);
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    if (adding) return;
    const problem = validate(form);
    if (problem) {
      toast.error(problem);
      return;
    }
    setAdding(true);
    try {
      await request(endpoints.rules.base, {
        method: "POST",
        body: JSON.stringify({
          rule_name: form.rule_name.trim(),
          rule_type: "BREAK_TIME",
          break_type: form.break_type.trim(),
          break_duration_minutes: Number(form.break_duration_minutes),
          description: form.description.trim() || null,
          priority: Number(form.priority) || 2,
          is_active: true,
        }),
      });
      toast.success("Break rule added");
      closeAdd();
      await loadRules();
    } catch (error) {
      toast.error(error.message || "Add failed");
    } finally {
      setAdding(false);
    }
  };

  const inputClass = `h-10 w-full min-w-0 rounded-lg border px-3 text-sm outline-none focus:ring-2 ${ui.input}`;
  const button = "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";
  const setField = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));

  if (loading) {
    return (
      <div className={`flex items-center justify-center gap-2 rounded-2xl p-16 text-sm ${t.card} ${t.muted}`}>
        <RefreshCw className="h-5 w-5 animate-spin" />
        Loading break rules…
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className={`text-xl ${t.title}`}>Break rules</h2>
          <p className={`text-sm ${t.muted}`} aria-live="polite">
            {rules.length} {rules.length === 1 ? "rule" : "rules"}
            {unsavedCount > 0 && ` • ${unsavedCount} unsaved`}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handleReload} disabled={refreshing} className={`${button} ${t.iconBtn}`}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Reload
          </button>
          <button
            type="button"
            onClick={() => (showAdd ? closeAdd() : setShowAdd(true))}
            aria-expanded={showAdd}
            className={`${button} flex-1 sm:flex-none ${t.endBtn}`}
          >
            <Plus className="h-4 w-4" />
            Add break
          </button>
        </div>
      </div>

      {/* Add form */}
      {showAdd && (
        <form onSubmit={handleAdd} noValidate className={`grid grid-cols-1 gap-4 rounded-2xl p-4 sm:grid-cols-3 sm:p-5 ${t.card}`}>
          <Field label="Rule name" labelClass={t.muted}>
            <input className={inputClass} value={form.rule_name} onChange={setField("rule_name")} placeholder="Tea Break" autoFocus />
          </Field>
          <Field label="Break type (employee label)" labelClass={t.muted}>
            <input className={inputClass} value={form.break_type} onChange={setField("break_type")} placeholder="Tea" />
          </Field>
          <Field label="Allowed minutes" labelClass={t.muted}>
            <input type="number" min={MIN_MINUTES} max={MAX_MINUTES} className={inputClass} value={form.break_duration_minutes} onChange={setField("break_duration_minutes")} />
          </Field>
          <Field label="Description (optional)" labelClass={t.muted} className="sm:col-span-3">
            <input className={inputClass} value={form.description} onChange={setField("description")} />
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-3">
            <button type="button" onClick={closeAdd} className={`${button} ${t.iconBtn}`}>
              Cancel
            </button>
            <button type="submit" disabled={adding} className={`${button} ${t.endBtn}`}>
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {adding ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      )}

      {/* Rules: table-like rows on large screens, stacked cards below that */}
      <div className={`overflow-hidden rounded-2xl ${t.card}`}>
        {rules.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Coffee className={`mx-auto mb-3 h-10 w-10 ${t.faint}`} />
            <p className={`font-semibold ${t.text}`}>No break rules yet</p>
            <p className={`mt-1 text-sm ${t.muted}`}>Use “Add break” to create the first one.</p>
          </div>
        ) : (
          <>
            <div className={`hidden gap-3 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider lg:grid ${COLUMNS} ${ui.head}`}>
              <span>Name</span>
              <span>Type</span>
              <span>Minutes</span>
              <span>Description</span>
              <span className="text-right">Actions</span>
            </div>

            {rules.map((rule, index) => {
              const row = { ...rule, ...drafts[rule.id] };
              const edited = Boolean(drafts[rule.id]);
              const action = busy[rule.id];
              const label = `${t.muted} lg:sr-only`;
              return (
                <form
                  key={rule.id}
                  onSubmit={(e) => handleSave(e, rule)}
                  noValidate
                  className={`grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:items-center lg:px-5 lg:py-3 ${COLUMNS} ${ui.line} ${index > 0 ? "border-t" : "lg:border-t"} ${edited ? ui.edited : ""}`}
                >
                  <Field label="Name" labelClass={label}>
                    <input className={inputClass} value={row.rule_name || ""} onChange={(e) => editRule(rule, "rule_name", e.target.value)} />
                  </Field>
                  <Field label="Type" labelClass={label}>
                    <input className={inputClass} value={row.break_type || ""} onChange={(e) => editRule(rule, "break_type", e.target.value)} />
                  </Field>
                  <Field label="Allowed minutes" labelClass={label}>
                    <input type="number" min={MIN_MINUTES} max={MAX_MINUTES} className={inputClass} value={row.break_duration_minutes ?? ""} onChange={(e) => editRule(rule, "break_duration_minutes", e.target.value)} />
                  </Field>
                  <Field label="Description" labelClass={label}>
                    <input className={inputClass} value={row.description || ""} onChange={(e) => editRule(rule, "description", e.target.value)} placeholder="—" />
                  </Field>

                  <div className="flex items-center justify-end gap-2 sm:col-span-2 lg:col-span-1">
                    {edited && (
                      <button type="button" onClick={() => dropDraft(rule.id)} disabled={Boolean(action)} title="Undo changes" aria-label="Undo changes" className={`${button} !px-3 ${t.iconBtn}`}>
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    )}
                    <button type="submit" disabled={!edited || Boolean(action)} title="Save" aria-label="Save" className={`${button} !px-3 ${t.endBtn}`}>
                      {action === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      <span className="lg:hidden">Save</span>
                    </button>
                    <button type="button" onClick={() => handleDelete(rule)} disabled={Boolean(action)} title="Delete" aria-label="Delete" className={`${button} border !px-3 ${ui.danger}`}>
                      {action === "delete" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>
                </form>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}