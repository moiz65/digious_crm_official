import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Trash2, FileText, FilePlus2, ScrollText } from "lucide-react";
import { endpoints } from "../config/api";
import { useTheme, tokens } from "../utils/theme";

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

export default function PoliciesSettingsPanel() {
  const { isDark } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;

  const [policies, setPolicies] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadPolicies = async () => {
    setLoading(true);
    try {
      const res = await fetch(endpoints.settings.policies, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load policies");
      }
      setPolicies(Array.isArray(data.data) ? data.data : []);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load policies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  const handleAdd = async (event) => {
    event.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(endpoints.settings.policies, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ title: title.trim(), content }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to add policy");
      }
      setPolicies((prev) => [...prev, data.data]);
      setTitle("");
      setContent("");
      toast.success("Policy added");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to add policy");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (policy) => {
    if (!window.confirm(`Deactivate “${policy.title}”?`)) return;
    setDeletingId(policy.id);
    try {
      const res = await fetch(endpoints.settings.policyById(policy.id), {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to deactivate policy");
      }
      setPolicies((prev) => prev.filter((item) => item.id !== policy.id));
      toast.success("Policy deactivated");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to deactivate policy");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center rounded-2xl p-16 ${t.card} ${t.muted}`}>
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
        Loading policies…
      </div>
    );
  }

  const inputClass = `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 disabled:opacity-60 ${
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
              <FileText className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold !text-white">Company policies</h2>
              <p className={`text-sm ${t.hero.sub}`}>Add and deactivate active company policies</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums ${t.hero.pill}`}>
              {policies.length} active
            </span>
            <button
              type="button"
              onClick={loadPolicies}
              disabled={saving || deletingId !== null}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-white/20 disabled:opacity-60 ${t.hero.pill}`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reload
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        {/* Add form */}
        <form onSubmit={handleAdd} className={`rounded-2xl p-5 sm:p-6 ${t.card}`}>
          <fieldset disabled={saving} className="space-y-4">
            <SectionTitle t={t} icon={FilePlus2} title="Add a policy" description="Visible as an active company policy" />
            <label className={`block text-sm font-medium ${t.text}`}>
              Title
              <input
                type="text"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className={`block text-sm font-medium ${t.text}`}>
              Content
              <textarea
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className={`${inputClass} resize-y`}
              />
            </label>
            <button
              type="submit"
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60 ${t.endBtn}`}
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving…" : "Add policy"}
            </button>
          </fieldset>
        </form>

        {/* Policy list */}
        <section className={`space-y-4 rounded-2xl p-5 sm:p-6 lg:col-span-2 ${t.card}`}>
          <SectionTitle t={t} icon={ScrollText} title="Active policies" description="Deactivating removes a policy from this list" />
          {policies.length === 0 ? (
            <div className={`rounded-xl py-10 text-center text-sm ${t.track} ${t.muted}`}>
              No active policies
            </div>
          ) : (
            <ul className="space-y-3">
              {policies.map((policy) => (
                <li key={policy.id} className={`rounded-xl p-4 sm:p-5 ${t.card}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <h3 className={`break-words ${t.title}`}>{policy.title}</h3>
                      {policy.version && (
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.track} ${t.muted}`}>
                          v{policy.version}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(policy)}
                      disabled={deletingId !== null}
                      className={`shrink-0 rounded-lg p-2 disabled:opacity-50 ${t.iconBtn}`}
                      title="Deactivate"
                      aria-label={`Deactivate ${policy.title}`}
                    >
                      {deletingId === policy.id ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className={`h-4 w-4 ${t.tones.rose}`} />
                      )}
                    </button>
                  </div>
                  {policy.content && (
                    <p className={`mt-2 whitespace-pre-wrap break-words text-sm ${t.text}`}>
                      {policy.content}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}