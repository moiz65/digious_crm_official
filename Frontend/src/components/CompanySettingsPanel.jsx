import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Building2 } from "lucide-react";
import { endpoints } from "../config/api";
import CardHeader from "./CardHeader";

const emptyForm = {
  company_name: "",
  legal_name: "",
  phone: "",
  email: "",
  website: "",
  address: "",
  timezone: "Asia/Karachi",
  currency: "PKR",
  fiscal_year_start: "January",
  bank_name: "",
  bank_account_title: "",
  bank_account_number: "",
  bank_iban: "",
  ntn: "",
  allowed_email_domains: "",
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const TIMEZONES = ["Asia/Karachi", "UTC", "Asia/Dubai", "Asia/Kolkata"];

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

export default function CompanySettingsPanel() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch(endpoints.settings.company, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load company settings");
      }
      setForm({ ...emptyForm, ...data.data });
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to load company settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.company_name?.trim()) {
      toast.error("Company name is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(endpoints.settings.company, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save");
      }
      setForm({ ...emptyForm, ...data.data });
      toast.success("Company settings saved");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save company settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading company settings…
      </div>
    );
  }

  return (
    <div className="w-full">
      <form
        onSubmit={handleSave}
        className="ui-card space-y-6"
      >
        <CardHeader icon={Building2} title="Company details" description="Shown on invoices, emails and across the CRM" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2 lg:col-span-1">
            Company name *
            <input
              type="text"
              required
              value={form.company_name}
              onChange={(e) => updateField("company_name", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2 lg:col-span-1">
            Legal name
            <input
              type="text"
              value={form.legal_name || ""}
              onChange={(e) => updateField("legal_name", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Timezone *
            <select
              required
              value={form.timezone}
              onChange={(e) => updateField("timezone", e.target.value)}
              className="ui-input"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Currency
            <input
              type="text"
              value={form.currency || ""}
              onChange={(e) => updateField("currency", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Fiscal year starts
            <select
              value={form.fiscal_year_start || "January"}
              onChange={(e) => updateField("fiscal_year_start", e.target.value)}
              className="ui-input"
            >
              {MONTHS.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Phone
            <input
              type="text"
              value={form.phone || ""}
              onChange={(e) => updateField("phone", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              type="email"
              value={form.email || ""}
              onChange={(e) => updateField("email", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Website
            <input
              type="text"
              value={form.website || ""}
              onChange={(e) => updateField("website", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2 lg:col-span-1">
            Address
            <textarea
              rows={2}
              value={form.address || ""}
              onChange={(e) => updateField("address", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            NTN
            <input
              type="text"
              maxLength={50}
              value={form.ntn || ""}
              onChange={(e) => updateField("ntn", e.target.value)}
              className="ui-input"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Allowed email domains
            <input
              type="text"
              value={form.allowed_email_domains || ""}
              onChange={(e) =>
                updateField("allowed_email_domains", e.target.value)
              }
              placeholder="digioussolutions.com,digious.com"
              className="ui-input"
            />
            <span className="text-xs text-slate-400">
              Comma-separated. Signup and onboarding accept any listed domain.
            </span>
          </label>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-800 mb-3">
            Bank details (stored for invoices — Phase 7 will wire PDFs)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block text-sm font-medium text-slate-700">
              Bank name
              <input
                type="text"
                value={form.bank_name || ""}
                onChange={(e) => updateField("bank_name", e.target.value)}
                className="ui-input"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Account title
              <input
                type="text"
                value={form.bank_account_title || ""}
                onChange={(e) =>
                  updateField("bank_account_title", e.target.value)
                }
                className="ui-input"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Account number
              <input
                type="text"
                value={form.bank_account_number || ""}
                onChange={(e) =>
                  updateField("bank_account_number", e.target.value)
                }
                className="ui-input"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              IBAN
              <input
                type="text"
                value={form.bank_iban || ""}
                onChange={(e) => updateField("bank_iban", e.target.value)}
                className="ui-input"
              />
            </label>
          </div>
        </div>

        <div className="ui-card-footer">
          <button
            type="button"
            onClick={loadSettings}
            className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1"
          >
            <RefreshCw className="h-4 w-4" />
            Reload
          </button>
          <button
            type="submit"
            disabled={saving}
            className="ui-btn-primary"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Save company"}
          </button>
        </div>
      </form>
    </div>
  );
}
