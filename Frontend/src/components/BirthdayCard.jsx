import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cake } from 'lucide-react';
import { endpoints, getAuthHeaders } from '../config/api';
import CardHeader from './CardHeader';

const load = (url) => fetch(url, { headers: getAuthHeaders() })
  .then((res) => res.json())
  .then((body) => {
    if (!body.success) throw new Error(body.message);
    return body.data;
  });

// Today's and this month's remaining birthdays, for the HR and Super Admin dashboards.
const BirthdayCard = () => {
  const [list, setList] = useState(null);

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
    <div className="ui-card mb-8">
      <CardHeader icon={Cake} title="Birthdays" description="Today and the rest of this month">
        <Link to="/announcements" className="text-sm font-semibold text-blue-600 hover:underline">View all</Link>
      </CardHeader>
      {list.length === 0 ? (
        <p className="text-sm text-slate-500">No more birthdays this month.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-48 overflow-y-auto">
          {list.map((b) => (
            <li key={b.id} className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${b.isToday ? 'border-blue-300 bg-blue-50' : 'border-slate-200'}`}>
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{b.name}</p>
                <p className="truncate text-xs text-slate-500">{b.department}</p>
              </div>
              <span className="flex-shrink-0 text-sm font-semibold text-blue-700">{b.isToday ? 'Today 🎉' : b.when}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default BirthdayCard;
