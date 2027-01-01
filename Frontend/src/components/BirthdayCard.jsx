import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cake, Megaphone, Trophy } from 'lucide-react';
import { endpoints, getAuthHeaders } from '../config/api';
import { useTheme, tokens } from '../utils/theme';
import { monthLabel, currentWinners } from '../utils/announcements';
import CardHeader from './CardHeader';

const load = (url) => fetch(url, { headers: getAuthHeaders() })
  .then((res) => res.json())
  .then((body) => {
    if (!body.success) throw new Error(body.message);
    return body.data;
  });

// Row styles that theme.js has no token for, built from its palette.
const rowStyles = {
  light: {
    normal: 'border-[#E0EAF5] bg-white',
    today: 'border-[#8AC8FF] bg-[#EAF4FF]',
  },
  dark: {
    normal: 'border-white/[0.08] bg-white/[0.03]',
    today: 'border-sky-400/50 bg-sky-400/10',
  },
};

// This month's announcements (Employee of the Month and birthdays), at the end of every dashboard.
const BirthdayCard = () => {
  const [data, setData] = useState(null);
  const { theme } = useTheme();
  const t = tokens[theme];
  const row = rowStyles[theme];

  useEffect(() => {
    load(endpoints.announcements.base)
      .then(async ({ today, winners }) => {
        const [, month, day] = today.split('-').map(Number);
        const rows = await load(endpoints.announcements.birthdays(month));
        const name = new Date(2000, month - 1, 1).toLocaleDateString('en-US', { month: 'short' });
        setData({
          winners: currentWinners(winners, today),
          birthdays: rows.map((b) => ({ ...b, isToday: b.day === day, when: `${b.day} ${name}` })),
        });
      })
      .catch((error) => console.warn('Announcements unavailable:', error.message));
  }, []);

  if (!data || (!data.winners.length && !data.birthdays.length)) return null;
  const { winners, birthdays } = data;
  const both = winners.length > 0 && birthdays.length > 0;
  const column = `mb-2 text-xs font-semibold uppercase tracking-wide ${t.muted}`;

  return (
    <div className={`ui-card mt-6 overflow-hidden !p-0 ${t.card}`}>
      <CardHeader icon={Megaphone} title="Announcements" description="This month">
        <Link to="/announcements" className={`text-sm font-semibold hover:underline ${t.tones.blue}`}>View all</Link>
      </CardHeader>
      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-3">
        {winners.length > 0 && (
          <section className={both ? '' : 'lg:col-span-3'}>
            <h3 className={column}>Employee of the Month</h3>
            <ul className={`grid max-h-44 grid-cols-1 gap-2 overflow-y-auto ${both ? '' : 'md:grid-cols-2 xl:grid-cols-3'}`} tabIndex={0} aria-label="Employee of the Month">
              {winners.map((winner) => (
                <li key={winner.id} className={`flex items-start gap-2 rounded-xl border p-2.5 ${row.today}`}>
                  <Trophy className={`mt-0.5 h-4 w-4 flex-shrink-0 ${t.tones.blue}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className={`truncate ${t.title}`}>{winner.employee_name}</p>
                    <p className={`truncate text-xs ${t.muted}`}>{[monthLabel(winner.month), winner.department].filter(Boolean).join(' · ')}</p>
                    {winner.message && <p className={`mt-1 line-clamp-2 break-words text-sm ${t.text}`} title={winner.message}>{winner.message}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {birthdays.length > 0 && (
          <section className={both ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <h3 className={column}>Birthdays ({birthdays.length})</h3>
            <ul className={`grid max-h-44 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 ${both ? '2xl:grid-cols-3' : 'lg:grid-cols-3 xl:grid-cols-4'}`} tabIndex={0} aria-label="Birthdays this month">
              {birthdays.map((b) => (
                <li key={b.id} className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${b.isToday ? row.today : row.normal}`}>
                  <div className="flex min-w-0 items-center gap-2">
                    <Cake className={`h-4 w-4 flex-shrink-0 ${t.tones.blue}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className={`truncate ${t.title}`} title={b.name}>{b.name}</p>
                      <p className={`truncate text-xs ${t.muted}`}>{b.department}</p>
                    </div>
                  </div>
                  <span className={`flex-shrink-0 text-sm font-semibold tabular-nums ${t.tones.blue}`}>{b.isToday ? 'Today 🎉' : b.when}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
};

export default BirthdayCard;
