import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { endpoints, getAuthHeaders } from '../config/api';
import { useTheme, tokens } from '../utils/theme';
import { MODULES } from '../utils/moduleAccess';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });

const call = async (url, options = {}) => {
  const res = await fetch(url, { ...options, headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' } });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) throw new Error(body?.message || `Request failed (${res.status})`);
  return body.data;
};

/** Give one person whole modules without making a role, for good or until a date. */
export default function ModuleAccessDialog({ user, onClose }) {
  const { theme } = useTheme();
  const t = tokens[theme];
  const ref = useRef(null);
  const [grants, setGrants] = useState(null); // { module: 'YYYY-MM-DD' | '' }
  const [saving, setSaving] = useState(false);
  const url = `${endpoints.roles.base}/users/${user.id}/access`;

  const load = useCallback(async () => {
    try {
      const rows = await call(url);
      // Expired grants are dropped, so saving does not trip over their old dates.
      setGrants(Object.fromEntries(
        rows.filter((r) => !r.expires_on || r.expires_on >= today()).map((r) => [r.module, r.expires_on || '']),
      ));
    } catch (error) {
      toast.error(error.message);
      onClose();
    }
  }, [url, onClose]);

  useEffect(() => {
    ref.current?.showModal?.();
    load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    try {
      const modules = Object.entries(grants).map(([module, until]) => ({ module, expires_on: until || null }));
      await call(url, { method: 'PUT', body: JSON.stringify({ modules }) });
      toast.success(`Module access updated for ${user.name}`);
      onClose();
    } catch (error) {
      toast.error(error.message);
      setSaving(false);
    }
  };

  const toggle = (name) => setGrants(({ [name]: current, ...rest }) =>
    (current === undefined ? { ...rest, [name]: '' } : rest));

  return (
    <dialog
      ref={ref}
      onCancel={onClose}
      aria-labelledby="module-access-title"
      className={`w-[calc(100%-2rem)] max-w-lg rounded-2xl p-0 backdrop:bg-black/50 ${t.card}`}
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="module-access-title" className={`text-lg font-bold ${t.text}`}>Extra access for {user.name}</h2>
            <p className={`text-sm ${t.muted}`}>Only this person gets it. Leave the date empty to keep it until you remove it.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={`rounded-lg p-2 ${t.iconBtn}`}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {!grants ? (
          <div className="flex justify-center py-10"><Loader2 className={`h-6 w-6 animate-spin ${t.tones.blue}`} /></div>
        ) : (
          <ul className="mt-4 max-h-[55vh] space-y-2 overflow-y-auto">
            {Object.entries(MODULES).map(([name, module]) => (
              <li key={name} className="flex min-h-[2.75rem] flex-wrap items-center justify-between gap-2">
                <label className={`flex cursor-pointer items-center gap-3 text-sm font-semibold ${t.text}`}>
                  <input type="checkbox" className="h-4 w-4" checked={name in grants} onChange={() => toggle(name)} />
                  {module.label}
                </label>
                {name in grants && (
                  <label className={`flex items-center gap-2 text-xs ${t.muted}`}>
                    Until
                    <input
                      type="date"
                      min={today()}
                      value={grants[name]}
                      onChange={(e) => setGrants((prev) => ({ ...prev, [name]: e.target.value }))}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-slate-800"
                    />
                  </label>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={`rounded-lg px-4 py-2 text-sm font-semibold ${t.iconBtn}`}>Cancel</button>
          <button type="button" onClick={save} disabled={!grants || saving} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-40 ${t.endBtn}`}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save access
          </button>
        </div>
      </div>
    </dialog>
  );
}
