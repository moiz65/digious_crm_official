// HRAttendanceSync.jsx - HR only sync bar
import React, { useState, useEffect } from 'react';
import { RefreshCw, CheckCircle, Loader, Clock, AlertCircle } from 'lucide-react';
import { toast } from "react-hot-toast";
import { useTheme, tokens } from '../utils/theme';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const getPakistanMonth = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  return `${year}-${month}`;
};

const getMonthDateRange = (monthValue) => {
  const [year, month] = monthValue.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    date_from: `${year}-${String(month).padStart(2, '0')}-01`,
    date_to: `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
  };
};

// Layers theme.js does not define
const ext = {
  light: {
    input: 'border-[#CCDCEC] bg-white text-[#10243C] disabled:bg-[#EEF3F9] disabled:text-[#5D718A]',
    line: 'border-[#DCE7F3]',
    divider: 'divide-[#E3EDF8]',
    soft: 'bg-[#F7FAFE] border border-[#DCE7F3]',
    disabled: 'bg-[#E3EDF8] text-[#5D718A]',
    ok: 'bg-emerald-50 text-emerald-700',
    bad: 'bg-rose-50 text-rose-700',
    info: 'bg-[#EAF4FF] text-[#115FAC]',
    neutral: 'bg-[#EEF3F9] text-[#334960]',
  },
  dark: {
    input: 'border-white/10 bg-[#0A0D13] text-slate-100 disabled:bg-white/5 disabled:text-slate-500',
    line: 'border-white/[0.08]',
    divider: 'divide-white/5',
    soft: 'bg-white/[0.03] border border-white/10',
    disabled: 'bg-white/10 text-slate-400',
    ok: 'bg-emerald-400/10 text-emerald-300',
    bad: 'bg-rose-400/10 text-rose-300',
    info: 'bg-sky-400/10 text-sky-300',
    neutral: 'bg-white/5 text-slate-300',
  },
};

const HRAttendanceSync = () => {
  const { theme } = useTheme();
  const T = tokens[theme];
  const E = ext[theme];
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncStatus, setSyncStatus] = useState(null);
  const [syncLogs, setSyncLogs] = useState([]);
  const [currentJobId, setCurrentJobId] = useState(null);
  const [lastSyncInfo, setLastSyncInfo] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(getPakistanMonth);

  const userInfo = JSON.parse(localStorage.getItem('user') || '{}');
  const userId = userInfo.employeeId || userInfo.id || userInfo.userId;

  useEffect(() => {
    checkOngoingSync();
  }, []);

  const checkOngoingSync = async () => {
    try {
      const response = await fetch(`${API}/api/v1/zkTime/sync-jobs`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const data = await response.json();

      if (data.success && data.data.length > 0) {
        const ongoing = data.data.find(job => job.status === 'processing' || job.status === 'pending');
        if (ongoing) {
          setCurrentJobId(ongoing.job_id);
          setIsSyncing(true);
          startPolling(ongoing.job_id);
        }
      }
    } catch (error) {
      console.error('Failed to check ongoing sync:', error);
    }
  };

  const handleSyncAll = async () => {
    if (isSyncing) return;

    try {
      setIsSyncing(true);
      setSyncProgress(0);
      setSyncStatus(null);
      setSyncLogs([]);

      const info = JSON.parse(localStorage.getItem('user') || '{}');
      const initiatedBy = info.employeeId || info.id || info.userId;
      const { date_from, date_to } = getMonthDateRange(selectedMonth);

      const response = await fetch(`${API}/api/v1/zkTime/sync-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ date_from, date_to, initiated_by: initiatedBy }),
      });

      const data = await response.json();

      if (data.success) {
        setCurrentJobId(data.job_id);
        toast.success('Sync job initiated successfully!');
        startPolling(data.job_id);
      } else {
        toast.error(data.message || 'Failed to start sync');
        setIsSyncing(false);
      }
    } catch (error) {
      console.error('Sync error:', error);
      toast.error('Failed to initiate sync');
      setIsSyncing(false);
    }
  };

  const startPolling = (jobId) => {
    let interval = setInterval(async () => {
      try {
        const response = await fetch(`${API}/api/v1/zkTime/sync-status/${jobId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        const data = await response.json();

        if (data.success) {
          const status = data.data;
          setSyncStatus(status);
          setSyncProgress(status.progress_percentage || 0);

          if (status.logs && status.logs.length > 0) {
            setSyncLogs(status.logs);
          }

          if (status.status === 'completed' || status.status === 'failed') {
            clearInterval(interval);
            setIsSyncing(false);

            if (status.status === 'completed') {
              toast.success(`✅ Sync completed! ${status.synced_records} records synced`);
              setLastSyncInfo({
                date: new Date().toLocaleString(),
                synced: status.synced_records,
                failed: status.failed_records,
              });
            } else {
              toast.error(`❌ Sync failed: ${status.error_message || 'Unknown error'}`);
            }
          }
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 3000);

    return () => clearInterval(interval);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return T.tones.amber;
      case 'processing': return T.tones.blue;
      case 'completed': return T.tones.emerald;
      case 'failed': return T.tones.rose;
      default: return T.faint;
    }
  };

  const getStatusIcon = (status) => {
    const color = getStatusColor(status);
    switch (status) {
      case 'processing': return <Loader className={`h-4 w-4 animate-spin motion-reduce:animate-none ${color}`} />;
      case 'completed': return <CheckCircle className={`h-4 w-4 ${color}`} />;
      case 'failed': return <AlertCircle className={`h-4 w-4 ${color}`} />;
      default: return <Clock className={`h-4 w-4 ${color}`} />;
    }
  };

  const status = syncStatus?.status || 'pending';
  const blocked = isSyncing || !selectedMonth;

  return (
    <section aria-label="Attendance sync" className={`overflow-hidden rounded-2xl ${T.card}`}>
      {/* Slim control bar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-5">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${E.info}`}>
          <RefreshCw className={`h-5 w-5 ${isSyncing ? 'animate-spin motion-reduce:animate-none' : ''}`} />
        </span>

        <div className="min-w-0 flex-1 basis-56">
          <h3 className={`text-sm ${T.title}`}>Attendance sync</h3>
          <p className={`truncate text-xs ${T.muted}`}>
            Pull all employees from ZKTeco for one month
            <span className={T.faint}> · HR ID {userId || 'not found'}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className={`flex items-center gap-2 text-xs font-medium ${T.muted}`}>
            <span>Month</span>
            <input
              type="month"
              value={selectedMonth}
              max={getPakistanMonth()}
              onChange={(event) => setSelectedMonth(event.target.value)}
              disabled={isSyncing}
              className={`h-10 rounded-lg border px-3 text-sm outline-none focus:border-[#349DFF] focus:ring-2 focus:ring-[#349DFF]/25 disabled:cursor-not-allowed ${E.input}`}
            />
          </label>

          <button
            type="button"
            onClick={handleSyncAll}
            disabled={blocked}
            className={`flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold disabled:cursor-not-allowed ${blocked ? E.disabled : T.endBtn}`}
          >
            {isSyncing ? (
              <>
                <Loader className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                Syncing...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Sync all
              </>
            )}
          </button>
        </div>
      </div>

      {lastSyncInfo && !isSyncing && (
        <p className={`border-t px-4 py-2.5 text-xs sm:px-5 ${E.line} ${T.faint}`}>
          Last sync {lastSyncInfo.date} · <span className={T.tones.emerald}>{lastSyncInfo.synced} synced</span> · <span className={T.tones.rose}>{lastSyncInfo.failed} failed</span>
        </p>
      )}

      {/* Progress panel: progress + totals on the left, activity on the right */}
      {isSyncing && (
        <div className={`grid gap-5 border-t px-4 py-4 sm:px-5 md:grid-cols-2 ${E.line}`}>
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm ${T.text}`}>
                {getStatusIcon(status)}
                <span className={`font-semibold ${getStatusColor(status)}`}>
                  {syncStatus ? status.charAt(0).toUpperCase() + status.slice(1) : 'Starting'}
                </span>
                <span className={`text-xs tabular-nums ${T.muted}`}>
                  {syncStatus?.processed_employees || 0} of {syncStatus?.total_employees || 0} employees
                </span>
              </div>
              <span className={`text-sm font-semibold tabular-nums ${T.tones.blue}`}>{syncProgress}%</span>
            </div>

            <div
              role="progressbar"
              aria-label="Sync progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Number(syncProgress)}
              className={`h-2 w-full overflow-hidden rounded-full ${T.track}`}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${syncProgress}%`, backgroundColor: T.chart.bar }}
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { label: 'Synced', value: syncStatus?.synced_records, style: E.ok },
                { label: 'Failed', value: syncStatus?.failed_records, style: E.bad },
                { label: 'Total', value: syncStatus?.total_records, style: E.info },
              ].map((stat) => (
                <span key={stat.label} className={`rounded-lg px-3 py-1.5 text-xs ${stat.style}`}>
                  {stat.label} <b className="ml-1 text-sm tabular-nums">{stat.value || 0}</b>
                </span>
              ))}
            </div>
          </div>

          <div className={`min-w-0 rounded-lg p-3 ${E.soft}`}>
            <p className={`mb-1.5 text-xs font-semibold ${T.muted}`}>Recent activity</p>
            {syncLogs.length > 0 ? (
              <div className={`max-h-32 divide-y overflow-y-auto ${E.divider}`}>
                {syncLogs.slice(0, 10).map((log, index) => (
                  <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] items-center gap-3 py-1.5 text-xs">
                    <span className={`truncate ${T.text}`}>{log.employee_code || 'Unknown'}</span>
                    <span className={`rounded px-2 py-0.5 ${
                      log.status === 'inserted' ? E.ok :
                      log.status === 'updated' ? E.info :
                      log.status === 'failed' ? E.bad :
                      E.neutral
                    }`}>
                      {log.status}
                    </span>
                    <span className={`truncate text-right ${T.faint}`} title={log.message || ''}>{log.message || ''}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className={`py-3 text-xs ${T.faint}`}>Waiting for the first records...</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default HRAttendanceSync;