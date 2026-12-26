import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Trash2, FileText } from "lucide-react";
import { endpoints } from "../config/api";
import CardHeader from "./CardHeader";

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const authHeaders = (json) => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  Authorization: `Bearer ${getToken()}`,
});

export default function PoliciesSettingsPanel() {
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
      <div className="flex items-center justify-center p-16 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading policies…
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={loadPolicies}
          className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1"
        >
          <RefreshCw className="h-4 w-4" />
          Reload
        </button>
      </div>

      <form
        onSubmit={handleAdd}
        className="ui-card space-y-4"
      >
        <CardHeader icon={FileText} title="Add a policy" description="Visible as an active company policy" />
        <label className="block text-sm font-medium text-slate-700">
          Title
          <input
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="ui-input"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Content
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="ui-input"
          />
        </label>
        <div className="ui-card-footer !justify-end">
          <button
            type="submit"
            disabled={saving}
            className="ui-btn-primary"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Add policy"}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {policies.length === 0 ? (
          <div className="text-center text-slate-400 py-8">No active policies</div>
        ) : (
          policies.map((policy) => (
            <div
              key={policy.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm border-l-4 border-l-[#349dff] hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900">{policy.title}</h2>
                  {policy.version && (
                    <p className="text-xs text-slate-400">v{policy.version}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(policy)}
                  disabled={deletingId === policy.id}
                  className="text-slate-400 hover:text-red-600 disabled:opacity-50"
                  title="Deactivate"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {policy.content && (
                <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap">
                  {policy.content}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
