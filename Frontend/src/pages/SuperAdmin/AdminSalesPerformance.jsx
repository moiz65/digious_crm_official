// Frontend/src/pages/Sales/SalesPerformance.jsx

import React, { useState, useEffect } from 'react';
import { Trophy, Loader, RefreshCw } from 'lucide-react';
import { quarterService, performanceService } from '../../services/salesTierService';
import Sidebar from '../../components/Sidebar';
import { useTheme } from '../../utils/theme';
import { DashboardHeader } from '../../components/DashboardComponents';
import toast from 'react-hot-toast';
import PageLayout from '../../components/PageLayout';

const HEADINGS = [
  ['Employee', 'text-left'],
  ['Start Tier', 'text-left'],
  ['End Tier', 'text-left'],
  ['Sales', 'text-right'],
  ['Target', 'text-right'],
  ['Achievement', 'text-right'],
  ['Result', 'text-center'],
];

const BADGE = {
  UPGRADE: 'bg-green-100 text-green-700 [.dark_&]:bg-green-500/15 [.dark_&]:text-green-400',
  DOWNGRADE: 'bg-red-100 text-red-700 [.dark_&]:bg-red-500/15 [.dark_&]:text-red-400',
  SAME: 'bg-slate-100 text-slate-700 [.dark_&]:bg-slate-800 [.dark_&]:text-slate-300',
  BLUE: 'bg-blue-100 text-blue-700 [.dark_&]:bg-blue-500/15 [.dark_&]:text-blue-400',
};

const EmptyState = ({ title, body }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center shadow-sm [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D]">
    <Trophy className="mx-auto mb-4 h-16 w-16 text-slate-300 [.dark_&]:text-slate-600" />
    <h3 className="mb-2 text-xl font-semibold text-slate-800 [.dark_&]:text-slate-100">{title}</h3>
    <p className="text-slate-500 [.dark_&]:text-slate-400">{body}</p>
  </div>
);

const AdminSalesPerformance = () => {
  const { isDark } = useTheme();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState('sales-performance');

  const [quarters, setQuarters] = useState([]);
  const [selectedQuarter, setSelectedQuarter] = useState('');
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchQuarters();
  }, []);

  useEffect(() => {
    if (selectedQuarter) {
      fetchPerformance(selectedQuarter);
    }
  }, [selectedQuarter]);

  const fetchQuarters = async () => {
    try {
      const res = await quarterService.getAll();
      setQuarters(res.data || []);
      if (res.data?.length > 0) {
        setSelectedQuarter(res.data[0].id);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPerformance = async (quarterId, { silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await performanceService.getByQuarter(quarterId);
      setPerformance(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  return (
    <div
      className="flex h-screen supports-[height:100dvh]:h-[100dvh] bg-[#EFF4FA] [.dark_&]:bg-[#0A0D13]"
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
    >
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header — same DashboardHeader used in SuperAdminDashboard */}
        <DashboardHeader
          title="Sales Performance"
          subtitle="Track quarterly performance and tier changes"
        />

        {/* Slim toolbar: refresh + quarter selector */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-b border-slate-200 bg-white px-4 py-2.5 pl-14 [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D] lg:px-6 lg:pl-6">
          <button
            onClick={() => selectedQuarter && fetchPerformance(selectedQuarter, { silent: true })}
            disabled={refreshing || !selectedQuarter}
            aria-label="Refresh"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60 [.dark_&]:border-slate-700 [.dark_&]:bg-[#11151D] [.dark_&]:text-slate-200 [.dark_&]:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <PageLayout
          title="Sales Performance"
          subtitle="Track quarterly performance and tier changes"
          activeItem="sales-performance"
          actions={
            <>
              <select
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(e.target.value)}
                aria-label="Quarter"
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 [.dark_&]:border-slate-700 [.dark_&]:bg-[#11151D] [.dark_&]:text-slate-100 [.dark_&]:focus:border-blue-400 [.dark_&]:focus:ring-blue-400/30"
              >
                <option value="">Select Quarter</option>
                {quarters.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.quarter_name} {q.year}
                  </option>
                ))}
              </select>
            </>
          }
        >
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto px-4 pb-10 pt-4 sm:px-6 md:pt-6 lg:px-8">
              {loading ? (
                <div className="flex h-64 items-center justify-center" role="status" aria-live="polite">
                  <div className="flex flex-col items-center gap-3 text-slate-500 [.dark_&]:text-slate-400">
                    <Loader className="h-8 w-8 animate-spin text-blue-600 [.dark_&]:text-blue-400" />
                    <span className="text-sm">Loading performance…</span>
                  </div>
                </div>
              ) : !selectedQuarter ? (
                quarters.length === 0 ? (
                  <EmptyState title="No Quarters Available" body="Create a quarter first to see performance data." />
                ) : (
                  <EmptyState title="Select a Quarter" body="Choose a quarter to see its performance." />
                )
              ) : performance.length === 0 ? (
                <EmptyState
                  title="No Performance Data"
                  body="No evaluation results yet. Evaluate a quarter to see performance."
                />
              ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm [.dark_&]:border-white/[0.08] [.dark_&]:bg-[#11151D]">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="border-b border-slate-200 bg-slate-50 [.dark_&]:border-white/[0.08] [.dark_&]:bg-slate-800/50">
                        <tr>
                          {HEADINGS.map(([label, align]) => (
                            <th
                              key={label}
                              className={`px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-600 [.dark_&]:text-slate-400 ${align}`}
                            >
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 [.dark_&]:divide-slate-800">
                        {performance.map((p, idx) => {
                          const changeColor = BADGE[p.tier_change] || BADGE.SAME;
                          const endTierColor =
                            p.tier_change === 'UPGRADE' || p.tier_change === 'DOWNGRADE'
                              ? BADGE[p.tier_change]
                              : BADGE.BLUE;

                          return (
                            <tr key={idx} className="transition-colors hover:bg-blue-50/60 [.dark_&]:hover:bg-slate-800/50">
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 font-bold text-white">
                                    {(p.employee_name || 'U').charAt(0)}
                                  </div>
                                  <div>
                                    <p className="font-semibold text-slate-900 [.dark_&]:text-slate-100">{p.employee_name}</p>
                                    <p className="text-xs text-slate-500 [.dark_&]:text-slate-400">{p.employee_email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE.BLUE}`}>
                                  {p.tier_at_start_name}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${endTierColor}`}>
                                  {p.tier_at_end_name}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right font-medium tabular-nums text-slate-800 [.dark_&]:text-slate-200">
                                ${parseFloat(p.total_sales_usd).toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-right tabular-nums text-slate-600 [.dark_&]:text-slate-400">
                                ${parseFloat(p.quarterly_target_at_start).toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <span
                                  className={`font-bold tabular-nums ${
                                    parseFloat(p.achievement_percentage) >= 100
                                      ? 'text-green-600 [.dark_&]:text-green-400'
                                      : 'text-red-600 [.dark_&]:text-red-400'
                                  }`}
                                >
                                  {parseFloat(p.achievement_percentage).toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-6 py-4 text-center">
                                <span className={`rounded-full px-3 py-1 text-xs font-bold ${changeColor}`}>
                                  {p.tier_change === 'UPGRADE' && '⬆️ '}
                                  {p.tier_change === 'DOWNGRADE' && '⬇️ '}
                                  {p.tier_change}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </main>
        </PageLayout>
      </div>
    </div>
  );
};

export default AdminSalesPerformance;