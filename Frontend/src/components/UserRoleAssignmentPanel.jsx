import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Save, Search, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { endpoints } from '../config/api';

const getToken = () =>
  localStorage.getItem('token') || localStorage.getItem('authToken') || '';

/**
 * Assign CRM roles (user_roles) to Active employees (user_as_employees).
 * Expects `roles` from parent so we don't double-fetch the catalog.
 */
export default function UserRoleAssignmentPanel({ roles = [] }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState({}); // userId -> number[]

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(endpoints.roles.usersWithRoles, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || 'Failed to load users');
        return;
      }
      const next = data.data || [];
      setUsers(next);
      const map = {};
      next.forEach((u) => {
        map[u.id] = u.role_ids
          ? String(u.role_ids)
              .split(',')
              .map((id) => Number(id))
              .filter(Boolean)
          : [];
      });
      setDrafts(map);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load users with roles');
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
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.employee_id || '').toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q) ||
        (u.role_names || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const toggleRole = (userId, roleId) => {
    setDrafts((prev) => {
      const current = prev[userId] || [];
      const next = current.includes(roleId)
        ? current.filter((id) => id !== roleId)
        : [...current, roleId];
      return { ...prev, [userId]: next };
    });
  };

  const saveUser = async (userId) => {
    setSavingId(userId);
    try {
      const res = await fetch(endpoints.roles.assignUserRoles(userId), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ roleIds: drafts[userId] || [] }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || 'Failed to assign roles');
        return;
      }
      toast.success('Roles updated');
      await loadUsers();
    } catch (err) {
      console.error(err);
      toast.error('Failed to assign roles');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-3">Loading employees…</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-slate-700">
          <Users className="h-5 w-5 text-blue-600" />
          <span className="font-medium">{users.length} active employees</span>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, dept…"
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {roles.length === 0 && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
          No roles exist yet. Create a role first, then assign it here.
        </p>
      )}

      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Department</th>
                <th className="px-4 py-3 font-medium">Roles</th>
                <th className="px-4 py-3 font-medium w-28">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                    No employees match your search
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="align-top hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{u.name}</div>
                      <div className="text-xs text-slate-500">
                        {u.employee_id} · {u.email}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.department || '—'}
                      {u.position ? (
                        <div className="text-xs text-slate-400">{u.position}</div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {roles.map((role) => {
                          const checked = (drafts[u.id] || []).includes(role.id);
                          return (
                            <label
                              key={role.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs cursor-pointer ${
                                checked
                                  ? 'border-blue-300 bg-blue-50 text-blue-800'
                                  : 'border-slate-200 text-slate-600'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                checked={checked}
                                onChange={() => toggleRole(u.id, role.id)}
                              />
                              {role.name}
                            </label>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => saveUser(u.id)}
                        disabled={savingId === u.id || roles.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-50"
                      >
                        {savingId === u.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Save
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
