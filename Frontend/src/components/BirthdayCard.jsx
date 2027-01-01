import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cake } from 'lucide-react';
import { endpoints, getAuthHeaders } from '../config/api';
import { useTheme, tokens } from '../utils/theme';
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

// Today's and this month's remaining birthdays, for the HR and Super Admin dashboards.
const BirthdayCard = () => {
  const [list, setList] = useState(null);
  const { theme } = useTheme();
  const t = tokens[theme];
  const row = rowStyles[theme];

  useEffect(() => {
    load(endpoints.announcements.base)
      .then(async ({ today }) => {
        const [, month, day] = today.split('-').map(Number);
        const rows = await load(endpoints.announcements.birthdays(month));
        const name = new Date(2000, month - 1, 1).toLocaleDateString('en-US', { month: 'short' });
        setList(rows.filter((b) => b.day >= day).map((b) => ({ ...b, isToday: b.day === day, when: `${b.day} ${name}` })));
      })
      .catch((error) => console.warn('Birthdays unavailable:', error.message));
  }, []);

  if (!list) return null;

  return (
    <div className={`ui-card mb-8 ${t.card}`}>
      <CardHeader icon={Cake} title="Birthdays" description="Today and the rest of this month">
        <Link to="/announcements" className={`text-sm font-semibold hover:underline ${t.tones.blue}`}>View all</Link>
      </CardHeader>
      {list.length === 0 ? (
        <p className={`text-sm ${t.muted}`}>No more birthdays this month.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-48 overflow-y-auto">
          {list.map((b) => (
            <li key={b.id} className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${b.isToday ? row.today : row.normal}`}>
              <div className="min-w-0">
                <p className={`truncate ${t.title}`}>{b.name}</p>
                <p className={`truncate text-xs ${t.muted}`}>{b.department}</p>
              </div>
              <span className={`flex-shrink-0 text-sm font-semibold tabular-nums ${t.tones.blue}`}>{b.isToday ? 'Today 🎉' : b.when}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default BirthdayCard;