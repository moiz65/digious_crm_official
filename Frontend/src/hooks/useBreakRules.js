import { useEffect, useState } from 'react';
import { Activity, Cigarette, Coffee, User, Utensils } from 'lucide-react';
import { endpoints } from '../config/api';

const ICONS = { Smoke: Cigarette, Dinner: Utensils, Washroom: User, Prayer: Activity };

/** The break types set in Settings → Break Rules, refreshed so an open screen follows the admin. */
export default function useBreakRules() {
  const [rules, setRules] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const load = () => fetch(endpoints.rules.breakRules)
      .then((res) => res.json())
      .then((body) => {
        if (cancelled || !body.success) return;
        setRules(body.data.map((r) => ({
          type: r.breakType,
          label: r.breakType,
          icon: ICONS[r.breakType] || Coffee,
          duration: r.limit,
          maxPerDay: r.maxPerDay,
        })));
      })
      .catch((error) => console.warn('Break rules unavailable:', error.message));
    load();
    const timer = setInterval(load, 15000);
    window.addEventListener('focus', load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, []);

  return rules;
}
