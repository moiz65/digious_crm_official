import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Plug, Fingerprint } from "lucide-react";
import { endpoints } from "../config/api";
import CardHeader from "./CardHeader";

const emptyForm = {
  id: null,
  name: "Digious Main",
  ip: "",
  port: 4370,
  inport: 5200,
  timeout_ms: 10000,
};

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const authHeaders = (json) => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  Authorization: `Bearer ${getToken()}`,
});

export default function ZkDeviceSettingsPanel() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const loadDevice = async () => {
    setLoading(true);
    try {
      const res = await fetch(endpoints.settings.zkDevices, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load ZK devices");
      }
      const rows = Array.isArray(data.data) ? data.data : [];
      const device = rows.find((row) => Number(row.is_active) === 1) || rows[0];
      setForm(device ? { ...emptyForm, ...device } : emptyForm);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load ZK device");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevice();
  }, []);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const payload = () => ({
    name: form.name,
    ip: form.ip,
    port: Number(form.port),
    inport: Number(form.inport),
    timeout_ms: Number(form.timeout_ms),
    is_active: 1,
  });

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const url = form.id
        ? endpoints.settings.zkDeviceById(form.id)
        : endpoints.settings.zkDevices;
      const res = await fetch(url, {
        method: form.id ? "PUT" : "POST",
        headers: authHeaders(true),
        body: JSON.stringify(payload()),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save ZK device");
      }
      setForm({ ...emptyForm, ...data.data });
      toast.success(data.message || "ZK device saved");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save ZK device");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await fetch(endpoints.settings.zkDeviceTest, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(payload()),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Connection failed");
      }
      toast.success(data.message || "ZK device connection succeeded");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Connection failed");
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading ZK device…
      </div>
    );
  }

  return (
    <div className="w-full">
      <form
        onSubmit={handleSave}
        className="ui-card space-y-6"
      >
        <CardHeader icon={Fingerprint} title="Attendance device" description="Save, then test the connection" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Device name
            <input
              type="text"
              required
              maxLength={100}
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            IP address
            <input
              type="text"
              required
              value={form.ip}
              onChange={(e) => updateField("ip", e.target.value)}
              placeholder="192.168.1.80"
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Port
            <input
              type="number"
              required
              min={1}
              max={65535}
              value={form.port}
              onChange={(e) => updateField("port", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            In port
            <input
              type="number"
              required
              min={1}
              max={65535}
              value={form.inport}
              onChange={(e) => updateField("inport", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Timeout (ms)
            <input
              type="number"
              required
              min={1000}
              max={120000}
              value={form.timeout_ms}
              onChange={(e) => updateField("timeout_ms", e.target.value)}
              className="ui-input"
            />
          </label>
        </div>

        <div className="ui-card-footer">
          <button
            type="button"
            onClick={loadDevice}
            className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1"
          >
            <RefreshCw className="h-4 w-4" />
            Reload
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:border-[#349dff] disabled:opacity-60"
            >
              <Plug className="h-4 w-4" />
              {testing ? "Testing…" : "Test connection"}
            </button>
            <button
              type="submit"
              disabled={saving || testing}
              className="ui-btn-primary"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving…" : "Save device"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
