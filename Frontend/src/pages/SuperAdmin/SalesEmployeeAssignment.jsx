// Frontend/src/pages/Sales/SalesEmployeeAssignment.jsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Users, Award, Trash2, Loader2, X, CheckCircle2, AlertCircle,
  UserPlus, Search, RefreshCw, Pencil,
} from 'lucide-react';
import { tierService, salesEmployeeService } from '../../services/salesTierService';
import Sidebar from '../../components/Sidebar';
import { useTheme } from '../../utils/theme';
import { DashboardHeader } from '../../components/DashboardComponents';
import toast from 'react-hot-toast';
import PageLayout from '../../components/PageLayout';

// Dark styles use [.dark_&]: so they follow the <html class="dark"> set by utils/theme,
// with no darkMode setting needed in the Tailwind config.

/* ───────────────────────── helpers ───────────────────────── */

const pad = (n) => String(n).padStart(2, '0');

// Local calendar date (toISOString() is UTC and can be off by a day near midnight)
const todayLocalISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Parse "YYYY-MM-DD" as a local date (new Date("YYYY-MM-DD") is parsed as UTC)
const formatDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: 'numeric', month: 'short', year: 'numeric',
  });
};

const formatPKR = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  return Number.isFinite(n) ? `Rs ${n.toLocaleString()}` : '—';
};

const formatUSD = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? `$${n.toLocaleString()}` : '—';
};

const getErrorMessage = (err) =>
  err?.response?.data?.message || err?.message || 'Something went wrong. Please try again.';

const isAssigned = (emp) =>
  emp.current_tier_id !== null && emp.current_tier_id !== undefined && emp.current_tier_id !== '';

const unassignedIds = (employees) =>
  employees.filter((e) => !isAssigned(e)).map((e) => e.employee_id);

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* shared class strings */
const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 [.dark_&]:border-slate-700 [.dark_&]:bg-[#11151D] [.dark_&]:text-slate-100 [.dark_&]:placeholder:text-slate-500 [.dark_&]:focus:border-blue-400 [.dark_&]:focus:ring-blue-400/30';
const primaryBtnCls =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 text-sm font-medium text-white hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [.dark_&]:focus-visible:ring-offset-slate-950';
const secondaryBtnCls =
  'rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 [.dark_&]:border-slate-700 [.dark_&]:bg-slate-800 [.dark_&]:text-slate-200 [.dark_&]:hover:bg-slate-700';
const checkboxCls =
  'h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 [.dark_&]:border-slate-600 [.dark_&]:bg-slate-800 [.dark_&]:focus:ring-offset-slate-900';

/* ───────────────────────── page ───────────────────────── */

const SalesEmployeeAssignment = () => {
  const { isDark } = useTheme(); // same store as every other module

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState('sales-employees'); // matches the Sidebar id

  const [employees, setEmployees] = useState([]);
  const [tiers, setTiers] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'assigned' | 'unassigned'
  const [selectedIds, setSelectedIds] = useState([]);

  const [assignTargets, setAssignTargets] = useState(null); // array of employee ids, or null
  const [removeTarget, setRemoveTarget] = useState(null); // employee object, or null
  const [submitting, setSubmitting] = useState(false);

  /* ── data ── */

  const fetchData = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setStatus('loading');

    try {
      const [empRes, tiersRes] = await Promise.all([
        salesEmployeeService.getAll(),
        tierService.getAll(),
      ]);
      const empList = Array.isArray(empRes?.data) ? empRes.data : [];
      setEmployees(empList);
      setTiers(Array.isArray(tiersRes?.data) ? tiersRes.data : []);
      setSelectedIds((prev) => prev.filter((id) => empList.some((e) => e.employee_id === id)));
      setStatus('ready');
    } catch (err) {
      const message = getErrorMessage(err);
      if (silent) {
        toast.error(message);
      } else {
        setErrorMessage(message);
        setStatus('error');
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ── derived ── */

  const assignedCount = useMemo(() => employees.filter(isAssigned).length, [employees]);
  const unassignedCount = employees.length - assignedCount;

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesSearch =
        !q ||
        [emp.employee_name, emp.employee_code, emp.employee_email].some((field) =>
          String(field ?? '').toLowerCase().includes(q)
        );
      const matchesFilter =
        filter === 'all' || (filter === 'assigned' ? isAssigned(emp) : !isAssigned(emp));
      return matchesSearch && matchesFilter;
    });
  }, [employees, searchQuery, filter]);

  const visibleIds = useMemo(() => filteredEmployees.map((e) => e.employee_id), [filteredEmployees]);
  const selectedVisibleCount = visibleIds.filter((id) => selectedIds.includes(id)).length;
  const allVisibleSelected = visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;
  const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

  /* ── selection ── */

  const toggleSelect = (id) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleSelectAllVisible = () =>
    setSelectedIds((prev) =>
      allVisibleSelected
        ? prev.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...prev, ...visibleIds]))
    );

  /* ── actions ── */

  const openAssign = (ids) => setAssignTargets(ids);

  const handleAssignSubmit = async ({ tier, joinedDate }) => {
    if (!assignTargets?.length || submitting) return;
    setSubmitting(true);
    try {
      if (assignTargets.length === 1) {
        await salesEmployeeService.assign(assignTargets[0], tier.id, joinedDate);
      } else {
        await salesEmployeeService.bulkAssign(assignTargets, tier.id, joinedDate);
      }
      toast.success(`${plural(assignTargets.length, 'employee')} assigned to ${tier.name}`);
      setSelectedIds((prev) => prev.filter((id) => !assignTargets.includes(id)));
      setAssignTargets(null);
      fetchData({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveConfirm = async () => {
    if (!removeTarget || submitting) return;
    setSubmitting(true);
    try {
      await salesEmployeeService.remove(removeTarget.employee_id);
      toast.success(`${removeTarget.employee_name} removed from tier`);
      setSelectedIds((prev) => prev.filter((id) => id !== removeTarget.employee_id));
      setRemoveTarget(null);
      fetchData({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  /* ── render ── */

  // `dark` scopes dark mode to this page; colorScheme themes native controls.
  // pt-16 on phones keeps content clear of the Sidebar's floating menu button.
  const shell = (children, overlays = null) => (
    <div className={isDark ? 'dark' : ''} style={{ colorScheme: isDark ? 'dark' : 'light' }}>
      <div className="flex h-screen supports-[height:100dvh]:h-[100dvh] bg-[#EFF4FA] [.dark_&]:bg-[#0A0D13]">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          activeItem={activeItem}
          setActiveItem={setActiveItem}
        />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden pt-16 md:pt-0">
          {/* Header — same DashboardHeader used in SuperAdminDashboard */}
          <DashboardHeader
            title="Sales Employee Tiers"
            subtitle="Assign each Sales employee to a tier to set their base salary and monthly target"
          />
          {children}
        </div>
      </div>
      {overlays}
    </div>
  );

  if (status === 'loading') {
    return shell(
      <div className="flex flex-1 items-center justify-center" role="status" aria-live="polite">
        <div className="flex flex-col items-center gap-3 text-slate-500 [.dark_&]:text-slate-400">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600 [.dark_&]:text-blue-400" />
          <span className="text-sm">Loading sales employees…</span>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return shell(
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 [.dark_&]:bg-red-500/15">
            <AlertCircle className="h-6 w-6 text-red-600 [.dark_&]:text-red-400" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 [.dark_&]:text-slate-100">Couldn’t load employees</h2>
          <p className="mt-1 text-sm text-slate-600 [.dark_&]:text-slate-400">{errorMessage}</p>
          <button onClick={() => fetchData()} className={`${primaryBtnCls} mt-6 px-4 py-2.5`}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        </div>
      </div>
    );
  }
  if (loading) {
    return (
      <PageLayout title="Sales Employee Assignments" subtitle="Assign tiers to Sales department employees" activeItem="sales-employees">
        <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title="Sales Employee Assignments"
      subtitle="Assign tiers to Sales department employees"
      activeItem="sales-employees"
      actions={
        <>
          <button
            onClick={handleBulkAssign}
            disabled={selectedEmployees.length === 0}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
          >
            <UserPlus className="w-5 h-5" />
            Assign Tier ({selectedEmployees.length})
          </button>
        </>
      }
    >

  const filterTabs = [
    { key: 'all', label: 'All', count: employees.length },
    { key: 'assigned', label: 'Assigned', count: assignedCount },
    { key: 'unassigned', label: 'Unassigned', count: unassignedCount },
  ];

  const overlays = (
    <>
      {assignTargets && (
        <AssignModal
          employees={employees.filter((e) => assignTargets.includes(e.employee_id))}
          tiers={tiers}
          submitting={submitting}
          onSubmit={handleAssignSubmit}
          onClose={() => !submitting && setAssignTargets(null)}
        />
      )}

      {removeTarget && (
        <ConfirmDialog
          title="Remove from tier?"
          message={`${removeTarget.employee_name} will no longer have a tier (${removeTarget.tier_name || 'current tier'}) and will move to Unassigned.`}
          confirmLabel="Remove from tier"
          submitting={submitting}
          onConfirm={handleRemoveConfirm}
          onClose={() => !submitting && setRemoveTarget(null)}
        />
      )}
    </>
  );

  return shell(
    <>
      {/* Slim toolbar: refresh + assign all unassigned */}
      <div className="flex flex-wrap items-center justify-end gap-2 border-b border-slate-200 bg-white px-4 py-2.5 pl-14 [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D] lg:px-6 lg:pl-6">
        <button
          onClick={() => fetchData({ silent: true })}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60 [.dark_&]:border-slate-700 [.dark_&]:bg-[#11151D] [.dark_&]:text-slate-200 [.dark_&]:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
        <button
          onClick={() => openAssign(unassignedIds(employees))}
          disabled={unassignedCount === 0 || tiers.length === 0}
          title={tiers.length === 0 ? 'Create a tier first' : undefined}
          className={`${primaryBtnCls} px-3.5 py-2.5`}
        >
          <UserPlus className="h-4 w-4" />
          Assign All Unassigned
        </button>
      </div>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto px-4 pb-28 pt-4 sm:px-6 md:pt-6 lg:px-8">
          {/* Stats */}
          <section
            aria-label="Summary"
            className="mb-6 grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D] lg:grid-cols-4 lg:divide-x lg:divide-slate-200 [.dark_&]:lg:divide-slate-800"
          >
            <Stat label="Sales employees" value={employees.length} icon={Users} tone="slate" className="border-b border-r border-slate-200 [.dark_&]:border-white/[0.08] lg:border-b-0 lg:border-r-0" />
            <Stat label="Assigned to a tier" value={assignedCount} icon={CheckCircle2} tone="green" className="border-b border-slate-200 [.dark_&]:border-white/[0.08] lg:border-b-0" />
            <Stat label="Need a tier" value={unassignedCount} icon={AlertCircle} tone={unassignedCount > 0 ? 'amber' : 'slate'} className="border-r border-slate-200 [.dark_&]:border-white/[0.08] lg:border-r-0" />
            <Stat label="Available tiers" value={tiers.length} icon={Award} tone="blue" />
          </section>

          {tiers.length === 0 && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 [.dark_&]:border-amber-500/30 [.dark_&]:bg-amber-500/10 [.dark_&]:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>No tiers exist yet. Create at least one tier before assigning employees.</p>
            </div>
          )}

          {/* Toolbar */}
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Search by name, code or email"
                aria-label="Search employees"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${inputCls} pl-10 pr-10`}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 [.dark_&]:hover:bg-slate-800 [.dark_&]:hover:text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Filter employees"
              className="flex w-full rounded-lg bg-slate-200/70 p-1 [.dark_&]:bg-slate-800 lg:w-auto"
            >
              {filterTabs.map((tab) => (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={filter === tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:flex-none ${
                    filter === tab.key
                      ? 'bg-white text-slate-900 shadow-sm [.dark_&]:bg-slate-700 [.dark_&]:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 [.dark_&]:text-slate-400 [.dark_&]:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`text-xs ${
                      filter === tab.key ? 'text-blue-600 [.dark_&]:text-blue-300' : 'text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* List */}
          {filteredEmployees.length === 0 ? (
            <EmptyState
              hasEmployees={employees.length > 0}
              filter={filter}
              searching={searchQuery.trim() !== ''}
              onReset={() => {
                setSearchQuery('');
                setFilter('all');
              }}
            />
          ) : (
            <>
              {/* Desktop / tablet table */}
              <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold text-slate-600 [.dark_&]:border-white/[0.08] [.dark_&]:bg-slate-800/50 [.dark_&]:text-slate-400">
                      <tr>
                        <th className="w-12 px-4 py-3">
                          <IndeterminateCheckbox
                            checked={allVisibleSelected}
                            indeterminate={someVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            label="Select all visible employees"
                          />
                        </th>
                        <th className="px-4 py-3">Employee</th>
                        <th className="px-4 py-3">Code</th>
                        <th className="px-4 py-3">Tier</th>
                        <th className="px-4 py-3 text-right">Base salary</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 [.dark_&]:divide-slate-800">
                      {filteredEmployees.map((emp) => {
                        const selected = selectedIds.includes(emp.employee_id);
                        return (
                          <tr
                            key={emp.employee_id}
                            className={`transition-colors ${
                              selected
                                ? 'bg-blue-50/60 [.dark_&]:bg-blue-500/10'
                                : 'hover:bg-slate-50 [.dark_&]:hover:bg-slate-800/50'
                            }`}
                          >
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={selected}
                                onChange={() => toggleSelect(emp.employee_id)}
                                aria-label={`Select ${emp.employee_name}`}
                                className={checkboxCls}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <EmployeeCell emp={emp} />
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-700 [.dark_&]:text-slate-300">
                              {emp.employee_code || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <TierBadge emp={emp} />
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-slate-700 [.dark_&]:text-slate-300">
                              {formatPKR(emp.base_salary_pkr)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <RowActions
                                  emp={emp}
                                  disabled={tiers.length === 0}
                                  onAssign={() => openAssign([emp.employee_id])}
                                  onRemove={() => setRemoveTarget(emp)}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile cards */}
              <ul className="space-y-3 md:hidden">
                <li className="flex items-center justify-between px-1">
                  <label className="flex items-center gap-2.5 text-sm text-slate-600 [.dark_&]:text-slate-400">
                    <IndeterminateCheckbox
                      checked={allVisibleSelected}
                      indeterminate={someVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      label="Select all visible employees"
                    />
                    Select all ({filteredEmployees.length})
                  </label>
                </li>
                {filteredEmployees.map((emp) => {
                  const selected = selectedIds.includes(emp.employee_id);
                  return (
                    <li
                      key={emp.employee_id}
                      className={`rounded-xl border p-4 shadow-sm transition-colors ${
                        selected
                          ? 'border-blue-300 bg-blue-50/40 [.dark_&]:border-blue-500/50 [.dark_&]:bg-blue-500/10'
                          : 'border-slate-200 bg-white [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSelect(emp.employee_id)}
                          aria-label={`Select ${emp.employee_name}`}
                          className={`${checkboxCls} mt-3 shrink-0`}
                        />
                        <div className="min-w-0 flex-1">
                          <EmployeeCell emp={emp} />
                        </div>
                      </div>

                      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-sm [.dark_&]:border-white/[0.08]">
                        <div>
                          <dt className="text-xs text-slate-500 [.dark_&]:text-slate-400">Code</dt>
                          <dd className="mt-0.5 font-medium text-slate-800 [.dark_&]:text-slate-200">
                            {emp.employee_code || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-slate-500 [.dark_&]:text-slate-400">Base salary</dt>
                          <dd className="mt-0.5 font-medium tabular-nums text-slate-800 [.dark_&]:text-slate-200">
                            {formatPKR(emp.base_salary_pkr)}
                          </dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-xs text-slate-500 [.dark_&]:text-slate-400">Tier</dt>
                          <dd className="mt-1">
                            <TierBadge emp={emp} />
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 flex gap-2">
                        <RowActions
                          emp={emp}
                          disabled={tiers.length === 0}
                          onAssign={() => openAssign([emp.employee_id])}
                          onRemove={() => setRemoveTarget(emp)}
                          fullWidth
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>

              <p className="mt-4 text-xs text-slate-500 [.dark_&]:text-slate-400">
                Showing {filteredEmployees.length} of {employees.length} employees
              </p>
            </>
          )}
        </div>

        {/* Floating selection bar */}
        {selectedIds.length > 0 && (
          <div className="pointer-events-none sticky bottom-0 z-30 px-4 pb-4 sm:px-6 lg:px-8">
            <div className="pointer-events-auto mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white shadow-xl [.dark_&]:bg-slate-800 [.dark_&]:ring-1 [.dark_&]:ring-slate-600">
              <div className="flex items-center gap-3 text-sm">
                <span className="font-medium">{selectedIds.length} selected</span>
                <button
                  onClick={() => setSelectedIds([])}
                  className="text-slate-300 underline-offset-2 hover:text-white hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  Clear
                </button>
              </div>
              <button
                onClick={() => openAssign(selectedIds)}
                disabled={tiers.length === 0}
                className={`${primaryBtnCls} px-4 py-2`}
              >
                <UserPlus className="h-4 w-4" />
                Assign tier
              </button>
            </div>
          </div>
        )}
      </main>
    </>,
    overlays
  );
};

/* ───────────────────────── small components ───────────────────────── */

const toneMap = {
  slate: 'bg-slate-100 text-slate-600 [.dark_&]:bg-slate-800 [.dark_&]:text-slate-300',
  green: 'bg-green-100 text-green-700 [.dark_&]:bg-green-500/15 [.dark_&]:text-green-400',
  amber: 'bg-amber-100 text-amber-700 [.dark_&]:bg-amber-500/15 [.dark_&]:text-amber-400',
  blue: 'bg-blue-100 text-blue-700 [.dark_&]:bg-blue-500/15 [.dark_&]:text-blue-400',
};

const Stat = ({ label, value, icon: Icon, tone, className = '' }) => (
  <div className={`flex items-center gap-3 p-4 sm:p-5 ${className}`}>
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${toneMap[tone]}`}>
      <Icon className="h-5 w-5" />
    </div>
    <div className="min-w-0">
      <p className="text-2xl font-semibold tabular-nums leading-none text-slate-900 [.dark_&]:text-slate-50">{value}</p>
      <p className="mt-1.5 truncate text-xs text-slate-600 [.dark_&]:text-slate-400">{label}</p>
    </div>
  </div>
);

const IndeterminateCheckbox = ({ checked, indeterminate, onChange, label }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className={checkboxCls}
    />
        {/* Assign Modal */}
        {showAssignModal && (
          <AssignModal
            employees={salesEmployees.filter(e => selectedEmployees.includes(e.employee_id))}
            tiers={tiers}
            selectedTier={selectedTier}
            setSelectedTier={setSelectedTier}
            joinedDate={joinedDate}
            setJoinedDate={setJoinedDate}
            onSubmit={handleAssignSubmit}
            onClose={() => {
              setShowAssignModal(false);
              setSelectedEmployees([]);
              setSelectedTier('');
            }}
          />
        )}
    </PageLayout>
  );
};

const EmployeeCell = ({ emp }) => (
  <div className="flex min-w-0 items-center gap-3">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-700 [.dark_&]:bg-slate-700 [.dark_&]:text-slate-200">
      {(emp.employee_name?.trim().charAt(0) || 'U').toUpperCase()}
    </div>
    <div className="min-w-0">
      <p className="truncate font-medium text-slate-900 [.dark_&]:text-slate-100">
        {emp.employee_name || 'Unnamed employee'}
      </p>
      <p className="truncate text-xs text-slate-500 [.dark_&]:text-slate-400">{emp.employee_email || 'No email'}</p>
    </div>
  </div>
);

// Neutral pill + colored dot: stays readable whatever color the tier uses, in both themes
const TierBadge = ({ emp }) =>
  isAssigned(emp) ? (
    <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 [.dark_&]:border-slate-700 [.dark_&]:bg-slate-800 [.dark_&]:text-slate-100">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: emp.tier_color || '#3B82F6' }}
        aria-hidden="true"
      />
      {emp.tier_name || 'Tier'}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200 [.dark_&]:bg-amber-500/10 [.dark_&]:text-amber-300 [.dark_&]:ring-amber-500/30">
      <AlertCircle className="h-3 w-3" />
      Not assigned
    </span>
  );

const RowActions = ({ emp, onAssign, onRemove, disabled, fullWidth }) => {
  const base = `inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
    fullWidth ? 'flex-1' : ''
  }`;
  if (isAssigned(emp)) {
    return (
      <>
        <button
          onClick={onAssign}
          disabled={disabled}
          className={`${base} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 [.dark_&]:border-slate-700 [.dark_&]:bg-slate-800 [.dark_&]:text-slate-200 [.dark_&]:hover:bg-slate-700`}
        >
          <Pencil className="h-3.5 w-3.5" />
          Change
        </button>
        <button
          onClick={onRemove}
          aria-label={`Remove ${emp.employee_name} from tier`}
          className={`${base} border border-red-200 bg-white text-red-700 hover:bg-red-50 [.dark_&]:border-red-500/40 [.dark_&]:bg-transparent [.dark_&]:text-red-400 [.dark_&]:hover:bg-red-500/10`}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Remove
        </button>
      </>
    );
  }
  return (
    <button
      onClick={onAssign}
      disabled={disabled}
      className={`${base} bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:brightness-110 disabled:opacity-50`}
    >
      <UserPlus className="h-3.5 w-3.5" />
      Assign tier
    </button>
  );
};

const EmptyState = ({ hasEmployees, filter, searching, onReset }) => {
  let title = 'No Sales employees yet';
  let body = 'Employees added to the Sales department will appear here.';

  if (hasEmployees && searching) {
    title = 'No matching employees';
    body = 'Try a different name, code or email.';
  } else if (hasEmployees && filter === 'unassigned') {
    title = 'Everyone has a tier';
    body = 'All Sales employees are assigned to a tier.';
  } else if (hasEmployees && filter === 'assigned') {
    title = 'No one is assigned yet';
    body = 'Assign a tier to an employee and they will show up here.';
  }

  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center [.dark_&]:border-slate-700 [.dark_&]:bg-[#11151D]">
      <Users className="mx-auto mb-3 h-10 w-10 text-slate-300 [.dark_&]:text-slate-600" />
      <h3 className="text-base font-semibold text-slate-900 [.dark_&]:text-slate-100">{title}</h3>
      <p className="mt-1 text-sm text-slate-600 [.dark_&]:text-slate-400">{body}</p>
      {hasEmployees && (searching || filter !== 'all') && (
        <button onClick={onReset} className={`${secondaryBtnCls} mt-5`}>
          Reset filters
        </button>
      )}
    </div>
  );
};

/* ───────────────────────── modal shell ───────────────────────── */

// Bottom sheet on mobile, centered dialog from sm: up.
const ModalShell = ({ title, icon: Icon, onClose, children, footer, labelledBy }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[1px] [.dark_&]:bg-black/70 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-2xl [.dark_&]:border [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D] sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 [.dark_&]:border-white/[0.08]">
          <h2
            id={labelledBy}
            className="flex items-center gap-2 text-lg font-semibold text-slate-900 [.dark_&]:text-slate-50"
          >
            {Icon && <Icon className="h-5 w-5 text-blue-600 [.dark_&]:text-blue-400" />}
            {title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 [.dark_&]:text-slate-400 [.dark_&]:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D] sm:flex-row sm:justify-end sm:rounded-b-2xl">
          {footer}
        </div>
      </div>
    </div>
  );
};

/* ───────────────────────── assign modal ───────────────────────── */

const AssignModal = ({ employees, tiers, submitting, onSubmit, onClose }) => {
  const [selectedTierId, setSelectedTierId] = useState('');
  const [joinedDate, setJoinedDate] = useState(todayLocalISO());

  const tier = tiers.find((t) => String(t.id) === selectedTierId);
  const alreadyAssigned = employees.filter(isAssigned).length;
  const canSubmit = Boolean(tier) && Boolean(joinedDate) && !submitting;

  const submit = () => canSubmit && onSubmit({ tier, joinedDate });

  return (
    <ModalShell
      title="Assign tier"
      icon={Award}
      onClose={onClose}
      labelledBy="assign-modal-title"
      footer={
        <>
          <button onClick={onClose} disabled={submitting} className={secondaryBtnCls}>
            Cancel
          </button>
          <button onClick={submit} disabled={!canSubmit} className={`${primaryBtnCls} px-5 py-2.5`}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Assigning…' : `Assign ${plural(employees.length, 'employee')}`}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-medium text-slate-800 [.dark_&]:text-slate-200">
            Employees ({employees.length})
          </p>
          <ul className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 [.dark_&]:divide-slate-800 [.dark_&]:border-slate-700 [.dark_&]:bg-slate-800/50">
            {employees.map((emp) => (
              <li key={emp.employee_id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="truncate font-medium text-slate-800 [.dark_&]:text-slate-100">{emp.employee_name}</span>
                <span className="shrink-0 text-xs text-slate-500 [.dark_&]:text-slate-400">
                  {isAssigned(emp) ? `Currently ${emp.tier_name || 'assigned'}` : emp.employee_code}
                </span>
              </li>
            ))}
          </ul>
          {alreadyAssigned > 0 && (
            <p className="mt-2 flex items-start gap-2 text-xs text-amber-800 [.dark_&]:text-amber-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {plural(alreadyAssigned, 'selected employee')} already {alreadyAssigned === 1 ? 'has' : 'have'} a tier.
              This will replace it.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="tier-select" className="mb-2 block text-sm font-medium text-slate-800 [.dark_&]:text-slate-200">
            Tier
          </label>
          <select
            id="tier-select"
            value={selectedTierId}
            onChange={(e) => setSelectedTierId(e.target.value)}
            className={inputCls}
          >
            <option value="">Choose a tier</option>
            {tiers.map((t) => (
              <option key={t.id} value={String(t.id)}>
                {t.name}
              </option>
            ))}
          </select>

          {tier && (
            <dl className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm [.dark_&]:border-slate-700 [.dark_&]:bg-slate-800/50">
              <div>
                <dt className="text-xs text-slate-500 [.dark_&]:text-slate-400">Base salary</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-slate-900 [.dark_&]:text-slate-100">
                  {formatPKR(tier.base_salary_pkr)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 [.dark_&]:text-slate-400">Monthly target</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-slate-900 [.dark_&]:text-slate-100">
                  {formatUSD(tier.monthly_target_usd)}
                </dd>
              </div>
            </dl>
          )}
        </div>

        <div>
          <label htmlFor="tier-start-date" className="mb-2 block text-sm font-medium text-slate-800 [.dark_&]:text-slate-200">
            Start date
          </label>
          <input
            id="tier-start-date"
            type="date"
            value={joinedDate}
            onChange={(e) => setJoinedDate(e.target.value)}
            className={inputCls}
          />
          {tier && joinedDate && (
            <p className="mt-2 text-xs text-slate-600 [.dark_&]:text-slate-400">
              {plural(employees.length, 'employee')} will join <strong>{tier.name}</strong> on{' '}
              <strong>{formatDate(joinedDate)}</strong>.
            </p>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

/* ───────────────────────── confirm dialog ───────────────────────── */

const ConfirmDialog = ({ title, message, confirmLabel, submitting, onConfirm, onClose }) => (
  <ModalShell
    title={title}
    icon={AlertCircle}
    onClose={onClose}
    labelledBy="confirm-modal-title"
    footer={
      <>
        <button onClick={onClose} disabled={submitting} className={secondaryBtnCls}>
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:opacity-60 [.dark_&]:focus-visible:ring-offset-slate-900"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {confirmLabel}
        </button>
      </>
    }
  >
    <p className="text-sm text-slate-700 [.dark_&]:text-slate-300">{message}</p>
  </ModalShell>
);

export default SalesEmployeeAssignment;