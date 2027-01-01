import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, KeyRound, Loader2, RefreshCw, RotateCcw, Save, Search, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { endpoints } from '../config/api';
import { useTheme, tokens } from '../utils/theme';
import ModuleAccessDialog from './ModuleAccessDialog';

const pageExt = {
  light: {
    line: 'border-[#DCE7F3]',
    head: 'bg-[#F5F9FE] text-[#4A6078]',
    input: 'bg-white border-[#CBDAEA] text-[#10243C] placeholder:text-slate-400 focus:border-[#1670C9] focus:ring-[#1670C9]/20',
    avatar: 'bg-[#E8F1FB] text-[#1670C9]',
    chipOn: 'border-[#1670C9] bg-[#E8F1FB] text-[#1263B3]',
    chipOff: 'border-[#CBDAEA] text-[#4A6078] hover:bg-[#F5F9FE]',
    edited: 'bg-[#FFF8EB]/60',
    warning: 'border-[#F8DFA8] bg-[#FFF8EB] text-[#8A4B08]',
  },
  dark: {
    line: 'border-white/[0.08]',
    head: 'bg-white/[0.03] text-slate-400',
    input: 'bg-[#11151D] border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-sky-400/20',
    avatar: 'bg-sky-400/10 text-sky-300',
    chipOn: 'border-sky-400/60 bg-sky-400/15 text-sky-200',
    chipOff: 'border-white/10 text-slate-400 hover:bg-white/[0.05]',
    edited: 'bg-amber-400/[0.06]',
    warning: 'border-amber-400/25 bg-amber-400/10 text-amber-200',
  },
};

// Column widths shared by the header and rows on wide screens
const COLUMNS = 'xl:grid-cols-[minmax(0,1.4fr)_minmax(0,.8fr)_minmax(0,2fr)_10rem]';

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

const parseIds = (value) => String(value || '').split(',').map(Number).filter(Boolean);

const sameIds = (a, b) => a.length === b.length && a.every((id) => b.includes(id));

/**
 * Assign CRM roles (user_roles) to Active employees (user_as_employees).
 * Expects `roles` from parent so we don't double-fetch the catalog.
 */
export default function UserRoleAssignmentPanel({ roles = [] }) {
  const { theme } = useTheme();
  const t = tokens[theme];
  const ui = pageExt[theme];

  const [users, setUsers] = useState([]);
  const [drafts, setDrafts] = useState({}); // userId -> number[], only for unsaved changes
  const [saving, setSaving] = useState({}); // userId -> true
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [accessUser, setAccessUser] = useState(null);
  const closeAccess = useCallback(() => setAccessUser(null), []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const data = await request(endpoints.roles.usersWithRoles);
      setUsers(data.data || []);
    } catch (error) {
      console.error(error);
      setFailed(true);
      toast.error(error.message || 'Failed to load users with roles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.name, u.email, u.employee_id, u.department, u.position, u.role_names].some((value) =>
        String(value ?? '').toLowerCase().includes(q),
      ),
    );
  }, [users, search]);

  const unsavedCount = Object.keys(drafts).length;

  const dropDraft = (userId) =>
    setDrafts(({ [userId]: _removed, ...rest }) => rest);

  const toggleRole = (user, roleId) => {
    const saved = parseIds(user.role_ids);
    setDrafts((prev) => {
      const current = prev[user.id] || saved;
      const next = current.includes(roleId) ? current.filter((id) => id !== roleId) : [...current, roleId];
      const { [user.id]: _previous, ...rest } = prev;
      return sameIds(next, saved) ? rest : { ...rest, [user.id]: next };
    });
  };

  const saveUser = async (user) => {
    const roleIds = drafts[user.id];
    if (!roleIds || saving[user.id]) return;
    setSaving((prev) => ({ ...prev, [user.id]: true }));
    try {
      await request(endpoints.roles.assignUserRoles(user.id), {
        method: 'POST',
        body: JSON.stringify({ roleIds }),
      });
      // Update this row only, so unsaved changes elsewhere stay
      const roleNames = roles.filter((r) => roleIds.includes(Number(r.id))).map((r) => r.name).join(', ');
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role_ids: roleIds.join(','), role_names: roleNames } : u)),
      );
      dropDraft(user.id);
      toast.success(`Roles updated for ${user.name}`);
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Failed to assign roles');
    } finally {
      setSaving(({ [user.id]: _done, ...rest }) => rest);
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center gap-3 rounded-2xl py-16 text-sm ${t.card} ${t.muted}`}>
        <Loader2 className={`h-8 w-8 animate-spin ${t.tones.blue}`} />
        Loading employees…
      </div>
    );
  }

  if (failed) {
    return (
      <div className={`rounded-2xl px-6 py-12 text-center ${t.card}`}>
        <p className={`text-sm ${t.text}`}>Couldn’t load employees.</p>
        <button type="button" onClick={loadUsers} className={`mt-3 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${t.iconBtn}`}>
          <RefreshCw className="h-4 w-4" />
          Try again
        </button>
      </div>
    );
  }

  const label = `mb-1 block text-[11px] font-semibold uppercase tracking-wider xl:hidden ${t.muted}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className={`flex items-center gap-2 text-sm font-semibold ${t.text}`} aria-live="polite">
          <Users className={`h-5 w-5 ${t.tones.blue}`} />
          {users.length} active {users.length === 1 ? 'employee' : 'employees'}
          {unsavedCount > 0 && <span className={t.muted}>• {unsavedCount} unsaved</span>}
        </p>
        <div className="relative w-full sm:w-80">
          <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${t.muted}`} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, dept, role…"
            aria-label="Search employees"
            className={`h-11 w-full rounded-xl border pl-9 pr-3 text-sm outline-none focus:ring-2 ${ui.input}`}
          />
        </div>
      </div>

      {roles.length === 0 && (
        <p className={`rounded-xl border px-4 py-3 text-sm ${ui.warning}`}>
          No roles exist yet. Create a role first, then assign it here.
        </p>
      )}

      <div className={`overflow-hidden rounded-2xl ${t.card}`}>
        {filtered.length === 0 ? (
          <p className={`px-4 py-12 text-center text-sm ${t.muted}`}>
            {users.length === 0 ? 'No active employees found' : 'No employees match your search'}
          </p>
        ) : (
          <>
            <div className={`hidden gap-4 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider xl:grid ${COLUMNS} ${ui.head}`}>
              <span>Employee</span>
              <span>Department</span>
              <span>Roles</span>
              <span className="text-right">Save</span>
            </div>

            {filtered.map((u, index) => {
              const selected = drafts[u.id] || parseIds(u.role_ids);
              const edited = Boolean(drafts[u.id]);
              const busy = Boolean(saving[u.id]);
              return (
                <div
                  key={u.id}
                  className={`grid grid-cols-1 gap-3 p-4 md:grid-cols-2 xl:items-center xl:gap-4 xl:px-5 ${COLUMNS} ${ui.line} ${index > 0 ? 'border-t' : 'xl:border-t'} ${edited ? ui.edited : ''}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${ui.avatar}`}>
                      {String(u.name || '?').charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate text-sm ${t.title}`}>{u.name || 'Unknown'}</p>
                      <p className={`break-all text-xs ${t.muted}`}>
                        {[u.employee_id, u.email].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <span className={label}>Department</span>
                    <p className={`text-sm ${t.text}`}>{u.department || '—'}</p>
                    {u.position && <p className={`text-xs ${t.faint}`}>{u.position}</p>}
                  </div>

                  <fieldset className="min-w-0 md:col-span-2 xl:col-span-1" disabled={busy}>
                    <legend className={label}>Roles</legend>
                    <div className="flex flex-wrap gap-2">
                      {roles.map((role) => {
                        const id = Number(role.id);
                        const checked = selected.includes(id);
                        return (
                          <button
                            key={role.id}
                            type="button"
                            aria-pressed={checked}
                            onClick={() => toggleRole(u, id)}
                            className={`inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition disabled:opacity-60 ${checked ? ui.chipOn : ui.chipOff}`}
                          >
                            {checked && <Check className="h-3.5 w-3.5" />}
                            {role.name}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setAccessUser(u)}
                        className={`inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-full border border-dashed px-3 py-1 text-xs font-semibold ${ui.chipOff}`}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Extra access
                      </button>
                    </div>
                  </fieldset>

                  <div className="flex justify-end gap-2 md:col-span-2 xl:col-span-1">
                    {edited && (
                      <button
                        type="button"
                        onClick={() => dropDraft(u.id)}
                        disabled={busy}
                        title="Undo changes"
                        aria-label={`Undo changes for ${u.name}`}
                        className={`flex h-10 w-10 items-center justify-center rounded-lg disabled:opacity-50 ${t.iconBtn}`}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => saveUser(u)}
                      disabled={!edited || busy}
                      className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 md:flex-none ${t.endBtn}`}
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {accessUser && <ModuleAccessDialog user={accessUser} onClose={closeAccess} />}
    </div>
  );
}