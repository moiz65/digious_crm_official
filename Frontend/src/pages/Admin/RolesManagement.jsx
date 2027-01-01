// pages/SuperAdmin/RolesManagement.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Shield, Plus, Edit, Trash2, X, Save, ChevronDown, ChevronRight,
  Users, Key, Loader2, Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { endpoints } from '../../config/api';
import SettingsLayout from '../../components/SettingsLayout';
import UserRoleAssignmentPanel from '../../components/UserRoleAssignmentPanel';
import { confirmDialog } from '../../utils/confirm';
import { useTheme, tokens } from '../../utils/theme';

const pageExt = {
  light: {
    line: 'border-[#DCE7F3]',
    soft: 'bg-[#F5F9FE]',
    hover: 'hover:bg-[#F5F9FE]',
    input: 'bg-white border-[#CBDAEA] text-[#10243C] placeholder:text-slate-400 focus:border-[#1670C9] focus:ring-[#1670C9]/20',
    badge: 'bg-[#E8F1FB] text-[#1670C9]',
    superBadge: 'bg-violet-100 text-violet-700',
    on: 'bg-emerald-50 text-emerald-700',
    off: 'bg-slate-100 text-slate-600',
    danger: 'text-rose-600 hover:bg-rose-50',
    check: 'accent-[#1670C9]',
    picked: 'bg-[#E8F1FB] ring-1 ring-inset ring-[#1670C9]/40 text-[#0F4F91]',
    pickedRow: 'bg-[#E8F1FB] shadow-[inset_4px_0_0_#1670C9]',
  },
  dark: {
    line: 'border-white/[0.08]',
    soft: 'bg-white/[0.03]',
    hover: 'hover:bg-white/[0.05]',
    input: 'bg-[#11151D] border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-sky-400/20',
    badge: 'bg-sky-400/10 text-sky-300',
    superBadge: 'bg-violet-400/15 text-violet-300',
    on: 'bg-emerald-400/10 text-emerald-300',
    off: 'bg-white/10 text-slate-300',
    danger: 'text-rose-300 hover:bg-rose-500/10',
    check: 'accent-sky-400',
    picked: 'bg-sky-400/15 ring-1 ring-inset ring-sky-400/50 text-sky-100',
    pickedRow: 'bg-sky-400/10 shadow-[inset_4px_0_0_#38BDF8]',
  },
};

const emptyForm = { name: '', description: '', permissions: [] };

const request = async (url, options = {}) => {
  const token = localStorage.getItem('token') || localStorage.getItem('authToken') || '';
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
};

const actionLabel = (perm) => {
  const text = String(perm.action || perm.name || `Permission ${perm.id}`).replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/* ------------------------------------------------------------------ */
/* Create / edit dialog (bottom sheet on phones)                       */
/* ------------------------------------------------------------------ */

const RoleDialog = ({ role, permissions, onClose, onSaved, t, ui }) => {
  const [form, setForm] = useState(
    role ? { name: role.name, description: role.description || '', permissions: [] } : emptyForm,
  );
  // When editing, Save stays locked until the role's permissions have arrived
  const [status, setStatus] = useState(role ? 'loading' : 'ready');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [query, setQuery] = useState('');
  // Modules the role already had when opened stay on top; not re-sorted while ticking, so rows don't jump.
  const [pinned, setPinned] = useState([]);

  const roleId = role?.id;

  useEffect(() => {
    if (!roleId) return undefined;
    let cancelled = false;
    setStatus('loading');
    request(endpoints.roles.rolePermissions(roleId))
      .then((data) => {
        if (cancelled) return;
        const assigned = data.data.filter((p) => p.is_assigned).map((p) => p.id);
        setForm((prev) => ({ ...prev, permissions: assigned }));
        const held = [...new Set(data.data.filter((p) => p.is_assigned).map((p) => p.module || p.group_name || 'General'))];
        setPinned(held);
        // Partly selected modules open by themselves, so the ticks are visible straight away
        setExpanded(Object.fromEntries(held.map((name) => [
          name,
          data.data.some((p) => (p.module || p.group_name || 'General') === name && !p.is_assigned),
        ])));
        setStatus('ready');
      })
      .catch((error) => {
        console.error('Error fetching role permissions:', error);
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [roleId, attempt]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  // Add the ids when `on` is true, remove them when false
  const setPermissionIds = (ids, on) =>
    setForm((prev) => {
      const next = new Set(prev.permissions);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return { ...prev, permissions: [...next] };
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || status !== 'ready') return;
    if (!form.name.trim()) {
      toast.error('Role name is required');
      return;
    }
    setSaving(true);
    try {
      await request(role ? endpoints.roles.byId(role.id) : endpoints.roles.base, {
        method: role ? 'PUT' : 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description,
          permissions: form.permissions,
        }),
      });
      toast.success(role ? 'Role updated!' : 'Role created!');
      onSaved();
    } catch (error) {
      console.error('Error saving role:', error);
      toast.error(error.message || 'Failed to save role');
      setSaving(false);
    }
  };

  const q = query.trim().toLowerCase();
  const modules = Object.entries(permissions)
    .map(([module, list]) => [
      module,
      !q || module.toLowerCase().includes(q) ? list : list.filter((p) => actionLabel(p).toLowerCase().includes(q)),
    ])
    .filter(([, list]) => list.length > 0)
    .sort(([a], [b]) => pinned.includes(b) - pinned.includes(a));

  // One chip per fully selected module, otherwise one per permission
  const chips = Object.entries(permissions).flatMap(([module, list]) => {
    const chosen = list.filter((p) => form.permissions.includes(p.id));
    if (chosen.length && chosen.length === list.length) {
      return [{ key: module, label: `${module}: all`, ids: list.map((p) => p.id) }];
    }
    return chosen.map((p) => ({ key: p.id, label: `${module}: ${actionLabel(p)}`, ids: [p.id] }));
  });

  const inputClass = `h-11 w-full rounded-xl border px-3 text-sm outline-none focus:ring-2 ${ui.input}`;
  const labelClass = `mb-1.5 block text-sm font-semibold ${t.text}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={role ? 'Edit role' : 'Create role'}
    >
      <form
        onSubmit={handleSubmit}
        className={`flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl ${t.card}`}
      >
        <div className={`flex items-center justify-between gap-3 border-b px-5 py-4 sm:px-6 ${ui.line}`}>
          <h2 className={`text-lg ${t.title}`}>{role ? 'Edit role' : 'Create new role'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className={`rounded-lg p-2 ${t.muted} ${ui.hover}`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={labelClass}>Role name <span className="text-rose-500">*</span></span>
              <input
                className={inputClass}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Finance Manager"
                autoFocus
              />
            </label>
            <label className="block">
              <span className={labelClass}>Description</span>
              <input
                className={inputClass}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="What does this role do?"
              />
            </label>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className={`text-sm font-semibold ${t.text}`}>Permissions</span>
              {status === 'ready' && <span className={`text-xs ${t.muted}`}>{form.permissions.length} selected</span>}
            </div>

            {status === 'loading' && (
              <div className={`flex items-center justify-center gap-2 rounded-xl border p-8 text-sm ${ui.line} ${t.muted}`}>
                <Loader2 className="h-5 w-5 animate-spin" /> Loading permissions…
              </div>
            )}

            {status === 'error' && (
              <div className={`rounded-xl border p-6 text-center text-sm ${ui.line} ${t.muted}`}>
                <p>Couldn’t load this role’s permissions, so saving is turned off.</p>
                <button type="button" onClick={() => setAttempt((n) => n + 1)} className={`mt-3 rounded-lg px-4 py-2 font-semibold ${t.iconBtn}`}>
                  Try again
                </button>
              </div>
            )}

            {status === 'ready' && Object.keys(permissions).length === 0 && (
              <div className={`rounded-xl border p-8 text-center ${ui.line}`}>
                <Key className={`mx-auto mb-2 h-8 w-8 ${t.faint}`} />
                <p className={`text-sm ${t.muted}`}>No permissions found</p>
                <p className={`text-xs ${t.faint}`}>Run the permission migration script</p>
              </div>
            )}

            {status === 'ready' && Object.keys(permissions).length > 0 && (
              <>
                {chips.length > 0 && (
                  <ul aria-label="Selected permissions" className="mb-3 flex max-h-28 flex-wrap gap-2 overflow-y-auto">
                    {chips.map((chip) => (
                      <li key={chip.key}>
                        <button
                          type="button"
                          onClick={() => setPermissionIds(chip.ids, false)}
                          aria-label={`Remove ${chip.label}`}
                          className={`flex items-center gap-1.5 rounded-full py-1 pl-3 pr-2 text-xs font-semibold capitalize ${ui.picked}`}
                        >
                          {chip.label}
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="relative mb-3">
                  <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${t.muted}`} />
                  <input
                    className={`${inputClass} !pl-9`}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    // Enter here should not submit the role
                    onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                    placeholder="Search permissions…"
                    aria-label="Search permissions"
                  />
                </div>

                <div className={`overflow-hidden rounded-xl border ${ui.line}`}>
                  {modules.length === 0 && <p className={`p-6 text-center text-sm ${t.muted}`}>No matching permissions</p>}
                  {modules.map(([module, list], index) => {
                    const ids = list.map((p) => p.id);
                    const count = ids.filter((id) => form.permissions.includes(id)).length;
                    const open = q ? true : Boolean(expanded[module]);
                    return (
                      <div key={module} className={`${index > 0 ? 'border-t' : ''} ${ui.line}`}>
                        <div className={`flex items-center gap-3 px-4 ${count ? ui.pickedRow : ui.soft}`}>
                          <input
                            type="checkbox"
                            className={`h-4 w-4 shrink-0 ${ui.check}`}
                            checked={count === ids.length}
                            ref={(el) => {
                              if (el) el.indeterminate = count > 0 && count < ids.length;
                            }}
                            onChange={(e) => setPermissionIds(ids, e.target.checked)}
                            aria-label={`Select all ${module} permissions`}
                          />
                          <button
                            type="button"
                            onClick={() => setExpanded((prev) => ({ ...prev, [module]: !prev[module] }))}
                            aria-expanded={open}
                            className="flex min-w-0 flex-1 items-center justify-between gap-3 py-3 text-left"
                          >
                            <span className={`truncate text-sm font-semibold capitalize ${t.text}`}>{module}</span>
                            <span className={`flex shrink-0 items-center gap-2 text-xs ${t.muted}`}>
                              <span className={count ? `rounded-full px-2 py-0.5 font-bold ${ui.picked}` : ''}>
                                {count === ids.length ? `All ${ids.length}` : `${count}/${ids.length}`}
                              </span>
                              {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                            </span>
                          </button>
                        </div>
                        {open && (
                          <div className="grid grid-cols-1 gap-1 p-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
                            {list.map((perm) => (
                              <label key={perm.id} className={`flex cursor-pointer items-center gap-2 rounded-lg p-2 text-sm ${form.permissions.includes(perm.id) ? `font-semibold ${ui.picked}` : `${ui.hover} ${t.text}`}`}>
                                <input
                                  type="checkbox"
                                  className={`h-4 w-4 shrink-0 ${ui.check}`}
                                  checked={form.permissions.includes(perm.id)}
                                  onChange={(e) => setPermissionIds([perm.id], e.target.checked)}
                                />
                                <span className="min-w-0 break-words">{actionLabel(perm)}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        <div className={`flex gap-3 border-t px-5 py-4 sm:justify-end sm:px-6 ${ui.line}`}>
          <button type="button" onClick={onClose} className={`h-11 flex-1 rounded-xl px-5 text-sm font-semibold sm:flex-none ${t.iconBtn}`}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || status !== 'ready'}
            className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none ${t.endBtn}`}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving…' : role ? 'Update role' : 'Create role'}
          </button>
        </div>
      </form>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const RolesManagement = () => {
  const { theme } = useTheme();
  const t = tokens[theme];
  const ui = pageExt[theme];

  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null); // null | { role: object | null }
  const [deletingId, setDeletingId] = useState(null);
  const [activePane, setActivePane] = useState('roles'); // roles | assign
  const firstLoad = useRef(true);

  const fetchRoles = useCallback(async () => {
    try {
      const data = await request(endpoints.roles.base);
      setRoles(data.data || []);
    } catch (error) {
      console.error('Error fetching roles:', error);
      toast.error(error.message || 'Failed to load roles');
    }
  }, []);

  const fetchPermissions = useCallback(async () => {
    try {
      const data = await request(endpoints.roles.permissions);
      setPermissions(
        data.data.reduce((acc, p) => {
          const moduleName = p.module || p.group_name || 'General';
          (acc[moduleName] = acc[moduleName] || []).push(p);
          return acc;
        }, {}),
      );
    } catch (error) {
      console.error('Error fetching permissions:', error);
      toast.error('Failed to load permissions');
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchRoles(), fetchPermissions()]).finally(() => setLoading(false));
  }, [fetchRoles, fetchPermissions]);

  // User counts can change on the "Assign users" tab, so refresh on the way back
  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    if (activePane === 'roles') fetchRoles();
  }, [activePane, fetchRoles]);

  const closeDialog = useCallback(() => setDialog(null), []);

  const handleSaved = () => {
    closeDialog();
    fetchRoles();
  };

  const handleDelete = async (role) => {
    const users = Number(role.user_count) || 0;
    const warning = users ? ` ${users} ${users === 1 ? 'user has' : 'users have'} this role.` : '';
    if (!(await confirmDialog(`Delete role "${role.name}"?${warning} This cannot be undone.`))) return;
    setDeletingId(role.id);
    try {
      await request(endpoints.roles.byId(role.id), { method: 'DELETE' });
      toast.success('Role deleted!');
      await fetchRoles();
    } catch (error) {
      console.error('Error deleting role:', error);
      toast.error(error.message || 'Failed to delete role');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <SettingsLayout activeTab="user-roles">
        <div className={`flex min-h-[60vh] items-center justify-center gap-3 text-sm ${t.muted}`}>
          <Loader2 className={`h-8 w-8 animate-spin ${t.tones.blue}`} />
          Loading roles & permissions…
        </div>
      </SettingsLayout>
    );
  }

  return (
    <SettingsLayout activeTab="user-roles">
      <div className="w-full space-y-5">
        {/* Tabs + primary action */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className={`flex rounded-xl sm:inline-flex ${t.seg}`} role="tablist">
            {[
              { id: 'roles', label: 'Roles', icon: Shield },
              { id: 'assign', label: 'Assign users', icon: Users },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activePane === id}
                onClick={() => setActivePane(id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition sm:flex-none ${activePane === id ? t.segOn : t.segOff}`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
          {activePane === 'roles' && (
            <button
              type="button"
              onClick={() => setDialog({ role: null })}
              className={`flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold ${t.endBtn}`}
            >
              <Plus className="h-4 w-4" />
              Create role
            </button>
          )}
        </div>

        {activePane === 'assign' ? (
          <UserRoleAssignmentPanel roles={roles} />
        ) : roles.length === 0 ? (
          <div className={`rounded-2xl px-6 py-14 text-center ${t.card}`}>
            <Shield className={`mx-auto mb-3 h-12 w-12 ${t.faint}`} />
            <p className={`font-semibold ${t.text}`}>No roles created yet</p>
            <p className={`text-sm ${t.muted}`}>Click “Create role” to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {roles.map((role) => {
              const isSuper = role.name === 'Super Admin';
              const active = role.is_active === undefined || Boolean(Number(role.is_active));
              return (
                <div key={role.id} className={`flex min-w-0 flex-col rounded-2xl p-5 ${t.card}`}>
                  <div className="flex items-start gap-3">
                    <span className={`shrink-0 rounded-xl p-2.5 ${isSuper ? ui.superBadge : ui.badge}`}>
                      <Shield className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className={`truncate ${t.title}`} title={role.name}>{role.name}</h3>
                      <p className={`text-xs ${t.muted}`}>{role.permission_count || 0} permissions</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${active ? ui.on : ui.off}`}>
                      {active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <p className={`mb-4 mt-3 line-clamp-2 break-words text-sm ${role.description ? t.text : t.faint}`}>
                    {role.description || 'No description'}
                  </p>

                  <div className={`mt-auto flex items-center justify-between gap-2 border-t pt-3 ${ui.line}`}>
                    <span className={`flex items-center gap-1.5 text-xs ${t.muted}`}>
                      <Users className="h-4 w-4" />
                      {role.user_count || 0} assigned
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setDialog({ role })}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${t.tones.blue} ${ui.hover}`}
                      >
                        <Edit className="h-4 w-4" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(role)}
                        disabled={isSuper || deletingId === role.id}
                        title={isSuper ? 'Super Admin cannot be deleted' : 'Delete role'}
                        aria-label={`Delete ${role.name}`}
                        className={`rounded-lg p-2 disabled:cursor-not-allowed disabled:opacity-30 ${ui.danger}`}
                      >
                        {deletingId === role.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {dialog && (
        <RoleDialog
          role={dialog.role}
          permissions={permissions}
          onClose={closeDialog}
          onSaved={handleSaved}
          t={t}
          ui={ui}
        />
      )}
    </SettingsLayout>
  );
};

export default RolesManagement;