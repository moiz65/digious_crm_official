import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Cake, Edit3, Lock, Plus, Trash2, Trophy } from 'lucide-react';
import { endpoints, getAuthHeaders } from '../config/api';
import { confirmDialog } from '../utils/confirm';
import { monthLabel } from '../utils/announcements';
import PagePreloader from './PagePreloader';
import CardHeader from './CardHeader';
import { DashboardHeader } from './DashboardComponents';

const labelClass = 'block text-sm font-medium text-slate-700';
const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleDateString('en-US', { month: 'long' }));

const request = async (url, options = {}) => {
  const res = await fetch(url, { ...options, headers: getAuthHeaders() });
  const body = await res.json();
  if (!res.ok || !body.success) throw new Error(body.message || 'Request failed');
  return body.data;
};

const Avatar = ({ person, name, size = 'w-12 h-12 text-lg' }) => (
  person.profile_photo ? (
    <img src={person.profile_photo} alt="" className={`${size} rounded-2xl object-cover flex-shrink-0 ring-4 ring-white shadow-md`} />
  ) : (
    <div className={`${size} flex-shrink-0 rounded-2xl bg-gradient-to-br from-[#349dff] to-[#1e87e6] flex items-center justify-center text-white font-semibold ring-4 ring-white shadow-md`}>
      {name.charAt(0).toUpperCase()}
    </div>
  )
);

const WinnerForm = ({ winner, employees, currentMonth, onSaved, onCancel }) => {
  const [form, setForm] = useState({
    employee_id: winner.employee_id || '',
    month: winner.month || currentMonth,
    message: winner.message || '',
  });
  const [saving, setSaving] = useState(false);
  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const hasLeft = winner.employee_id && !employees.some((e) => e.id === winner.employee_id);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await request(
        winner.id ? endpoints.announcements.winnerById(winner.id) : endpoints.announcements.winners,
        { method: winner.id ? 'PUT' : 'POST', body: JSON.stringify(form) },
      );
      toast.success('Employee of the Month saved');
      onSaved();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="ui-card space-y-4">
      <CardHeader icon={Trophy} title={winner.id ? 'Edit award' : 'New Employee of the Month'} description="Everyone sees a celebration popup with your message" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass} htmlFor="eom-employee">Employee *</label>
          <select id="eom-employee" name="employee_id" value={form.employee_id} onChange={change} required className="ui-input">
            <option value="">Select employee</option>
            {hasLeft && <option value={winner.employee_id}>{winner.employee_name} (inactive)</option>}
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.department})</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="eom-month">Month *</label>
          <input id="eom-month" type="month" name="month" value={form.month} max={currentMonth} placeholder="YYYY-MM" onChange={change} required className="ui-input" />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="eom-message">Message *</label>
        <textarea id="eom-message" name="message" value={form.message} onChange={change} required maxLength={500} rows={3} className="ui-input" />
      </div>
      <div className="ui-card-footer !justify-end">
        <button type="button" onClick={onCancel} className="ui-btn-secondary">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="ui-btn-primary">
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  );
};

const WinnerActions = ({ winner, canManage, onEdit, onDelete }) => {
  if (!canManage) return null;
  if (!winner.canEdit) {
    return (
      <span className="flex items-center gap-1 self-start text-xs text-slate-400">
        <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Super Admin only
      </span>
    );
  }
  return (
    <div className="flex gap-1 self-start">
      <button type="button" onClick={() => onEdit(winner)} aria-label={`Edit ${monthLabel(winner.month)}`} className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-blue-600">
        <Edit3 className="w-4 h-4" />
      </button>
      <button type="button" onClick={() => onDelete(winner.id)} aria-label={`Delete ${monthLabel(winner.month)}`} className="p-2 rounded-lg text-red-600 hover:bg-red-50">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
};

const Empty = ({ icon: Icon, text }) => (
  <div className="ui-card flex flex-col items-center py-12 text-slate-500">
    <Icon className="h-10 w-10 text-blue-200 mb-3" aria-hidden="true" />
    <p className="text-sm">{text}</p>
  </div>
);

const TABS = [
  { id: 'winners', label: 'Employee of the Month', icon: Trophy },
  { id: 'birthdays', label: 'Birthdays', icon: Cake },
];

const AnnouncementsPage = () => {
  const [tab, setTab] = useState('winners');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [month, setMonth] = useState(null);
  const [birthdays, setBirthdays] = useState([]);
  const [editing, setEditing] = useState(null);
  const [employees, setEmployees] = useState([]);

  const load = useCallback(async () => {
    try {
      const next = await request(endpoints.announcements.base);
      setData(next);
      setMonth((current) => current || Number(next.today.slice(5, 7)));
      if (next.canManage) setEmployees(await request(endpoints.announcements.employees));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!month) return undefined;
    let cancelled = false;
    request(endpoints.announcements.birthdays(month))
      .then((rows) => { if (!cancelled) setBirthdays(rows); })
      .catch((err) => toast.error(err.message));
    return () => { cancelled = true; };
  }, [month]);

  const remove = async (id) => {
    if (!await confirmDialog('Delete this Employee of the Month?', { confirmText: 'Delete' })) return;
    try {
      await request(endpoints.announcements.winnerById(id), { method: 'DELETE' });
      toast.success('Deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const currentMonth = data?.today.slice(0, 7);
  const [latest, ...earlier] = data?.winners || [];
  const actions = { canManage: data?.canManage, onEdit: (w) => { setEditing(w); setTab('winners'); }, onDelete: remove };

  const body = () => {
    if (error) return <p role="alert" className="text-red-600">{error}</p>;
    if (!data) return <PagePreloader loading />;
    return (
      <div className="space-y-6">
        {data.birthdaysToday.length > 0 && (
          <div className="rounded-2xl bg-gradient-to-r from-[#349dff] to-[#1e87e6] p-5 flex items-center gap-4 text-white shadow-md shadow-blue-500/25">
            <Cake className="w-8 h-8 flex-shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-blue-100">Today's birthdays</p>
              <p className="text-lg font-bold">{data.birthdaysToday.map((b) => b.name).join(', ')} 🎉</p>
            </div>
          </div>
        )}

        <div className="ui-card !p-3 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Announcement type" className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="announcement-panel" onClick={() => setTab(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${tab === id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                <Icon className="w-4 h-4" aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
          {data.canManage && !editing && (
            <button type="button" onClick={actions.onEdit.bind(null, {})} className="ui-btn-primary">
              <Plus className="w-4 h-4" /> New award
            </button>
          )}
        </div>

        <div id="announcement-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="space-y-6">
          {tab === 'winners' ? (
            <>
              {editing && (
                <WinnerForm
                  key={editing.id || 'new'}
                  winner={editing}
                  employees={employees}
                  currentMonth={currentMonth}
                  onSaved={() => { setEditing(null); load(); }}
                  onCancel={() => setEditing(null)}
                />
              )}
              {!latest && !editing && <Empty icon={Trophy} text="No winners announced yet." />}
              {latest && (
                <article className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-white p-6 md:p-8 shadow-sm">
                  <Trophy className="absolute -right-4 -bottom-6 h-40 w-40 text-blue-100/70" aria-hidden="true" />
                  <div className="relative flex flex-wrap items-start gap-5">
                    <Avatar person={latest} name={latest.employee_name} size="w-20 h-20 text-3xl" />
                    <div className="flex-1 min-w-[12rem]">
                      <p className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">{monthLabel(latest.month)}</p>
                      <p className="mt-2 text-2xl font-bold text-slate-900">{latest.employee_name}</p>
                      <p className="text-sm text-slate-500">{[latest.designation, latest.department].filter(Boolean).join(' • ')}</p>
                      <p className="mt-3 max-w-2xl text-slate-700 whitespace-pre-wrap break-words">{latest.message}</p>
                    </div>
                    <WinnerActions winner={latest} {...actions} />
                  </div>
                </article>
              )}
              {earlier.length > 0 && (
                <section aria-labelledby="earlier-heading">
                  <h2 id="earlier-heading" className="text-base font-bold text-slate-900 mb-3">Previous winners</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {earlier.map((w) => (
                      <article key={w.id} className="ui-card !p-5 flex flex-col gap-3 hover:shadow-md transition">
                        <div className="flex gap-3">
                          <Avatar person={w} name={w.employee_name} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-blue-600">{monthLabel(w.month)}</p>
                            <p className="font-semibold text-slate-900 truncate">{w.employee_name}</p>
                            <p className="text-xs text-slate-500 truncate">{w.department}</p>
                          </div>
                          <WinnerActions winner={w} {...actions} />
                        </div>
                        <p className="text-sm text-slate-600 whitespace-pre-wrap break-words">{w.message}</p>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Birthday month">
                {MONTHS.map((name, i) => (
                  <button key={name} type="button" aria-pressed={month === i + 1} onClick={() => setMonth(i + 1)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition ${month === i + 1 ? 'border-transparent bg-gradient-to-r from-[#349dff] to-[#1e87e6] text-white shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'}`}>
                    {name.slice(0, 3)}
                  </button>
                ))}
              </div>
              {birthdays.length === 0 && <Empty icon={Cake} text="No birthdays in this month." />}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {birthdays.map((b) => (
                  <div key={b.id} className="ui-card !p-4 flex items-center gap-3 hover:shadow-md transition">
                    <Avatar person={b} name={b.name} />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{b.name}</p>
                      <p className="text-xs text-slate-500 truncate">{b.department}</p>
                    </div>
                    <div className="rounded-xl bg-blue-50 px-3 py-1.5 text-center text-blue-700">
                      <p className="text-lg font-bold leading-none">{b.day}</p>
                      <p className="text-xs font-semibold">{MONTHS[b.month - 1].slice(0, 3)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <DashboardHeader title="Announcements" subtitle="Birthdays and Employee of the Month" />
      <div className="px-4 py-8 md:px-8">{body()}</div>
    </>
  );
};

export default AnnouncementsPage;
