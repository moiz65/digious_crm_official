import React, { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Cake, Edit3, Lock, Plus, Sparkles, Trash2, Trophy } from 'lucide-react';
import { endpoints, getAuthHeaders } from '../config/api';
import { confirmDialog } from '../utils/confirm';
import { monthLabel } from '../utils/announcements';
import PagePreloader from './PagePreloader';
import CardHeader from './CardHeader';
import { DashboardHeader } from './DashboardComponents';
import { useTheme, tokens } from '../utils/theme';

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleDateString('en-US', { month: 'long' }));

const request = async (url, options = {}) => {
  const res = await fetch(url, { ...options, headers: getAuthHeaders() });
  const body = await res.json();
  if (!res.ok || !body.success) throw new Error(body.message || 'Request failed');
  return body.data;
};

/* Light / dark classes for this page, driven by the app toggle */
const useUi = () => {
  const { isDark } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;
  const pick = (light, dark) => (isDark ? dark : light);
  return {
    t,
    pick,
    card: `rounded-2xl ${t.card}`,
    label: `block text-sm font-medium ${t.text}`,
    input: `mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-4 ${pick(
      'border-[#D6E3F1] bg-white text-[#10243C] focus:border-[#1670C9] focus:ring-[#1670C9]/20',
      'border-white/10 bg-[#11151D] text-slate-100 focus:border-sky-400 focus:ring-sky-400/25')}`,
    primary: `inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50 ${t.endBtn}`,
    secondary: `inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${t.iconBtn}`,
    badge: pick('bg-blue-100 text-blue-700', 'bg-sky-400/15 text-sky-300'),
    ring: pick('ring-white', 'ring-[#11151D]'),
  };
};

const Avatar = ({ person, name, size = 'w-12 h-12 text-lg' }) => {
  const ui = useUi();
  return person.profile_photo ? (
    <img src={person.profile_photo} alt="" className={`${size} rounded-2xl object-cover flex-shrink-0 ring-4 shadow-md ${ui.ring}`} />
  ) : (
    <div className={`${size} flex-shrink-0 rounded-2xl bg-gradient-to-br from-[#349dff] to-[#1e87e6] flex items-center justify-center text-white font-semibold ring-4 shadow-md ${ui.ring}`}>
      {(name || '?').charAt(0).toUpperCase()}
    </div>
  );
};

const WinnerForm = ({ winner, employees, currentMonth, onSaved, onCancel }) => {
  const [form, setForm] = useState({
    employee_id: winner.employee_id || '',
    month: winner.month || currentMonth,
    message: winner.message || '',
  });
  const [saving, setSaving] = useState(false);
  const ui = useUi();
  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const hasLeft = winner.employee_id && !employees.some((e) => String(e.id) === String(winner.employee_id));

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
    <form onSubmit={submit} className={`space-y-4 p-5 sm:p-6 ${ui.card}`}>
      <CardHeader icon={Trophy} title={winner.id ? 'Edit award' : 'New Employee of the Month'} description="Everyone sees a celebration popup with your message" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={ui.label} htmlFor="eom-employee">Employee *</label>
          <select id="eom-employee" name="employee_id" value={form.employee_id} onChange={change} required className={ui.input}>
            <option value="">Select employee</option>
            {hasLeft && <option value={winner.employee_id}>{winner.employee_name} (inactive)</option>}
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.department})</option>)}
          </select>
        </div>
        <div>
          <label className={ui.label} htmlFor="eom-month">Month *</label>
          <input id="eom-month" type="month" name="month" value={form.month} max={currentMonth} placeholder="YYYY-MM" onChange={change} required className={ui.input} />
        </div>
      </div>
      <div>
        <label className={ui.label} htmlFor="eom-message">Message *</label>
        <textarea id="eom-message" name="message" value={form.message} onChange={change} required maxLength={500} rows={3} className={ui.input} />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={ui.secondary}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={ui.primary}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  );
};

const WinnerActions = ({ winner, canManage, onEdit, onDelete }) => {
  const ui = useUi();
  if (!canManage) return null;
  if (!winner.canEdit) {
    return (
      <span className={`flex items-center gap-1 self-start text-xs ${ui.t.muted}`}>
        <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Super Admin only
      </span>
    );
  }
  return (
    <div className="flex gap-1 self-start">
      <button type="button" onClick={() => onEdit(winner)} aria-label={`Edit ${monthLabel(winner.month)}`} className={`p-2 rounded-lg ${ui.t.muted} ${ui.pick('hover:bg-blue-50 hover:text-blue-600', 'hover:bg-white/10 hover:text-sky-300')}`}>
        <Edit3 className="w-4 h-4" />
      </button>
      <button type="button" onClick={() => onDelete(winner.id)} aria-label={`Delete ${monthLabel(winner.month)}`} className={`p-2 rounded-lg ${ui.t.tones.rose} ${ui.pick('hover:bg-red-50', 'hover:bg-rose-400/10')}`}>
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
};

const Empty = ({ icon: Icon, text }) => {
  const ui = useUi();
  return (
    <div className={`flex flex-col items-center py-12 ${ui.card} ${ui.t.muted}`}>
      <Icon className={`h-10 w-10 mb-3 ${ui.pick('text-blue-200', 'text-sky-400/40')}`} aria-hidden="true" />
      <p className="text-sm">{text}</p>
    </div>
  );
};

/* fill-mode "backwards" keeps hover movement working after the entrance */
const ANIMATIONS = `
  @keyframes ann-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
  @keyframes ann-pop { 0% { opacity: 0; transform: scale(.85); } 70% { transform: scale(1.04); } 100% { opacity: 1; transform: none; } }
  @keyframes ann-float { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-10px) rotate(4deg); } }
  @keyframes ann-twinkle { 0%, 100% { opacity: .25; transform: scale(.8); } 50% { opacity: 1; transform: scale(1.15); } }
  @keyframes ann-shine { 0% { transform: translateX(-150%) skewX(-20deg); } 40%, 100% { transform: translateX(350%) skewX(-20deg); } }
  .ann-rise { animation: ann-rise .55s cubic-bezier(.22,1,.36,1) backwards; }
  .ann-pop { animation: ann-pop .6s cubic-bezier(.22,1,.36,1) backwards; }
  .ann-float { animation: ann-float 4s ease-in-out infinite; }
  .ann-twinkle { animation: ann-twinkle 2.2s ease-in-out infinite; }
  .ann-shine { animation: ann-shine 4.5s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .ann-rise, .ann-pop, .ann-float, .ann-twinkle, .ann-shine { animation: none; }
    .ann-shine { display: none; }
  }
`;

/* staggered entrance, capped so long lists don't lag */
const delay = (i) => ({ animationDelay: `${Math.min(i, 12) * 70}ms` });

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
  const [birthdaysLoading, setBirthdaysLoading] = useState(true);
  const formRef = useRef(null);
  const ui = useUi();
  const { t } = ui;

  // bring the form into view when editing an older award
  useEffect(() => {
    if (editing) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [editing]);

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
    setBirthdays([]); // don't show the previous month while loading
    setBirthdaysLoading(true);
    request(endpoints.announcements.birthdays(month))
      .then((rows) => { if (!cancelled) setBirthdays(rows); })
      .catch((err) => toast.error(err.message))
      .finally(() => { if (!cancelled) setBirthdaysLoading(false); });
    return () => { cancelled = true; };
  }, [month]);

  const remove = async (id) => {
    if (!await confirmDialog('Delete this Employee of the Month?', { confirmText: 'Delete' })) return;
    try {
      await request(endpoints.announcements.winnerById(id), { method: 'DELETE' });
      toast.success('Deleted');
      setEditing((current) => (current?.id === id ? null : current));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const currentMonth = data?.today.slice(0, 7);
  const [latest, ...earlier] = data?.winners || [];
  const actions = { canManage: data?.canManage, onEdit: (w) => { setEditing(w); setTab('winners'); }, onDelete: remove };

  const h = t.hero;
  const tabIndex = TABS.findIndex((item) => item.id === tab);

  const hero = () => (
    <section className={`ann-rise relative overflow-hidden rounded-3xl p-6 md:p-8 ${h.wrap}`}>
      <div className={`pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full ${h.glowA}`} />
      <div className={`pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full ${h.glowB}`} />
      {['right-[18%] top-6', 'right-[8%] bottom-10', 'right-[32%] bottom-6'].map((position, i) => (
        <Sparkles key={position} aria-hidden="true" style={{ animationDelay: `${i * 0.7}s` }}
          className={`ann-twinkle pointer-events-none absolute hidden h-5 w-5 md:block ${position}`} />
      ))}

      <div className="relative flex flex-wrap items-center justify-between gap-6">
        <div>
          <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${h.sub}`}>Team highlights</p>
          <h2 className="mt-2 text-2xl font-bold md:text-3xl">Celebrate your people</h2>
          <p className={`mt-1 text-sm ${h.sub}`}>Awards and birthdays, all in one place.</p>
        </div>
        {data.canManage && !editing && (
          <button type="button" onClick={() => actions.onEdit({})}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition hover:-translate-y-0.5 ${h.checkIn}`}>
            <Plus className="h-4 w-4" /> New award
          </button>
        )}
      </div>

      {/* tabs with a sliding highlight */}
      <div role="tablist" aria-label="Announcement type" className={`relative mt-6 grid w-full max-w-md grid-cols-2 rounded-2xl p-1 ${h.pill}`}>
        <span aria-hidden="true"
          className={`absolute bottom-1 left-1 top-1 w-[calc(50%-0.25rem)] rounded-xl shadow-md transition-transform duration-300 ease-out ${ui.pick('bg-white', 'bg-sky-400')}`}
          style={{ transform: `translateX(${tabIndex * 100}%)` }} />
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="announcement-panel" onClick={() => setTab(id)}
            className={`relative flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${tab === id ? ui.pick('text-[#0F5FAE]', 'text-slate-950') : 'text-white'}`}>
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {data.birthdaysToday.length > 0 && (
        <div className="relative mt-5 flex flex-wrap items-center gap-2">
          <Cake className="ann-float h-6 w-6" aria-hidden="true" />
          <span className="text-sm font-semibold">Today's birthdays:</span>
          {data.birthdaysToday.map((b, i) => (
            <span key={b.id || b.name} style={delay(i + 3)} className={`ann-pop rounded-full px-3 py-1 text-sm font-semibold ${h.pill}`}>
              {b.name} 🎉
            </span>
          ))}
        </div>
      )}
    </section>
  );

  const spotlight = () => (
    <article className={`ann-rise grid overflow-hidden md:grid-cols-[280px_1fr] ${ui.card}`} style={delay(1)}>
      <div className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0F5FAE] to-[#349dff] p-8 text-white">
        <span aria-hidden="true" className="ann-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/15" />
        <Trophy className="ann-float mb-4 h-10 w-10 text-amber-300" aria-hidden="true" />
        <div className="ann-pop" style={delay(3)}>
          <Avatar person={latest} name={latest.employee_name} size="w-32 h-32 text-5xl" />
        </div>
        <p className="mt-4 rounded-full bg-white/15 px-4 py-1 text-sm font-bold">{monthLabel(latest.month)}</p>
      </div>
      <div className="flex min-w-0 flex-col p-6 md:p-8">
        <div className="flex items-start justify-between gap-3">
          <p className={`text-xs font-bold uppercase tracking-[0.18em] ${t.tones.blue}`}>Employee of the Month</p>
          <WinnerActions winner={latest} {...actions} />
        </div>
        <p className={`mt-3 break-words text-3xl ${t.title}`}>{latest.employee_name}</p>
        <p className={`mt-1 text-sm ${t.muted}`}>{[latest.designation, latest.department].filter(Boolean).join(' • ')}</p>
        <blockquote className={`mt-5 whitespace-pre-wrap break-words border-l-4 pl-4 text-base leading-relaxed ${t.text} ${ui.pick('border-[#8AC8FF]', 'border-sky-400/50')}`}>
          {latest.message}
        </blockquote>
      </div>
    </article>
  );

  const timeline = () => (
    <section aria-labelledby="earlier-heading">
      <h2 id="earlier-heading" className={`mb-4 text-base ${t.title}`}>Previous winners</h2>
      <ol className={`relative ml-3 space-y-4 border-l-2 pl-6 ${ui.pick('border-[#D6E3F1]', 'border-white/10')}`}>
        {earlier.map((w, i) => (
          <li key={w.id} className="ann-rise relative" style={delay(i + 2)}>
            <span aria-hidden="true" className={`absolute -left-[33px] top-7 h-3.5 w-3.5 rounded-full border-2 bg-[#349dff] ${ui.pick('border-white', 'border-[#0A0D13]')}`} />
            <article className={`flex flex-wrap items-start gap-4 p-5 transition duration-300 hover:translate-x-1 hover:shadow-lg ${ui.card}`}>
              <Avatar person={w} name={w.employee_name} />
              <div className="min-w-[10rem] flex-1">
                <p className={`text-xs font-semibold ${t.tones.blue}`}>{monthLabel(w.month)}</p>
                <p className={`break-words ${t.title}`}>{w.employee_name}</p>
                <p className={`text-xs ${t.muted}`}>{w.department}</p>
                <p className={`mt-2 whitespace-pre-wrap break-words text-sm ${t.text}`}>{w.message}</p>
              </div>
              <WinnerActions winner={w} {...actions} />
            </article>
          </li>
        ))}
      </ol>
    </section>
  );

  const birthdayView = () => (
    <>
      <div className={`grid grid-cols-4 gap-2 p-3 sm:grid-cols-6 xl:grid-cols-12 ${ui.card}`} role="group" aria-label="Birthday month">
        {MONTHS.map((name, i) => (
          <button key={name} type="button" aria-pressed={month === i + 1} onClick={() => setMonth(i + 1)}
            className={`rounded-xl py-2 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 ${month === i + 1 ? `scale-105 shadow-md ${t.endBtn}` : t.segOff}`}>
            {name.slice(0, 3)}
          </button>
        ))}
      </div>

      {birthdaysLoading && (
        <div role="status" aria-label="Loading birthdays" className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className={`h-44 animate-pulse ${ui.card}`} />)}
        </div>
      )}
      {!birthdaysLoading && birthdays.length === 0 && <Empty icon={Cake} text="No birthdays in this month." />}

      <div key={month} className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {birthdays.map((b, i) => (
          <div key={b.id} style={delay(i)}
            className={`ann-pop group relative flex flex-col items-center p-5 text-center transition duration-300 hover:-translate-y-1.5 hover:shadow-xl ${ui.card}`}>
            <div className={`absolute right-3 top-3 rounded-xl px-2.5 py-1 ${ui.badge}`}>
              <p className="text-base font-bold leading-none">{b.day}</p>
              <p className="text-[10px] font-semibold">{MONTHS[b.month - 1].slice(0, 3)}</p>
            </div>
            <div className="mt-6 transition-transform duration-300 group-hover:rotate-3 group-hover:scale-110">
              <Avatar person={b} name={b.name} size="w-20 h-20 text-3xl" />
            </div>
            <p className={`mt-4 w-full truncate ${t.title}`}>{b.name}</p>
            <p className={`w-full truncate text-xs ${t.muted}`}>{b.department}</p>
          </div>
        ))}
      </div>
    </>
  );

  const body = () => {
    if (error) return <p role="alert" className={t.tones.rose}>{error}</p>;
    if (!data) return <PagePreloader loading />;
    return (
      <div className="mx-auto space-y-6">
        {hero()}

        <div key={tab} id="announcement-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="ann-rise space-y-6">
          {tab === 'winners' ? (
            <>
              {editing && (
                <div ref={formRef} className="ann-pop">
                  <WinnerForm
                    key={editing.id || 'new'}
                    winner={editing}
                    employees={employees}
                    currentMonth={currentMonth}
                    onSaved={() => { setEditing(null); load(); }}
                    onCancel={() => setEditing(null)}
                  />
                </div>
              )}
              {!latest && !editing && <Empty icon={Trophy} text="No winners announced yet." />}
              {latest && spotlight()}
              {earlier.length > 0 && timeline()}
            </>
          ) : birthdayView()}
        </div>
      </div>
    );
  };

  return (
    <>
      <style>{ANIMATIONS}</style>
      <DashboardHeader title="Announcements" subtitle="Birthdays and Employee of the Month" />
      <div className={`min-h-screen px-4 py-6 md:px-8 ${t.page}`}>{body()}</div>
    </>
  );
};

export default AnnouncementsPage;