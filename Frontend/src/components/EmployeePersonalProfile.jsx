import React, { useState, useEffect } from "react";
import {
  User, Mail, Phone, MapPin, Briefcase, Heart, Download, X, Camera, Globe,
  FileText, Share2, Printer, CreditCard, Zap, AlertCircle, Pencil, Save,
  DollarSign, ExternalLink, ChevronLeft, Plus, Copy, Sun, Moon,
  CheckCircle, Upload, Trash2, Link as LinkIcon, Sparkles, Award,
  ArrowUpRight, ShieldCheck, CalendarDays, Building2, Wallet, BadgeCheck,
  Layers, IdCard, Compass, Receipt, Boxes, ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";
import EmployeeProfileService from "../services/employeeProfileService";
import config from "../config/api";
import ProtectedModule from "./ProtectedModule";
import { useTheme, tokens } from "../utils/theme";

/* ════════════════════════════════════════════════════════════
   Layout: Command Center Dashboard
   ─────────────────────────────────────────────────────────
   [ top app bar ]  (identity chip · breadcrumb · actions)
   [ sidebar ]      [ main dashboard ]
   • Sidebar: profile card + section nav + completeness ring.
   • Main: vitals stat strip + grid of distinct panels.
   • Mobile: sidebar hidden, horizontal tab strip on top.
   ════════════════════════════════════════════════════════════ */

const ext = {
  light: {
    work: "bg-white",
    surface: "bg-white",
    panel: "bg-white border border-slate-200",
    soft: "bg-slate-50 border border-slate-200",
    line: "border-slate-200",
    hairline: "border-slate-100",
    divider: "divide-slate-100",
    rowHover: "hover:bg-slate-50",
    accent: "text-blue-600",
    accentSolid: "bg-blue-600 text-white hover:bg-blue-700",
    accentSoft: "bg-blue-50 text-blue-700 border border-blue-200",
    input:
      "bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
    ghost: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
    iconBtn: "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
    okText: "text-emerald-600",
    violet: "bg-violet-50 text-violet-700 border border-violet-200",
    ok: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    warn: "bg-amber-50 text-amber-700 border border-amber-200",
    bad: "border-rose-200 bg-rose-50 text-rose-700",
    good: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dangerBtn: "text-rose-600 hover:bg-rose-50",
    railBg: "bg-slate-50",
    railItem: "text-slate-600 hover:bg-white hover:text-slate-900",
    railItemActive: "bg-white text-slate-900 shadow-sm border-slate-200",
    coverBg: "bg-gradient-to-br from-slate-200 to-slate-300",
    ringTrack: "#e2e8f0",
    ringFill: "#2563eb",
  },
  dark: {
    work: "bg-slate-950",
    surface: "bg-slate-900",
    panel: "bg-slate-900 border border-slate-800",
    soft: "bg-slate-900/60 border border-slate-800",
    line: "border-slate-800",
    hairline: "border-slate-800/70",
    divider: "divide-slate-800",
    rowHover: "hover:bg-slate-800/60",
    accent: "text-cyan-400",
    accentSolid: "bg-cyan-500 text-slate-950 hover:bg-cyan-400",
    accentSoft: "bg-cyan-500/10 text-cyan-300 border border-cyan-500/20",
    input:
      "bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20",
    ghost: "bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800",
    iconBtn: "text-cyan-300 hover:bg-slate-800 hover:text-cyan-200",
    okText: "text-emerald-400",
    violet: "bg-violet-500/10 text-violet-300 border border-violet-500/20",
    ok: "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20",
    warn: "bg-amber-500/10 text-amber-300 border border-amber-500/20",
    bad: "border-rose-500/20 bg-rose-500/10 text-rose-300",
    good: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
    dangerBtn: "text-rose-400 hover:bg-rose-500/10",
    railBg: "bg-slate-900",
    railItem: "text-slate-400 hover:bg-slate-800 hover:text-slate-100",
    railItemActive: "bg-slate-800 text-slate-100 shadow-sm border-slate-700",
    coverBg: "bg-gradient-to-br from-slate-800 to-slate-700",
    ringTrack: "#1e293b",
    ringFill: "#22d3ee",
  },
};

const useT = () => {
  const { theme, isDark, toggle } = useTheme();
  return { T: { ...tokens[theme], ...ext[theme] }, theme, isDark, toggle };
};

const toArray = (v) => (Array.isArray(v) ? v : v ? [v] : []);

const Input = ({ label, ...props }) => {
  const { T } = useT();
  return (
    <label className="block">
      <span className={`mb-1.5 block text-xs font-semibold ${T.title}`}>{label}</span>
      <input {...props} className={`w-full rounded-lg px-3 py-2 text-sm ${T.input}`} />
    </label>
  );
};

const Note = ({ children }) => {
  const { T } = useT();
  return <p className={`text-sm italic ${T.muted}`}>{children}</p>;
};

/* ── Presentational components ── */
const Panel = ({ title, icon: Icon, action, children, className = "" }) => {
  const { T } = useT();
  return (
    <section className={`overflow-hidden rounded-xl border ${T.panel} ${className}`}>
      <header className={`flex items-center justify-between gap-3 border-b px-4 py-3 ${T.line}`}>
        <div className="flex items-center gap-2">
          {Icon && <Icon className={`h-4 w-4 ${T.accent}`} />}
          <h3 className={`text-sm font-semibold ${T.title}`}>{title}</h3>
        </div>
        {action}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
};

const Field = ({ label, value, copyable, mono }) => {
  const { T } = useT();
  return (
    <div className="group">
      <dt className={`text-[11px] font-semibold uppercase tracking-wider ${T.faint}`}>{label}</dt>
      <dd className="mt-1 flex items-center gap-1.5">
        <span className={`text-sm font-medium ${mono ? "font-mono" : ""} ${T.title}`}>{value || "—"}</span>
        {copyable && value && (
          <button
            onClick={() => navigator.clipboard?.writeText(value).then(() => toast.success(`${label} copied`))}
            className={`rounded p-1 opacity-0 group-hover:opacity-100 ${T.iconBtn}`}
          >
            <Copy className="h-3 w-3" />
          </button>
        )}
      </dd>
    </div>
  );
};

const Stat = ({ label, value, hint, icon: Icon, tone = "default" }) => {
  const { T } = useT();
  const toneCls =
    tone === "ok" ? T.ok : tone === "warn" ? T.warn : tone === "accent" ? T.accentSoft : `${T.soft}`;
  return (
    <div className={`rounded-xl border p-4 ${T.panel}`}>
      <div className="flex items-center justify-between">
        <p className={`text-[10px] font-bold uppercase tracking-wider ${T.faint}`}>{label}</p>
        {Icon && (
          <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${toneCls}`}>
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <p className={`mt-2 truncate text-lg font-semibold ${T.title}`}>{value || "—"}</p>
      {hint && <p className={`mt-0.5 truncate text-xs ${T.muted}`}>{hint}</p>}
    </div>
  );
};

// ═════════════════════════════════════════════════════════════
const EmployeePersonalProfileV2 = ({ employeeId: propsEmployeeId, onBack }) => {
  const { T, isDark, toggle } = useT();

  const [employeeId] = useState(() => {
    if (propsEmployeeId) return propsEmployeeId;
    try {
      const userData = localStorage.getItem("user");
      if (userData) {
        const user = JSON.parse(userData);
        return user.employeeId || user.employee_id || user.id;
      }
    } catch (e) {
      console.error("Error reading user from localStorage:", e);
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState("overview");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const editableSections = ["contact", "skills", "emergency", "social", "documents", "achievements"];
  const canEdit = (section) => isEditing && editableSections.includes(section);

  const [newTechSkill, setNewTechSkill] = useState("");
  const [newSoftSkill, setNewSoftSkill] = useState("");
  const [newAchievement, setNewAchievement] = useState({ name: "", issuer: "", issueDate: "", expiryDate: "" });
  const [newSocialLink, setNewSocialLink] = useState({ platform: "", url: "" });

  const API_BASE_URL = config.FULL_API_URL;

  // Base URL for serving static files (photos, banners, documents).
  // Falls back to API origin without the /api suffix.
  const FILE_BASE_URL =
    config.FILE_BASE_URL ||
    config.BASE_URL ||
    API_BASE_URL.replace(/\/api\/?$/, "");

  const resolveFileUrl = (raw) => {
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw)) return raw;
    return `${FILE_BASE_URL}/${String(raw).replace(/^\/+/, "")}`;
  };

  // ── Fetch (unchanged) ────────────────────────────────────
  const fetchEmployeeProfile = async (empId) => {
    try {
      setLoading(true);
      setError(null);

      const profileResponse = await EmployeeProfileService.getProfileSummary(empId);
      if (!profileResponse.success) throw new Error(profileResponse.message || "Failed to load profile");
      const profileData = profileResponse.data?.profile;

      const safeJsonParse = (jsonString) => {
        if (!jsonString) return [];
        try {
          let parsed = JSON.parse(jsonString);
          if (Array.isArray(parsed) && parsed.length === 1 && typeof parsed[0] === "string") {
            parsed = JSON.parse(parsed[0]);
          }
          return Array.isArray(parsed) ? parsed : [];
        } catch { return []; }
      };

      const documents = profileData?.documents_json ? safeJsonParse(profileData.documents_json) : [];
      const resources = profileData?.resources_json ? safeJsonParse(profileData.resources_json) : [];

      let onboardingDetails = {};
      let financialSummary = {};
      let dynamicResources = [];
      let resourcesMessage = "";
      let skillsData = { technical: [], soft: [] };
      let socialLinksData = {};
      let requiredDocumentsData = [];
      let achievementsData = [];

      const [onboardingResult, finResult, resResult, skillsResult, socialResult, docsResult, achResult] =
        await Promise.allSettled([
          fetch(`${API_BASE_URL}/employees/${empId}`).then((r) => r.json()).catch(() => ({ success: false })),
          EmployeeProfileService.getFinancialSummary(empId).catch(() => ({ success: false })),
          EmployeeProfileService.getEmployeeResources(empId).catch(() => ({ success: false })),
          EmployeeProfileService.getEmployeeSkills(empId).catch(() => ({ success: false })),
          EmployeeProfileService.getEmployeeSocialLinks(empId).catch(() => ({ success: false })),
          EmployeeProfileService.getEmployeeRequiredDocuments(empId).catch(() => ({ success: false })),
          EmployeeProfileService.getEmployeeAchievements(empId).catch(() => ({ success: false })),
        ]);

      if (onboardingResult.status === "fulfilled") {
        const j = onboardingResult.value;
        if (j?.success) onboardingDetails = j.data || {};
      }
      if (finResult.status === "fulfilled" && finResult.value?.success && finResult.value?.data) financialSummary = finResult.value.data;
      if (resResult.status === "fulfilled" && resResult.value?.success) {
        dynamicResources = resResult.value.data || [];
        resourcesMessage = resResult.value.message || "";
      }
      if (skillsResult.status === "fulfilled" && skillsResult.value?.success && skillsResult.value?.data) {
        skillsData = {
          technical: Array.isArray(skillsResult.value.data.technical) ? skillsResult.value.data.technical : [],
          soft: Array.isArray(skillsResult.value.data.soft) ? skillsResult.value.data.soft : [],
        };
      } else if (profileData?.skills_json) {
        try {
          const p = JSON.parse(profileData.skills_json);
          skillsData = {
            technical: Array.isArray(p?.technical) ? p.technical : [],
            soft: Array.isArray(p?.soft) ? p.soft : [],
          };
        } catch { skillsData = { technical: [], soft: [] }; }
      }
      if (socialResult.status === "fulfilled" && socialResult.value?.success && socialResult.value?.data) {
        socialLinksData = socialResult.value.data;
      } else if (profileData?.social_links_json) {
        try { socialLinksData = JSON.parse(profileData.social_links_json); } catch { socialLinksData = {}; }
      }
      if (docsResult.status === "fulfilled" && docsResult.value?.success && docsResult.value?.data) {
        requiredDocumentsData = Array.isArray(docsResult.value.data) ? docsResult.value.data : [];
      } else if (profileData?.required_documents_json) {
        try { requiredDocumentsData = JSON.parse(profileData.required_documents_json); } catch { requiredDocumentsData = []; }
      }
      if (achResult.status === "fulfilled" && achResult.value?.success && achResult.value?.data) {
        achievementsData = Array.isArray(achResult.value.data) ? achResult.value.data : [];
      } else if (profileData?.achievements_json) {
        try { achievementsData = JSON.parse(profileData.achievements_json); } catch { achievementsData = []; }
      }

      const dynamicResourcesClean = Array.isArray(dynamicResources)
        ? dynamicResources.filter((r) => r && (r.resource_name || r.name || r.title))
        : [];

      const hasValue = (item) =>
        item && Object.values(item).some(
          (v) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0),
        );
      const profileResourcesClean = toArray(resources).filter(hasValue);
      const onboardingResourcesClean = toArray(onboardingDetails.resources).filter(hasValue);
      const finalFallbackResources = profileResourcesClean.length
        ? profileResourcesClean
        : onboardingResourcesClean.length ? onboardingResourcesClean : [];

      const resourcesSource =
        dynamicResourcesClean.length > 0 ? "employee_dynamic_resources"
        : finalFallbackResources.length ? "profile_resources" : null;

      const onboardingAllowances = Array.isArray(onboardingDetails?.allowances) ? onboardingDetails.allowances : [];

      const transformedEmployee = {
        id: profileData?.id || onboardingDetails.id,
        basicInfo: {
          name:
            profileData?.name ||
            profileData?.full_name ||
            (profileData?.first_name
              ? `${profileData.first_name} ${profileData.last_name || ""}`.trim()
              : null),
          employeeId: profileData?.employee_id,
          email: profileData?.email,
          phone: profileData?.phone,
          personalPhone: profileData?.personal_phone || null,
          profileImage: profileData?.profile_photo || profileData?.profile_image || null,
        },
        professionalInfo: {
          role: profileData?.designation || null,
          department: profileData?.department || null,
          employmentStatus: profileData?.employment_status || profileData?.status || null,
          joiningDate: profileData?.join_date || null,
        },
        profile: {
          bannerImage: profileData?.banner_url,
        },
        personalDetails: {
          emergencyContactPhone: profileData?.emergency_contact_phone,
          address: profileData?.address || onboardingDetails.address || null,
        },
        bankInfo: {
          accountNumber:
            financialSummary?.bank_account?.account_number_masked ||
            (onboardingDetails?.bank_account
              ? `****${(onboardingDetails.bank_account || "").slice(-4)}`
              : null),
          bankName:
            financialSummary?.bank_account?.bank_name ||
            onboardingDetails?.bank_name ||
            null,
          accountType:
            financialSummary?.bank_account?.account_type ||
            onboardingDetails?.account_type ||
            null,
          accountTitle:
            financialSummary?.bank_account?.account_title_name ||
            onboardingDetails?.account_title_name ||
            null,
        },
        financialInfo: {
          baseSalary: financialSummary?.base_salary
            ? Number(financialSummary.base_salary)
            : onboardingDetails?.base_salary
              ? Number(onboardingDetails.base_salary)
              : null,
          totalAllowances: (() => {
            if (financialSummary?.total_allowances !== undefined)
              return Number(financialSummary.total_allowances);
            if (onboardingAllowances.length > 0)
              return onboardingAllowances.reduce(
                (s, a) => s + Number(a.amount || a.allowance_amount || 0),
                0,
              );
            return 0;
          })(),
          allowancesList: (() => {
            if (
              Array.isArray(financialSummary?.allowances) &&
              financialSummary.allowances.length > 0
            ) {
              return financialSummary.allowances.map((a) => ({
                name: a.name || a.allowance_name || "",
                amount: Number(a.amount || a.allowance_amount || 0),
              }));
            }
            return onboardingAllowances.map((a) => ({
              name: a.name || a.allowance_name || "",
              amount: Number(a.amount || a.allowance_amount || 0),
            }));
          })(),
        },
        resources:
          dynamicResourcesClean.length > 0
            ? dynamicResourcesClean.map((r) => ({
                id: r.id,
                resource_name: r.resource_name || r.name || r.title,
                title: r.resource_name || r.name || r.title,
                type: "equipment",
                resource_serial: r.resource_serial || r.serial || null,
                serial: r.resource_serial || r.serial || null,
                created_at: r.created_at || null,
                issuedAt: r.created_at
                  ? new Date(r.created_at).toISOString().split("T")[0]
                  : null,
              }))
            : finalFallbackResources.length
              ? finalFallbackResources
              : [],
        achievements: achievementsData,
        profileCompleteness:
          profileResponse.data?.metadata?.profile_completeness || 0,
        skills: skillsData,
        socialLinks: socialLinksData,
        requiredDocuments: requiredDocumentsData,
      };

      transformedEmployee.resources = toArray(transformedEmployee.resources);
      transformedEmployee.achievements = toArray(transformedEmployee.achievements);
      transformedEmployee.requiredDocuments = toArray(transformedEmployee.requiredDocuments);
      transformedEmployee.socialLinks =
        transformedEmployee.socialLinks && typeof transformedEmployee.socialLinks === "object"
          ? transformedEmployee.socialLinks
          : {};
      transformedEmployee.financialInfo.allowancesList = toArray(
        transformedEmployee.financialInfo.allowancesList,
      );
      transformedEmployee.skills = transformedEmployee.skills || { technical: [], soft: [] };
      transformedEmployee.skills.technical = toArray(transformedEmployee.skills.technical);
      transformedEmployee.skills.soft = toArray(transformedEmployee.skills.soft);

      setEmployee(transformedEmployee);
    } catch (err) {
      console.error("Error fetching employee profile:", err);
      setError(err.message || "Failed to load employee profile");
    } finally {
      setLoading(false);
    }
  };

  const normalizeAchievements = (ach) => ({
    title: ach.title || ach.name || "",
    achievement_type: ach.achievement_type || ach.type || "certification",
    description: ach.description || null,
    issuer_organization: ach.issuer_organization || ach.issuer || null,
    issue_date: ach.issue_date || ach.issueDate || null,
    expiry_date: ach.expiry_date || ach.expiryDate || null,
    credential_url: ach.credential_url || ach.credentialUrl || ach.credential || null,
    attachment_url: ach.attachment_url || ach.attachmentUrl || ach.attachment || null,
    is_verified: typeof ach.is_verified !== "undefined" ? ach.is_verified : 0,
  });

  const handleSaveProfile = async () => {
    try {
      setIsSaving(true);
      setError(null);

      // Only send fields the backend actually persists via updateProfile.
      const profilePayload = {
        emergency_contact_phone: employee.personalDetails?.emergencyContactPhone || null,
        skills_json: {
          technical: employee?.skills?.technical || [],
          soft: employee?.skills?.soft || [],
        },
        documents_json: employee?.documents || [],
        resources_json: employee?.resources || [],
      };

      const onboardingPayload = {};
      if (employee?.basicInfo?.email) onboardingPayload.email = employee.basicInfo.email;
      if (employee?.basicInfo?.phone) onboardingPayload.phone = employee.basicInfo.phone;
      if (employee?.basicInfo?.personalPhone) onboardingPayload.personal_phone = employee.basicInfo.personalPhone;
      if (employee?.personalDetails?.address) onboardingPayload.address = employee.personalDetails.address;

      if (Object.keys(onboardingPayload).length > 0) {
        const res = await fetch(`${API_BASE_URL}/employees/${employee.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
          body: JSON.stringify(onboardingPayload),
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message || "Failed to update onboarding (contact info)");
      }

      const result = await EmployeeProfileService.updateProfile(employee.id, profilePayload);
      if (!result.success) throw new Error(result.message || "Failed to save profile");

      // Social links come from the dedicated social endpoint
      if (employee.socialLinks && Object.keys(employee.socialLinks).length > 0) {
        const filtered = Object.fromEntries(
          Object.entries(employee.socialLinks).filter(([, value]) => {
            if (typeof value === "object" && value !== null && value.url) return true;
            if (typeof value === "string" && value.trim() !== "") return true;
            return false;
          }),
        );
        if (Object.keys(filtered).length > 0) {
          const r = await EmployeeProfileService.updateEmployeeSocialLinks(employee.id, filtered);
          if (!r.success) console.warn("Warning: Social links update may have failed:", r.message);
        }
      }

      if (employee.achievements && Array.isArray(employee.achievements) && employee.achievements.length > 0) {
        const valid = employee.achievements.filter(
          (ach) => ach && (ach.title || ach.name) && (ach.title?.trim() || ach.name?.trim()),
        );
        if (valid.length > 0) {
          const r = await EmployeeProfileService.updateEmployeeAchievements(employee.id, valid.map(normalizeAchievements));
          if (!r.success) console.warn("Warning: Achievements update may have failed:", r.message);
        }
      }

      if (employee.requiredDocuments && Array.isArray(employee.requiredDocuments) && employee.requiredDocuments.length > 0) {
        const valid = employee.requiredDocuments.filter(
          (doc) =>
            doc &&
            ((doc.document_name && doc.document_name.trim()) ||
              (doc.name && doc.name.trim()) ||
              (doc.document_type && doc.document_type.trim())),
        );
        if (valid.length > 0) {
          const r = await EmployeeProfileService.updateEmployeeRequiredDocuments(employee.id, valid);
          if (!r.success) console.warn("Warning: Required documents update may have failed:", r.message);
        }
      }

      setSuccessMessage("Profile saved successfully!");
      setTimeout(() => setSuccessMessage(null), 3000);
      await new Promise((r) => setTimeout(r, 500));
      await fetchEmployeeProfile(employee.id);
      setIsEditing(false);
    } catch (err) {
      console.error("Error saving profile:", err);
      setError(err.message || "Failed to save profile");
    } finally {
      setIsSaving(false);
    }
  };

  const updateEmployeeField = (path, value) => {
    setEmployee((prev) => {
      const next = JSON.parse(JSON.stringify(prev || {}));
      const keys = path.split(".");
      let cur = next;
      keys.forEach((k, i) => {
        if (i === keys.length - 1) cur[k] = value;
        else {
          if (!cur[k]) cur[k] = {};
          cur = cur[k];
        }
      });
      return next;
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const d = new Date(dateString);
    if (isNaN(d)) return dateString;
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  };

  const addTechSkill = () => {
    if (!newTechSkill.trim()) return;
    setEmployee((prev) => ({ ...prev, skills: { technical: [...(prev.skills?.technical || []), newTechSkill.trim()], soft: [...(prev.skills?.soft || [])] } }));
    setNewTechSkill("");
  };
  const removeTechSkill = (index) => {
    setEmployee((prev) => ({ ...prev, skills: { technical: (prev.skills?.technical || []).filter((_, i) => i !== index), soft: [...(prev.skills?.soft || [])] } }));
  };
  const addSoftSkill = () => {
    if (!newSoftSkill.trim()) return;
    setEmployee((prev) => ({ ...prev, skills: { technical: [...(prev.skills?.technical || [])], soft: [...(prev.skills?.soft || []), newSoftSkill.trim()] } }));
    setNewSoftSkill("");
  };
  const removeSoftSkill = (index) => {
    setEmployee((prev) => ({ ...prev, skills: { technical: [...(prev.skills?.technical || [])], soft: (prev.skills?.soft || []).filter((_, i) => i !== index) } }));
  };

  const [bannerFile, setBannerFile] = useState(null);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [profileFile, setProfileFile] = useState(null);
  const [isUploadingProfile, setIsUploadingProfile] = useState(false);
  const [avatarKey, setAvatarKey] = useState(null);
  const [requiredDocFile, setRequiredDocFile] = useState(null);
  const [requiredDocName, setRequiredDocName] = useState("");
  const [isUploadingReqDoc, setIsUploadingReqDoc] = useState(false);

  const handleBannerSelect = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setBannerFile(file);
    updateEmployeeField("profile.bannerImage", URL.createObjectURL(file));
  };
  const uploadBanner = async () => {
    if (!bannerFile || !employee) return;
    try {
      setIsUploadingBanner(true);
      setError(null);
      const result = await EmployeeProfileService.uploadBanner(employee.id, bannerFile);
      if (!result.success) throw new Error(result.message || "Banner upload failed");
      setSuccessMessage("Banner uploaded successfully!");
      setTimeout(() => setSuccessMessage(null), 3000);
      setEmployee((prev) => ({ ...prev, profile: { ...prev.profile, bannerImage: result.data.banner_url } }));
      setBannerFile(null);
    } catch (err) {
      console.error("Error uploading banner:", err);
      setError(err.message || "Failed to upload banner");
    } finally { setIsUploadingBanner(false); }
  };
  const handleProfileSelect = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setProfileFile(file);
    updateEmployeeField("basicInfo.profileImage", URL.createObjectURL(file));
  };
  const uploadProfile = async () => {
    if (!profileFile || !employee) return;
    try {
      setIsUploadingProfile(true);
      setError(null);
      const result = await EmployeeProfileService.uploadProfilePhoto(employee.id, profileFile);
      if (!result.success) throw new Error(result.message || "Profile upload failed");
      setSuccessMessage("Profile photo uploaded successfully!");
      setTimeout(() => setSuccessMessage(null), 3000);
      setAvatarKey(Date.now());
      try { await fetchEmployeeProfile(employee.id); }
      catch { setEmployee((prev) => ({ ...prev, basicInfo: { ...prev.basicInfo, profileImage: result.data.profile_photo_url } })); }
      setAvatarKey(Date.now());
      setProfileFile(null);
    } catch (err) {
      console.error("Error uploading profile photo:", err);
      setError(err.message || "Failed to upload profile photo");
    } finally { setIsUploadingProfile(false); }
  };
  useEffect(() => {
    if (!profileFile && employee && employee.id) {
      const t = setTimeout(() => fetchEmployeeProfile(employee.id), 400);
      return () => clearTimeout(t);
    }
  }, [profileFile]);

  const handleRequiredDocFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setRequiredDocFile(file);
  };
  const uploadRequiredDocument = async () => {
    if (!requiredDocFile || !requiredDocName.trim() || !employee) {
      setError("Please select a document file and enter document name");
      return;
    }
    try {
      setIsUploadingReqDoc(true);
      setError(null);
      const result = await EmployeeProfileService.uploadRequiredDocuments(employee.id, [{
        file: requiredDocFile,
        document_type: requiredDocName.trim(),
        document_name: requiredDocName.trim(),
        name: requiredDocName.trim(),
      }]);
      if (!result.success) throw new Error(result.message || "Required document upload failed");
      setSuccessMessage("Required document uploaded successfully!");
      setTimeout(() => setSuccessMessage(null), 3000);
      await fetchEmployeeProfile(employee.id);
      setRequiredDocFile(null);
      setRequiredDocName("");
    } catch (err) {
      console.error("Error uploading required document:", err);
      setError(err.message || "Required document upload failed");
    } finally { setIsUploadingReqDoc(false); }
  };

  const [resourceType, setResourceType] = useState("");
  const [resourceName, setResourceName] = useState("");
  const [resourceSerial, setResourceSerial] = useState("");
  const [resourceIssuedAt, setResourceIssuedAt] = useState("");
  const [resourceFile, setResourceFile] = useState(null);
  const handleResourceFileChange = (e) => {
    const f = e.target.files && e.target.files[0];
    setResourceFile(f || null);
  };
  const addResource = async () => {
    if (!resourceType || !resourceName) {
      setError("Please provide resource type and name");
      return;
    }
    const newRes = {
      id: Date.now(),
      title: resourceName,
      type: resourceType === "document" ? "document" : resourceType === "equipment" ? "equipment" : "other",
      serial: resourceSerial || null,
      status: resourceType === "equipment" ? "Issued" : null,
      issuedAt: resourceIssuedAt || (resourceType === "equipment" ? new Date().toISOString().split("T")[0] : null),
      url: resourceFile ? URL.createObjectURL(resourceFile) : null,
    };
    setEmployee((prev) => ({ ...prev, resources: [...(prev.resources || []), newRes] }));
    setResourceType(""); setResourceName(""); setResourceSerial(""); setResourceIssuedAt(""); setResourceFile(null);
  };

  const saveAchievements = async (achArray) => {
    const normalized = (achArray || []).map(normalizeAchievements).filter((a) => a.title && a.title.trim());
    try {
      const result = await EmployeeProfileService.updateEmployeeAchievements(employee.id, normalized);
      if (result.success) {
        setSuccessMessage("Achievements updated successfully");
        setTimeout(() => setSuccessMessage(null), 3000);
        try { await fetchEmployeeProfile(employee.id); }
        catch (e) { console.warn("Failed to refresh profile:", e?.message || e); }
      } else console.warn("Backend returned failure:", result.message);
    } catch (err) {
      console.error("Error saving achievements:", err);
      setError(err.message || "Failed to save achievements");
    }
  };
  const addAchievement = async () => {
    const ach = { ...newAchievement };
    if (!ach.name || !ach.name.trim()) return;
    const newAch = {
      title: ach.name.trim(),
      issuer_organization: ach.issuer || null,
      issue_date: ach.issueDate || null,
      expiry_date: ach.expiryDate || null,
      description: ach.description || null,
      is_verified: 0,
    };
    setEmployee((prev) => ({ ...prev, achievements: [...(prev.achievements || []), newAch] }));
    setNewAchievement({ name: "", issuer: "", issueDate: "", expiryDate: "" });
    await saveAchievements([...(employee.achievements || []), newAch]);
  };
  const removeAchievement = async (index) => {
    const updated = (employee.achievements || []).filter((_, i) => i !== index);
    setEmployee((prev) => ({ ...prev, achievements: updated }));
    await saveAchievements(updated);
  };
  const removeSocialLink = async (platform) => {
    const previous = employee.socialLinks;
    const updated = { ...employee.socialLinks };
    delete updated[platform];
    updateEmployeeField("socialLinks", updated);
    try {
      const result = await EmployeeProfileService.updateEmployeeSocialLinks(employee.id, updated);
      if (result.success) {
        setSuccessMessage(`${platform} link removed successfully!`);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else updateEmployeeField("socialLinks", previous);
    } catch (err) {
      console.error("Error removing social link:", err);
      updateEmployeeField("socialLinks", previous);
    }
  };

  useEffect(() => {
    if (employeeId) fetchEmployeeProfile(employeeId);
    else {
      setError("No employee selected. Please select an employee from the list.");
      setLoading(false);
    }
  }, [employeeId]);

  const centered = (children) => (
    <div className={`flex min-h-screen items-center justify-center p-6 ${T.work}`}>{children}</div>
  );

  if (loading && !employee) return centered(
    <div className="text-center">
      <div className={`mx-auto h-9 w-9 animate-spin rounded-full border-2 border-current border-t-transparent ${T.accent}`} />
      <p className={`mt-4 text-sm font-medium ${T.muted}`}>Loading profile…</p>
    </div>,
  );
  if (error && !employee) return centered(
    <div className={`max-w-md rounded-2xl p-8 text-center ${T.panel}`}>
      <AlertCircle className="mx-auto mb-4 h-10 w-10 text-rose-500" />
      <h3 className={`mb-1 text-base font-semibold ${T.title}`}>Couldn't load this profile</h3>
      <p className={`mb-6 text-sm ${T.muted}`}>{error}</p>
      <div className="flex gap-3">
        {onBack && <button onClick={onBack} className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold ${T.ghost}`}>Go back</button>}
        <button onClick={() => (employeeId ? fetchEmployeeProfile(employeeId) : window.location.reload())}
          className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold ${T.accentSolid}`}>Retry</button>
      </div>
    </div>,
  );
  if (!employee) return centered(
    <div className="text-center">
      <User className={`mx-auto mb-4 h-12 w-12 ${T.faint}`} />
      <h3 className={`mb-1 text-base font-semibold ${T.title}`}>Not found</h3>
      <p className={`mb-6 text-sm ${T.muted}`}>Employee profile not found.</p>
      {onBack && <button onClick={onBack} className={`rounded-lg px-5 py-2 text-sm font-semibold ${T.accentSolid}`}>Go back</button>}
    </div>,
  );

  const name = employee?.basicInfo?.name || "Unnamed";
  const initials = (employee?.basicInfo?.name || "U").split(" ").map((n) => n[0]).join("").slice(0, 2);
  const status = employee?.professionalInfo?.employmentStatus || "Unknown";
  const isActive = String(status).toLowerCase() === "active";
  const completeness = Math.max(0, Math.min(100, Number(employee?.profileCompleteness) || 0));
  const links = Object.entries(employee?.socialLinks || {});
  const resourcesArray = toArray(employee?.resources).filter((r) => r && (r.resource_name || r.title || r.name));
  const gross = (Number(employee?.financialInfo?.baseSalary) || 0) + (Number(employee?.financialInfo?.totalAllowances) || 0);

  const avatarSrc = employee?.basicInfo?.profileImage
    ? `${resolveFileUrl(employee.basicInfo.profileImage)}${avatarKey ? `?v=${avatarKey}` : ""}`
    : null;
  const bannerSrc = resolveFileUrl(employee?.profile?.bannerImage);

  const navItems = [
    { key: "overview", label: "Overview", desc: "Contact, emergency & social", icon: Compass },
    { key: "compensation", label: "Compensation", desc: "Salary, allowances & bank", icon: Receipt },
    { key: "skills", label: "Skills", desc: "Technical, soft & achievements", icon: Sparkles },
    { key: "documents", label: "Documents", desc: "Files & assigned resources", icon: Boxes },
  ];
  const activeMeta = navItems.find((n) => n.key === activeTab) || navItems[0];
  const ringCircumference = 2 * Math.PI * 20;

  return (
    <ProtectedModule
      moduleName="profile"
      title="Employee Profile"
      description="Personal and professional information about the employee. Access requires security verification."
    >
      <div className={`min-h-screen ${T.work} ${T.text} antialiased`}>

        {/* ═══════════ TOP APP BAR ═══════════ */}
        <header className={`sticky top-0 z-40 border-b ${T.line} ${T.surface}/95 backdrop-blur`}>
          <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className={`relative flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg text-xs font-bold ${T.accentSoft}`}>
                {avatarSrc ? (
                  <img src={avatarSrc} alt={name} className="h-full w-full object-cover" />
                ) : (initials)}
              </div>
              <div className="min-w-0">
                <p className={`truncate text-sm font-semibold leading-tight ${T.title}`}>{name}</p>
                <p className={`truncate text-[11px] leading-tight ${T.muted}`}>
                  {employee?.professionalInfo?.role || "—"}
                  {employee?.basicInfo?.employeeId ? ` · ${employee.basicInfo.employeeId}` : ""}
                </p>
              </div>
            </div>
            <div className={`mx-1 hidden h-6 w-px sm:block ${isDark ? "bg-slate-800" : "bg-slate-200"}`} />
            <nav className={`hidden items-center gap-1.5 text-xs sm:flex ${T.faint}`}>
              <span>Employees</span>
              <ChevronRight className="h-3 w-3" />
              <span className={`font-medium ${T.muted}`}>{activeMeta.label}</span>
            </nav>
            <div className="flex-1" />
            <div className="flex items-center gap-1.5">
              {onBack && (
                <button onClick={onBack} className={`hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold sm:inline-flex ${T.ghost}`}>
                  <ChevronLeft className="h-3.5 w-3.5" /> Back
                </button>
              )}
              <button onClick={toggle} className={`rounded-lg p-2 ${T.ghost}`} title="Toggle theme">
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button onClick={() => window.print()} className={`hidden rounded-lg p-2 sm:inline-flex ${T.ghost}`} title="Print">
                <Printer className="h-4 w-4" />
              </button>
              {!isEditing ? (
                <button onClick={() => setIsEditing(true)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${T.accentSolid}`}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
              ) : (
                <>
                  <button onClick={() => setIsEditing(false)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${T.ghost}`}>Cancel</button>
                  <button onClick={handleSaveProfile} disabled={isSaving}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">
                    <Save className="h-3.5 w-3.5" /> {isSaving ? "Saving…" : "Save"}
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* ═══════════ BODY: SIDEBAR + DASHBOARD ═══════════ */}
        <div className="mx-auto flex max-w-[1600px] gap-6 px-4 py-6 sm:px-6">

          {/* ─────── SIDEBAR ─────── */}
          <aside className="hidden w-72 flex-shrink-0 lg:block">
            <div className="sticky top-20 space-y-4">
              {/* Profile card */}
              <div className={`overflow-hidden rounded-xl border ${T.panel}`}>
                <div className={`relative h-24 ${T.coverBg}`}
                  style={bannerSrc ? {
                    backgroundImage: `url(${bannerSrc})`,
                    backgroundSize: "cover", backgroundPosition: "center",
                  } : {}}>
                  {isEditing && (
                    <label className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-black/40 text-white backdrop-blur hover:bg-black/60">
                      <input type="file" accept="image/*" className="hidden" onChange={handleBannerSelect} />
                      <Camera className="h-3.5 w-3.5" />
                    </label>
                  )}
                </div>
                <div className="px-4 pb-4">
                  <div className="relative -mt-8 mb-2 flex items-end justify-between">
                    <div className={`relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border-4 text-lg font-bold shadow-sm ${isDark ? "border-slate-900" : "border-white"} ${T.accentSoft}`}>
                      {avatarSrc ? (
                        <img src={avatarSrc} alt={name}
                          className="h-full w-full cursor-pointer object-cover"
                          onClick={() => document.getElementById("profile-upload")?.click()} />
                      ) : (initials)}
                      <label className={`absolute bottom-0 right-0 flex h-5 w-5 cursor-pointer items-center justify-center rounded-md shadow ${T.accentSolid}`}>
                        <input id="profile-upload" type="file" accept="image/*" className="hidden" onChange={handleProfileSelect} />
                        <Camera className="h-2.5 w-2.5" />
                      </label>
                    </div>
                    <span className={`mb-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${isActive ? T.ok : T.warn}`}>{status}</span>
                  </div>
                  <h2 className={`truncate text-base font-semibold ${T.title}`}>{name}</h2>
                  <p className={`truncate text-xs ${T.muted}`}>{employee?.professionalInfo?.role || "—"}</p>
                </div>
              </div>

              {/* Pending uploads */}
              {(profileFile || bannerFile) && (
                <div className={`rounded-xl border p-3 ${T.soft}`}>
                  <p className={`mb-2 text-[10px] font-bold uppercase tracking-wider ${T.faint}`}>Pending uploads</p>
                  <div className="space-y-2">
                    {profileFile && (
                      <div className="flex items-center gap-1.5">
                        <span className={`flex-1 truncate text-xs ${T.muted}`}>New photo</span>
                        <button onClick={uploadProfile} disabled={isUploadingProfile}
                          className="rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-50">
                          {isUploadingProfile ? "…" : "Apply"}
                        </button>
                        <button onClick={() => { setProfileFile(null); fetchEmployeeProfile(employee.id); }} className={`rounded-md p-1 ${T.dangerBtn}`}>
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                    {bannerFile && (
                      <div className="flex items-center gap-1.5">
                        <span className={`flex-1 truncate text-xs ${T.muted}`}>New cover</span>
                        <button onClick={uploadBanner} disabled={isUploadingBanner}
                          className="rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-50">
                          {isUploadingBanner ? "…" : "Apply"}
                        </button>
                        <button onClick={() => { setBannerFile(null); updateEmployeeField("profile.bannerImage", null); }} className={`rounded-md p-1 ${T.dangerBtn}`}>
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Navigation */}
              <nav className={`overflow-hidden rounded-xl border ${T.panel}`}>
                <p className={`border-b px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider ${T.line} ${T.faint}`}>Sections</p>
                <ul>
                  {navItems.map(({ key, label, desc, icon: Icon }) => {
                    const active = activeTab === key;
                    return (
                      <li key={key} className={`border-b last:border-b-0 ${T.hairline}`}>
                        <button onClick={() => setActiveTab(key)}
                          className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${active ? T.rowHover : ""}`}>
                          <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${active ? T.accentSoft : T.soft}`}>
                            <Icon className={`h-4 w-4 ${active ? T.accent : T.muted}`} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm font-semibold ${active ? T.title : T.text}`}>{label}</span>
                            <span className={`block truncate text-[11px] ${T.faint}`}>{desc}</span>
                          </span>
                          {active && <ChevronRight className={`h-3.5 w-3.5 flex-shrink-0 ${T.accent}`} />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {/* Completeness */}
              <div className={`rounded-xl border p-4 ${T.panel}`}>
                <p className={`mb-3 text-[10px] font-bold uppercase tracking-wider ${T.faint}`}>Profile completeness</p>
                <div className="flex items-center gap-3">
                  <div className="relative h-14 w-14 flex-shrink-0">
                    <svg viewBox="0 0 48 48" className="h-full w-full -rotate-90">
                      <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" stroke={T.ringTrack} />
                      <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" stroke={T.ringFill}
                        strokeDasharray={`${(completeness / 100) * ringCircumference} ${ringCircumference}`}
                        strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className={`text-xs font-bold ${T.title}`}>{completeness}%</span>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${T.title}`}>
                      {completeness >= 90 ? "Excellent" : completeness >= 70 ? "Looking good" : completeness >= 40 ? "Getting there" : "Needs work"}
                    </p>
                    <p className={`mt-0.5 text-[11px] leading-snug ${T.muted}`}>Add more details to boost it</p>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* ─────── MAIN DASHBOARD ─────── */}
          <main className="min-w-0 flex-1">
            {/* Mobile tab strip */}
            <div className={`mb-5 flex gap-1 overflow-x-auto rounded-xl border p-1.5 lg:hidden ${T.panel}`}>
              {navItems.map(({ key, label, icon: Icon }) => {
                const active = activeTab === key;
                return (
                  <button key={key} onClick={() => setActiveTab(key)}
                    className={`flex flex-shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      active ? T.accentSoft : `${T.muted} hover:${T.rowHover}`
                    }`}>
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </button>
                );
              })}
            </div>

            {/* Page heading */}
            <div className="mb-5">
              <h1 className={`text-2xl font-bold tracking-tight ${T.title}`}>{activeMeta.label}</h1>
              <p className={`mt-0.5 text-sm ${T.muted}`}>{activeMeta.desc}</p>
            </div>

            {/* Notices */}
            {(error || successMessage || isEditing) && (
              <div className="mb-5 space-y-2">
                {error && (
                  <div className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm ${T.bad}`}>
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    <p className="flex-1">{error}</p>
                    <button onClick={() => setError(null)} className="opacity-70 hover:opacity-100"><X className="h-4 w-4" /></button>
                  </div>
                )}
                {successMessage && (
                  <div className={`flex items-center gap-2.5 rounded-xl border p-3 text-sm ${T.good}`}>
                    <CheckCircle className="h-4 w-4 flex-shrink-0" /> {successMessage}
                  </div>
                )}
                {isEditing && (
                  <div className={`flex items-start gap-2.5 rounded-xl p-3 text-sm ${T.accentSoft}`}>
                    <Pencil className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    <p>Editing mode — update the panels below, then hit Save in the top bar.</p>
                  </div>
                )}
              </div>
            )}

            {/* ═══════ OVERVIEW ═══════ */}
            {activeTab === "overview" && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Stat label="Employee ID" value={employee?.basicInfo?.employeeId} icon={IdCard} />
                  <Stat label="Department" value={employee?.professionalInfo?.department} icon={Building2} />
                  <Stat label="Joined" value={formatDate(employee?.professionalInfo?.joiningDate)} icon={CalendarDays} />
                  <Stat label="Status" value={status} icon={BadgeCheck} tone={isActive ? "ok" : "warn"} />
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <Panel title="Contact information" icon={Mail}
                    action={canEdit("contact") && (
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${T.accentSoft}`}>Editing</span>
                    )}>
                    {!canEdit("contact") ? (
                      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                        <Field label="Work email" value={employee?.basicInfo?.email} copyable />
                        <Field label="Work phone" value={employee?.basicInfo?.phone} copyable />
                        <Field label="Personal phone" value={employee?.basicInfo?.personalPhone} copyable />
                        <Field label="Address" value={employee?.personalDetails?.address} />
                      </dl>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Input label="Work email" value={employee?.basicInfo?.email || ""} onChange={(e) => updateEmployeeField("basicInfo.email", e.target.value)} />
                        <Input label="Work phone" value={employee?.basicInfo?.phone || ""} onChange={(e) => updateEmployeeField("basicInfo.phone", e.target.value)} />
                        <Input label="Personal phone" value={employee?.basicInfo?.personalPhone || ""} onChange={(e) => updateEmployeeField("basicInfo.personalPhone", e.target.value)} />
                        <Input label="Address" value={employee?.personalDetails?.address || ""} onChange={(e) => updateEmployeeField("personalDetails.address", e.target.value)} />
                      </div>
                    )}
                  </Panel>

                  <Panel title="Emergency contact" icon={Heart}
                    action={canEdit("emergency") && (
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${T.accentSoft}`}>Editing</span>
                    )}>
                    {canEdit("emergency") ? (
                      <div className="max-w-sm">
                        <Input label="Phone" value={employee?.personalDetails?.emergencyContactPhone || ""}
                          onChange={(e) => updateEmployeeField("personalDetails.emergencyContactPhone", e.target.value)} />
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${T.warn}`}>
                          <Phone className="h-4 w-4" />
                        </span>
                        <div>
                          <p className={`text-lg font-semibold tabular-nums ${T.title}`}>
                            {employee?.personalDetails?.emergencyContactPhone || "—"}
                          </p>
                          <p className={`text-[11px] ${T.faint}`}>In case of emergency</p>
                        </div>
                      </div>
                    )}
                  </Panel>
                </div>

                <Panel title="Social links" icon={Globe}
                  action={canEdit("social") && (
                    <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${T.accentSoft}`}>Editing</span>
                  )}>
                  {!canEdit("social") ? (
                    links.some(([, d]) => (typeof d === "string" ? d : d?.url || "").trim()) ? (
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {links.map(([platform, data]) => {
                          const url = typeof data === "string" ? data : data?.url || "";
                          if (!url || !url.trim()) return null;
                          const finalUrl = url.startsWith("http") ? url : `https://${url}`;
                          return (
                            <li key={platform}>
                              <a href={finalUrl} target="_blank" rel="noopener noreferrer"
                                className={`group flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${T.line} ${T.rowHover}`}>
                                <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${T.accentSoft}`}>
                                  <LinkIcon className="h-3.5 w-3.5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className={`block text-sm font-medium capitalize ${T.title}`}>{platform}</span>
                                  <span className={`block truncate text-[11px] ${T.muted}`}>{url}</span>
                                </span>
                                <ArrowUpRight className={`h-3.5 w-3.5 flex-shrink-0 ${T.faint} opacity-0 group-hover:opacity-100`} />
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    ) : <Note>No social links added yet.</Note>
                  ) : (
                    <div className="space-y-3">
                      {links.length > 0 && (
                        <ul className="space-y-2">
                          {links.map(([platform, data]) => {
                            const url = typeof data === "string" ? data : data?.url || "";
                            return (
                              <li key={platform} className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${T.line}`}>
                                <LinkIcon className={`h-4 w-4 flex-shrink-0 ${T.accent}`} />
                                <div className="min-w-0 flex-1">
                                  <p className={`text-sm font-medium capitalize ${T.title}`}>{platform}</p>
                                  <p className={`truncate text-xs ${T.muted}`}>{url}</p>
                                </div>
                                <button onClick={() => removeSocialLink(platform)} className={`rounded-md px-2 py-1 text-xs font-semibold ${T.dangerBtn}`}>Remove</button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
                        <label className="block">
                          <span className={`mb-1.5 block text-xs font-semibold ${T.title}`}>Platform</span>
                          <input type="text" placeholder="LinkedIn" value={newSocialLink?.platform || ""}
                            onChange={(e) => setNewSocialLink({ ...newSocialLink, platform: e.target.value.toLowerCase().trim() })}
                            className={`w-full rounded-lg px-3 py-2 text-sm ${T.input}`} />
                        </label>
                        <label className="block">
                          <span className={`mb-1.5 block text-xs font-semibold ${T.title}`}>URL</span>
                          <input type="url" placeholder="https://…" value={newSocialLink?.url || ""}
                            onChange={(e) => setNewSocialLink({ ...newSocialLink, url: e.target.value.trim() })}
                            className={`w-full rounded-lg px-3 py-2 text-sm ${T.input}`} />
                        </label>
                        <button
                          onClick={() => {
                            if (!newSocialLink?.platform || !newSocialLink?.url) return toast.error("Platform and URL required");
                            const updated = { ...employee.socialLinks };
                            updated[newSocialLink.platform] = { url: newSocialLink.url };
                            updateEmployeeField("socialLinks", updated);
                            setNewSocialLink({ platform: "", url: "" });
                          }}
                          className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${T.accentSolid}`}>
                          <Plus className="h-4 w-4" /> Add
                        </button>
                      </div>
                    </div>
                  )}
                </Panel>
              </div>
            )}

            {/* ═══════ COMPENSATION ═══════ */}
            {activeTab === "compensation" && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Stat label="Base salary" value={`${(Number(employee?.financialInfo?.baseSalary) || 0).toLocaleString()} PKR`} hint="per month" icon={Wallet} tone="accent" />
                  <Stat label="Total allowances" value={`${(Number(employee?.financialInfo?.totalAllowances) || 0).toLocaleString()} PKR`} hint="per month" icon={DollarSign} tone="ok" />
                  <Stat label="Gross (est.)" value={`${gross.toLocaleString()} PKR`} hint="base + allowances" icon={CreditCard} tone="ok" />
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <Panel title="Allowances" icon={Layers}
                    action={<span className={`text-xs ${T.faint}`}>{toArray(employee?.financialInfo?.allowancesList).length} items</span>}>
                    <ul className={`divide-y ${T.divider}`}>
                      {toArray(employee?.financialInfo?.allowancesList).length === 0 && (
                        <li className={`py-3 text-sm italic ${T.muted}`}>No allowances on record.</li>
                      )}
                      {toArray(employee?.financialInfo?.allowancesList).map((a, i) => (
                        <li key={`alw-${i}`} className="flex items-center justify-between py-2.5">
                          <span className={`text-sm ${T.text}`}>{a?.name || "—"}</span>
                          <span className={`text-sm font-semibold tabular-nums ${T.title}`}>
                            {(Number(a?.amount) || 0).toLocaleString()} PKR
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Panel>

                  <Panel title="Bank account" icon={Building2}
                    action={<span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${T.warn}`}>Masked</span>}>
                    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field label="Account number" value={`•••• ${(employee?.bankInfo?.accountNumber || "").slice(-4) || "••••"}`} mono />
                      <Field label="Bank" value={employee?.bankInfo?.bankName} />
                      <Field label="Account title" value={employee?.bankInfo?.accountTitle} />
                      <Field label="Account type" value={employee?.bankInfo?.accountType} />
                    </dl>
                  </Panel>
                </div>
              </div>
            )}

            {/* ═══════ SKILLS ═══════ */}
            {activeTab === "skills" && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Stat label="Technical skills" value={toArray(employee?.skills?.technical).length} icon={Zap} tone="accent" />
                  <Stat label="Soft skills" value={toArray(employee?.skills?.soft).length} icon={Heart} tone="accent" />
                  <Stat label="Achievements" value={toArray(employee?.achievements).length} icon={Award} tone="ok" />
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <Panel title="Skills" icon={Sparkles}
                    action={canEdit("skills") && (
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${T.accentSoft}`}>Editing</span>
                    )}>
                    <div className="space-y-5">
                      {[
                        { label: "Technical", list: employee?.skills?.technical, chip: T.accentSoft, val: newTechSkill, setVal: setNewTechSkill, add: addTechSkill, remove: removeTechSkill, ph: "Add technical skill" },
                        { label: "Soft", list: employee?.skills?.soft, chip: T.violet, val: newSoftSkill, setVal: setNewSoftSkill, add: addSoftSkill, remove: removeSoftSkill, ph: "Add soft skill" },
                      ].map(({ label, list, chip, val, setVal, add, remove, ph }) => (
                        <div key={label}>
                          <h4 className={`mb-2 text-[10px] font-bold uppercase tracking-wider ${T.faint}`}>{label}</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {toArray(list).length === 0 && <Note>None added yet.</Note>}
                            {toArray(list).map((skill, i) => (
                              <span key={`${label}-${i}-${skill}`} className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-medium ${chip}`}>
                                {skill}
                                {canEdit("skills") && (
                                  <button onClick={() => remove(i)} className="opacity-70 hover:opacity-100">
                                    <X className="h-3 w-3" />
                                  </button>
                                )}
                              </span>
                            ))}
                          </div>
                          {canEdit("skills") && (
                            <div className="mt-3 flex gap-2">
                              <input type="text" value={val} onChange={(e) => setVal(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
                                placeholder={ph} className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-sm ${T.input}`} />
                              <button onClick={add} className={`rounded-lg px-3 py-2 text-sm font-semibold ${T.accentSolid}`}>Add</button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </Panel>

                  <Panel title="Achievements" icon={Award}
                    action={canEdit("achievements") && (
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${T.accentSoft}`}>Editing</span>
                    )}>
                    <ul className={`divide-y ${T.divider}`}>
                      {employee?.achievements && employee.achievements.length > 0 ? (
                        employee.achievements.map((ach, i) => (
                          <li key={`ach-${i}`} className="group flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                            <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${T.accentSoft}`}>
                              <Award className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className={`text-sm font-semibold ${T.title}`}>{ach?.title || ach?.name || "—"}</h4>
                                {canEdit("achievements") && (
                                  <button onClick={() => removeAchievement(i)} className={`rounded p-1 opacity-0 group-hover:opacity-100 ${T.dangerBtn}`}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                              <p className={`text-xs ${T.muted}`}>
                                {ach?.achievement_type && <span className="capitalize">{ach.achievement_type}</span>}
                                {ach?.achievement_type && (ach?.issuer_organization || ach?.issuer) && " • "}
                                {ach?.issuer_organization || ach?.issuer || ""}
                              </p>
                              <p className={`mt-1 text-[11px] ${T.faint}`}>
                                {ach?.issue_date ? `Issued ${new Date(ach.issue_date).toLocaleDateString()}` : "No issue date"}
                                {ach?.expiry_date && ` • Expires ${new Date(ach.expiry_date).toLocaleDateString()}`}
                              </p>
                              {ach?.credential_url && (
                                <a href={ach.credential_url} target="_blank" rel="noopener noreferrer"
                                  className={`mt-1.5 inline-flex items-center gap-1 text-xs font-semibold ${T.accent}`}>
                                  View credential <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </li>
                        ))
                      ) : (
                        <li className="py-2"><Note>No achievements yet.</Note></li>
                      )}
                    </ul>
                    {canEdit("achievements") && (
                      <div className={`mt-4 rounded-lg border p-3 ${T.line}`}>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Input label="Title" value={newAchievement.name} onChange={(e) => setNewAchievement((p) => ({ ...p, name: e.target.value }))} />
                          <Input label="Issuer" value={newAchievement.issuer} onChange={(e) => setNewAchievement((p) => ({ ...p, issuer: e.target.value }))} />
                          <Input label="Issue date" type="date" value={newAchievement.issueDate} onChange={(e) => setNewAchievement((p) => ({ ...p, issueDate: e.target.value }))} />
                          <Input label="Expiry date" type="date" value={newAchievement.expiryDate} onChange={(e) => setNewAchievement((p) => ({ ...p, expiryDate: e.target.value }))} />
                        </div>
                        <button onClick={addAchievement} className={`mt-3 flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold ${T.accentSolid}`}>
                          <Plus className="h-4 w-4" /> Add achievement
                        </button>
                      </div>
                    )}
                  </Panel>
                </div>
              </div>
            )}

            {/* ═══════ DOCUMENTS ═══════ */}
            {activeTab === "documents" && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Stat label="Required documents" value={Array.isArray(employee?.requiredDocuments) ? employee.requiredDocuments.length : 0} icon={FileText} tone="accent" />
                  <Stat label="Resources" value={resourcesArray.length} icon={Boxes} tone="ok" />
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <Panel title="Required documents" icon={FileText}
                    action={<span className={`text-xs ${T.faint}`}>
                      {Array.isArray(employee?.requiredDocuments) ? employee.requiredDocuments.length : 0} files
                    </span>}>
                    {canEdit("documents") && (
                      <div className={`mb-4 rounded-lg border p-3 ${T.line}`}>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Input label="Document name" value={requiredDocName} onChange={(e) => setRequiredDocName(e.target.value)} placeholder="e.g. CNIC copy" />
                          <label className="block">
                            <span className={`mb-1.5 block text-xs font-semibold ${T.title}`}>File</span>
                            <input type="file" onChange={handleRequiredDocFileChange} className={`w-full rounded-lg px-3 py-1.5 text-sm ${T.input}`} />
                          </label>
                        </div>
                        <div className="mt-3 flex items-center gap-3">
                          <button onClick={uploadRequiredDocument} disabled={isUploadingReqDoc}
                            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${T.accentSolid}`}>
                            <Upload className="h-4 w-4" /> {isUploadingReqDoc ? "Uploading…" : "Upload"}
                          </button>
                          {requiredDocFile && <span className={`truncate text-xs ${T.muted}`}>{requiredDocFile.name}</span>}
                        </div>
                      </div>
                    )}
                    <ul className={`divide-y ${T.divider}`}>
                      {Array.isArray(employee?.requiredDocuments) && employee.requiredDocuments.length > 0 ? (
                        employee.requiredDocuments.map((doc, idx) => (
                          <li key={doc.id || idx} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                            <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${T.soft}`}>
                              <FileText className={`h-4 w-4 ${T.muted}`} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className={`truncate text-sm font-medium ${T.title}`}>{doc.document_name || doc.document_type}</p>
                              <p className={`text-[11px] ${T.okText}`}>
                                Uploaded {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : ""}
                              </p>
                            </div>
                            <a href={resolveFileUrl(doc.document_url)} target="_blank" rel="noreferrer"
                              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${T.ghost}`}>
                              Open <ArrowUpRight className="h-3 w-3" />
                            </a>
                          </li>
                        ))
                      ) : (
                        <li className="py-2"><Note>No documents uploaded yet.</Note></li>
                      )}
                    </ul>
                  </Panel>

                  <Panel title="Resources" icon={Boxes}
                    action={<span className={`text-xs ${T.faint}`}>{resourcesArray.length} items</span>}>
                    {canEdit("resources") && (
                      <div className={`mb-4 space-y-2 rounded-lg border p-3 ${T.line}`}>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <select value={resourceType} onChange={(e) => setResourceType(e.target.value)} className={`rounded-lg px-3 py-2 text-sm ${T.input}`}>
                            <option value="">Select type</option>
                            <option value="document">Document</option>
                            <option value="equipment">Equipment</option>
                            <option value="other">Other</option>
                          </select>
                          <input type="text" value={resourceName} onChange={(e) => setResourceName(e.target.value)} placeholder="Name" className={`rounded-lg px-3 py-2 text-sm ${T.input}`} />
                          {resourceType === "equipment" && (
                            <input type="text" value={resourceSerial} onChange={(e) => setResourceSerial(e.target.value)} placeholder="Serial" className={`rounded-lg px-3 py-2 text-sm ${T.input}`} />
                          )}
                          {resourceType === "document" && (
                            <input type="file" onChange={handleResourceFileChange} className={`rounded-lg px-3 py-1.5 text-sm ${T.input}`} />
                          )}
                          <input type="date" value={resourceIssuedAt} onChange={(e) => setResourceIssuedAt(e.target.value)} className={`rounded-lg px-3 py-2 text-sm ${T.input}`} />
                        </div>
                        <button onClick={addResource} className={`rounded-lg px-4 py-2 text-sm font-semibold ${T.accentSolid}`}>Add resource</button>
                      </div>
                    )}
                    <ul className={`divide-y ${T.divider}`}>
                      {resourcesArray.length > 0 ? (
                        resourcesArray.map((r, idx) => (
                          <li key={r.id || `res-${idx}`} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                            <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${T.soft}`}>
                              <Briefcase className={`h-4 w-4 ${T.muted}`} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className={`truncate text-sm font-medium ${T.title}`}>{r.resource_name || r.title || r.name || "—"}</p>
                              <p className={`text-[11px] ${T.muted}`}>
                                Serial <span className="font-mono">{r.resource_serial || r.serial || "—"}</span>
                              </p>
                            </div>
                          </li>
                        ))
                      ) : (
                        <li className="py-2"><Note>No resources.</Note></li>
                      )}
                    </ul>
                  </Panel>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </ProtectedModule>
  );
};

export default EmployeePersonalProfileV2;