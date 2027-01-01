import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Save,
  RefreshCw,
  Plug,
  Fingerprint,
  Network,
  CheckCircle2,
  XCircle,
  CircleDashed,
} from "lucide-react";
import { endpoints } from "../config/api";
import { useTheme, tokens } from "../utils/theme";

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

function Field({ t, inputClass, label, className = "", ...props }) {
  return (
    <label className={`block text-sm font-medium ${t.text} ${className}`}>
      {label}
      <input required className={inputClass} {...props} />
    </label>
  );
}

export default function ZkDeviceSettingsPanel() {
  const { isDark } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;

  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // { ok, message }

  const loadDevice = async () => {
    setLoading(true);
    setTestResult(null);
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
    setTestResult(null);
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
    setTestResult(null);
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
      const message = data.message || "ZK device connection succeeded";
      setTestResult({ ok: true, message });
      toast.success(message);
    } catch (error) {
      console.error(error);
      const message = error.message || "Connection failed";
      setTestResult({ ok: false, message });
      toast.error(message);
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center rounded-2xl p-16 ${t.card} ${t.muted}`}>
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
        Loading ZK device…
      </div>
    );
  }

  const busy = saving || testing;

  const inputClass = `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 disabled:opacity-60 ${
    isDark
      ? "border-white/10 bg-white/[0.04] text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-sky-400/20"
      : "border-[#D6E3F1] bg-white text-[#10243C] placeholder:text-[#8A9BB0] focus:border-[#349DFF] focus:ring-[#349DFF]/20"
  }`;

  const status = testing
    ? { Icon: RefreshCw, tone: t.tones.blue, label: "Testing…", spin: true }
    : !testResult
    ? { Icon: CircleDashed, tone: t.faint, label: "Not tested yet" }
    : testResult.ok
    ? { Icon: CheckCircle2, tone: t.tones.emerald, label: "Connected" }
    : { Icon: XCircle, tone: t.tones.rose, label: "Connection failed" };

  const summary = [
    ["Address", form.ip ? `${form.ip}:${form.port}` : "Not set"],
    ["In port", form.inport],
    ["Timeout", `${form.timeout_ms} ms`],
  ];

  return (
    <div className="w-full space-y-5">
      {/* Header banner */}
      <div className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 ${t.hero.wrap}`}>
        <div className={`pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full ${t.hero.glowA}`} />
        <div className={`pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full ${t.hero.glowB}`} />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${t.hero.pill}`}>
              <Fingerprint className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold !text-white">Attendance device</h2>
              <p className={`text-sm ${t.hero.sub}`}>Save your changes, then test the connection</p>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${t.hero.pill}`}>
            {form.id ? "Device saved" : "New device"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        {/* Settings form */}
        <form onSubmit={handleSave} className={`rounded-2xl p-5 sm:p-6 lg:col-span-2 ${t.card}`}>
          <fieldset disabled={busy} className="space-y-6">
            <div className="space-y-4">
              <SectionTitle t={t} icon={Fingerprint} title="Device" description="How this reader is labelled" />
              <Field
                t={t}
                inputClass={inputClass}
                label="Device name"
                type="text"
                maxLength={100}
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
              />
            </div>

            <div className="space-y-4">
              <SectionTitle t={t} icon={Network} title="Network" description="Where the server can reach it" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  t={t}
                  inputClass={inputClass}
                  label="IP address"
                  type="text"
                  placeholder="192.168.1.80"
                  value={form.ip}
                  onChange={(e) => updateField("ip", e.target.value)}
                />
                <Field
                  t={t}
                  inputClass={inputClass}
                  label="Port"
                  type="number"
                  min={1}
                  max={65535}
                  value={form.port}
                  onChange={(e) => updateField("port", e.target.value)}
                />
                <Field
                  t={t}
                  inputClass={inputClass}
                  label="In port"
                  type="number"
                  min={1}
                  max={65535}
                  value={form.inport}
                  onChange={(e) => updateField("inport", e.target.value)}
                />
                <Field
                  t={t}
                  inputClass={inputClass}
                  label="Timeout (ms)"
                  type="number"
                  min={1000}
                  max={120000}
                  value={form.timeout_ms}
                  onChange={(e) => updateField("timeout_ms", e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={loadDevice}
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
                {saving ? "Saving…" : "Save device"}
              </button>
            </div>
          </fieldset>
        </form>

        {/* Connection panel */}
        <aside className={`space-y-4 rounded-2xl p-5 sm:p-6 ${t.card}`}>
          <SectionTitle t={t} icon={Plug} title="Connection" description="Uses the values in the form" />

          <div aria-live="polite" className={`rounded-xl p-4 ${t.track}`}>
            <p className={`flex items-center gap-2 text-sm font-semibold ${status.tone}`}>
              <status.Icon className={`h-4 w-4 ${status.spin ? "animate-spin" : ""}`} />
              {status.label}
            </p>
            {testResult && <p className={`mt-1 break-words text-xs ${t.muted}`}>{testResult.message}</p>}
          </div>

          <dl className="space-y-2 text-sm">
            {summary.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className={t.muted}>{label}</dt>
                <dd className={`break-all text-right font-semibold tabular-nums ${t.text}`}>{value}</dd>
              </div>
            ))}
          </dl>

          <button
            type="button"
            onClick={handleTest}
            disabled={busy}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60 ${t.iconBtn}`}
          >
            <Plug className="h-4 w-4" />
            {testing ? "Testing…" : "Test connection"}
          </button>
        </aside>
      </div>
    </div>
  );
}