import { useEffect, useState } from 'react';
import { endpoints, getAuthHeaders } from '../config/api';

// Names from Settings > Organization. `fallback` shows while loading or if the request fails.
export const useOrgNames = (kind, fallback) => {
  const [names, setNames] = useState(fallback);

  useEffect(() => {
    let cancelled = false;
    fetch(endpoints.settings[kind], { headers: getAuthHeaders() })
      .then((res) => res.json())
      .then((body) => {
        const next = body.success ? body.data.map((row) => row.name).filter(Boolean) : [];
        if (!cancelled && next.length) setNames(next);
      })
      .catch((error) => console.warn(`Could not load ${kind}:`, error.message));
    return () => {
      cancelled = true;
    };
  }, [kind]);

  return names;
};
