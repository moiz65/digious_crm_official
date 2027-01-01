import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Save, RefreshCw, Building2 } from "lucide-react";
import { endpoints } from "../config/api";
import { applyBranding } from "../utils/branding";
import { tokens, useTheme } from "../utils/theme";

// Form controls have no token in theme.js, so they are built from its palette.
const INPUT_STYLES = {
  light:
    "border-[#D6E3F1] bg-white text-[#10243C] placeholder:text-[#5D718A] focus:border-[#1670C9] focus:ring-[#1670C9]/20",
  dark:
    "border-white/10 bg-white/[0.04] text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-sky-400/20",
};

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
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const TIMEZONES = ["Asia/Karachi", "UTC", "Asia/Dubai", "Asia/Kolkata"];

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

// The API may return null or "" for unset fields; fall back to the defaults.
const toForm = (data) => {
  const next = { ...emptyForm, ...data };
  Object.keys(emptyForm).forEach((key) => {
    next[key] = String(next[key] || emptyForm[key]);
  });
  return next;
};

// Gives a readable error when the server answers with HTML (502, proxy page, etc.).
const request = async (options, fallbackMessage) => {
  const res = await fetch(endpoints.settings.company, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${getToken()}` },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    throw new Error(body?.message || `${fallbackMessage} (HTTP ${res.status})`);
  }
  return body.data;
};

const parseDomains = (value) => [
  ...new Set(
    value
      .split(",")
      .map((domain) => domain.trim().toLowerCase().replace(/^@/, ""))
      .filter(Boolean)
  ),
];

const DOMAIN_PATTERN = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

// Standard IBAN mod-97 checksum.
const isValidIban = (iban) => {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) =>
    String(c.charCodeAt(0) - 55)
  );
  let remainder = 0;
  for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97;
  return remainder === 1;
};

const cleanForm = (form) => {
  const next = { ...form };
  Object.keys(emptyForm).forEach((key) => {
    next[key] = next[key].trim();
  });
  next.currency = next.currency.toUpperCase();
  next.bank_iban = next.bank_iban.replace(/\s+/g, "").toUpperCase();
  next.allowed_email_domains = parseDomains(next.allowed_email_domains).join(",");
  return next;
};

const validate = (values) => {
  if (!values.company_name) return "Company name is required";
  if (values.currency && !/^[A-Z]{3}$/.test(values.currency)) {
    return "Currency must be a 3-letter code, such as PKR";
  }
  const badDomain = parseDomains(values.allowed_email_domains).find(
    (domain) => !DOMAIN_PATTERN.test(domain)
  );
  if (badDomain) return `Invalid email domain: ${badDomain}`;
  if (values.bank_iban && !isValidIban(values.bank_iban)) {
    return "IBAN is not valid. Please check it.";
  }
  return null;
};

// Keeps a saved value visible even if it is not in the preset list.
const withCurrent = (options, current) =>
  options.includes(current) ? options : [current, ...options];

function Field({ label, hint, id, className = "", as = "input", children, ...props }) {
  const { theme } = useTheme();
  const t = tokens[theme];
  const Control = as;
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className={`mb-1.5 block text-sm font-medium ${t.text}`}>
        {label}
      </label>
      <Control
        id={id}
        name={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`block min-h-11 w-full min-w-0 rounded-xl border px-3 py-2 text-base outline-none transition-colors focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${INPUT_STYLES[theme]}`}
        {...props}
      >
        {children}
      </Control>
      {hint && (
        <p id={`${id}-hint`} className={`mt-1.5 text-xs ${t.faint}`}>
          {hint}
        </p>
      )}
    </div>
  );
}

function Section({ title, children }) {
  const { theme } = useTheme();
  const t = tokens[theme];
  return (
    <section className={`min-w-0 rounded-2xl p-4 sm:p-5 ${t.card}`}>
      <h3 className={`mb-4 text-sm ${t.title}`}>{title}</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default function CompanySettingsPanel() {
  const { theme } = useTheme();
  const t = tokens[theme];
  const [form, setForm] = useState(emptyForm);
  const [saved, setSaved] = useState(null); // null until the first successful load
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isDirty =
    saved !== null &&
    Object.keys(emptyForm).some((key) => form[key] !== saved[key]);

  const loadSettings = useCallback(async (signal) => {
    setLoading(true);
    try {
      const next = toForm(await request({ signal }, "Failed to load company settings"));
      setForm(next);
      setSaved(next);
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error(error);
      toast.error(error.message || "Failed to load company settings");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadSettings(controller.signal);
    return () => controller.abort();
  }, [loadSettings]);

  // Warn before closing or refreshing the tab with unsaved changes.
  useEffect(() => {
    if (!isDirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const bind = (key) => ({
    id: key,
    value: form[key],
    onChange: (event) => {
      const { value } = event.target;
      setForm((prev) => ({ ...prev, [key]: value }));
    },
  });

  const handleReload = () => {
    if (isDirty && !window.confirm("Discard your unsaved changes?")) return;
    loadSettings();
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const payload = cleanForm(form);
    const problem = validate(payload);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    try {
      const data = await request(
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
        "Failed to save company settings"
      );
      // If the API returns no body data, keep what was sent instead of blanking the form.
      const next = toForm(data || payload);
      applyBranding(next);
      setForm(next);
      setSaved(next);
      toast.success("Company settings saved");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Failed to save company settings");
    } finally {
      setSaving(false);
    }
  };

  if (saved === null) {
    return (
      <div
        role="status"
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center sm:p-16 ${t.card} ${t.muted}`}
      >
        {loading ? (
          <>
            <RefreshCw className="h-5 w-5 animate-spin" />
            Loading company settings…
          </>
        ) : (
          <>
            <p>Company settings could not be loaded.</p>
            <button type="button" className={`min-h-11 rounded-xl px-5 text-sm font-semibold ${t.endBtn}`} onClick={() => loadSettings()}>
              Try again
            </button>
          </>
        )}
      </div>
    );
  }

  const busy = loading || saving;

  return (
    <div className="w-full min-w-0">
      <form onSubmit={handleSave} className="space-y-4" aria-busy={busy}>
        <header className={`flex items-center gap-3 rounded-2xl p-4 sm:p-5 ${t.card}`}>
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${t.track}`}>
            <Building2 className={`h-5 w-5 ${t.tileIcon}`} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className={`text-lg ${t.title}`}>Company details</h2>
            <p className={`text-sm ${t.muted}`}>Shown on invoices, emails and across the CRM</p>
          </div>
        </header>

        <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
          <Section title="Business">
            <Field label="Company name *" type="text" required autoComplete="organization" {...bind("company_name")} />
            <Field label="Legal name" type="text" {...bind("legal_name")} />
            <Field label="NTN" type="text" maxLength={50} {...bind("ntn")} />
          </Section>

          <Section title="Contact">
            <Field label="Phone" type="tel" autoComplete="tel" {...bind("phone")} />
            <Field label="Email" type="email" autoComplete="email" {...bind("email")} />
            <Field label="Website" type="text" inputMode="url" autoCapitalize="none" {...bind("website")} />
            <Field label="Address" as="textarea" rows={3} className="sm:col-span-2" {...bind("address")} />
          </Section>

          <Section title="Regional and access">
            <Field label="Timezone *" as="select" required {...bind("timezone")}>
              {withCurrent(TIMEZONES, form.timezone).map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </Field>
            <Field label="Currency" type="text" maxLength={3} autoCapitalize="characters" {...bind("currency")} />
            <Field label="Fiscal year starts" as="select" {...bind("fiscal_year_start")}>
              {withCurrent(MONTHS, form.fiscal_year_start).map((month) => (
                <option key={month} value={month}>{month}</option>
              ))}
            </Field>
            <Field
              label="Allowed email domains"
              type="text"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="digioussolutions.com,digious.com"
              hint="Comma-separated. Signup and onboarding accept any listed domain."
              {...bind("allowed_email_domains")}
            />
          </Section>

          <Section title="Bank details (for invoices)">
            <Field label="Bank name" type="text" {...bind("bank_name")} />
            <Field label="Account title" type="text" {...bind("bank_account_title")} />
            <Field label="Account number" type="text" autoComplete="off" {...bind("bank_account_number")} />
            <Field label="IBAN" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} {...bind("bank_iban")} />
          </Section>
        </fieldset>

        <div className={`flex flex-col-reverse gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${t.card}`}>
          <button
            type="button"
            onClick={handleReload}
            disabled={busy}
            className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${t.iconBtn}`}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Reload
          </button>
          <button
            type="submit"
            disabled={busy}
            className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${t.endBtn}`}
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Save company"}
          </button>
        </div>
      </form>
    </div>
  );
}