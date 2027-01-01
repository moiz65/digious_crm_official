import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Camera, KeyRound, Lock, Moon, Sun, User } from 'lucide-react';
import PageLayout from '../components/PageLayout';
import CardHeader from '../components/CardHeader';
import { useAuth } from '../context/AuthContext';
import { usePasscode } from '../context/PasscodeContext';
import { config, getAuthHeaders } from '../config/api';
import { useTheme, tokens } from '../utils/theme';

const call = async (path, options = {}) => {
  const res = await fetch(`${config.FULL_API_URL}${path}`, {
    ...options,
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) throw new Error(body?.message || `Request failed (${res.status})`);
  return body;
};
const post = (path, data) => call(path, { method: 'POST', body: JSON.stringify(data) });

const INPUT = {
  light: 'border-[#D6E3F1] bg-white text-[#10243C] focus:border-[#1670C9] focus:ring-[#1670C9]/20',
  dark: 'border-white/10 bg-white/[0.04] text-slate-100 focus:border-sky-400 focus:ring-sky-400/20',
};

const Field = ({ label, ...props }) => {
  const { theme } = useTheme();
  return (
    <label className={`block text-sm font-medium ${tokens[theme].text}`}>
      {label}
      <input className={`mt-1.5 block min-h-11 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-4 disabled:opacity-60 ${INPUT[theme]}`} {...props} />
    </label>
  );
};

const Card = ({ icon, title, description, children }) => {
  const { theme } = useTheme();
  return (
    <section className={`ui-card overflow-hidden !p-0 ${tokens[theme].card}`}>
      <CardHeader icon={icon} title={title} description={description} />
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </section>
  );
};

const Submit = ({ busy, children }) => {
  const { theme } = useTheme();
  return (
    <button type="submit" disabled={busy} className={`rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${tokens[theme].endBtn}`}>
      {children}
    </button>
  );
};

/** A form whose values clear after a successful save. */
const useSubmit = (action) => {
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  const bind = (name) => ({
    value: values[name] || '',
    onChange: (e) => setValues((prev) => ({ ...prev, [name]: e.target.value })),
  });
  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      toast.success((await action(values)).message);
      setValues({});
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };
  return { bind, onSubmit, busy };
};

const matching = (a, b) => {
  if (a !== b) throw new Error('The two new entries do not match');
};

const Profile = () => {
  const { updateUser } = useAuth();
  const { theme } = useTheme();
  const t = tokens[theme];
  const [me, setMe] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => call('/me').then((b) => setMe(b.data)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  if (!me) return <Card icon={User} title="My profile"><p className={`text-sm ${t.muted}`}>{error || 'Loading…'}</p></Card>;

  const bind = (name) => ({ value: me[name] || '', onChange: (e) => setMe((prev) => ({ ...prev, [name]: e.target.value })) });
  const editable = me.isAdmin ? ['name', 'phone'] : ['phone', 'address', 'emergency_contact'];

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = await call('/me', { method: 'PUT', body: JSON.stringify(Object.fromEntries(editable.map((k) => [k, me[k] || '']))) });
      if (me.isAdmin) updateUser({ name: me.name.trim() });
      toast.success(body.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const upload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Choose an image under 5 MB'); return; }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const body = await post('/me/photo', { image_base64: reader.result });
        setMe((prev) => ({ ...prev, profile_photo: body.data.profile_photo }));
        toast.success('Photo updated');
      } catch (err) {
        toast.error(err.message);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <Card icon={User} title="My profile" description={me.isAdmin ? 'Your name and phone number' : 'Ask HR to change anything that is greyed out'}>
      {!me.isAdmin && (
        <div className="flex items-center gap-4">
          {me.profile_photo
            ? <img src={me.profile_photo} alt="" className="h-16 w-16 rounded-full object-cover" />
            : <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 text-xl font-bold text-white">{me.name?.charAt(0)}</span>}
          <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold focus-within:ring-4 ${t.iconBtn}`}>
            <Camera className="h-4 w-4" /> Change photo
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={upload} />
          </label>
        </div>
      )}
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name" {...bind('name')} disabled={!me.isAdmin} />
          <Field label="Email" value={me.email || ''} disabled />
          {!me.isAdmin && <Field label="Department" value={me.department || ''} disabled />}
          {!me.isAdmin && <Field label="Designation" value={me.designation || ''} disabled />}
          <Field label="Phone" maxLength={20} {...bind('phone')} />
          {!me.isAdmin && <Field label="Emergency contact" maxLength={255} {...bind('emergency_contact')} />}
        </div>
        {!me.isAdmin && <Field label="Address" maxLength={500} {...bind('address')} />}
        <Submit busy={saving}>Save profile</Submit>
      </form>
    </Card>
  );
};

const Password = () => {
  const form = useSubmit(async ({ current, next, again }) => {
    matching(next, again);
    return post('/me/password', { currentPassword: current, newPassword: next });
  });
  return (
    <Card icon={KeyRound} title="Login password">
      <form onSubmit={form.onSubmit} className="space-y-4">
        <Field label="Current password" type="password" autoComplete="current-password" required {...form.bind('current')} />
        <Field label="New password (8 characters or more)" type="password" autoComplete="new-password" minLength={8} required {...form.bind('next')} />
        <Field label="New password again" type="password" autoComplete="new-password" required {...form.bind('again')} />
        <Submit busy={form.busy}>Change password</Submit>
      </form>
    </Card>
  );
};

const PASSCODE = { type: 'password', autoComplete: 'off', minLength: 4, maxLength: 10, required: true };
const SECRET = { label: 'Current passcode or login password', type: 'password', autoComplete: 'off', required: true };

const Passcode = () => {
  const { lockEnabled, hasPasscode, refreshPasscodeStatus, setShowResetModal } = usePasscode();
  const { theme } = useTheme();
  const t = tokens[theme];

  const toggle = useSubmit(async ({ secret, passcode, again }) => {
    if (!hasPasscode) matching(passcode, again);
    const body = await post(
      lockEnabled ? '/passcode/disable' : '/passcode/enable',
      hasPasscode ? { secret } : { passcode },
    );
    await refreshPasscodeStatus();
    return body;
  });
  const change = useSubmit(async ({ secret, next, again }) => {
    matching(next, again);
    return post('/passcode/change', { secret, newPasscode: next });
  });

  return (
    <Card icon={Lock} title="Passcode lock" description="An extra passcode before salary, sales and other confidential pages">
      {lockEnabled === null ? <p className={`text-sm ${t.muted}`}>Loading…</p> : (
        <>
          <form onSubmit={toggle.onSubmit} className="space-y-4">
            <p className={`text-sm ${t.text}`}>The lock is <strong>{lockEnabled ? 'on' : 'off'}</strong>.</p>
            {hasPasscode ? <Field {...SECRET} {...toggle.bind('secret')} /> : (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="New passcode (4-10 characters)" {...PASSCODE} {...toggle.bind('passcode')} />
                <Field label="New passcode again" {...PASSCODE} {...toggle.bind('again')} />
              </div>
            )}
            <Submit busy={toggle.busy}>{lockEnabled ? 'Turn lock off' : 'Turn lock on'}</Submit>
          </form>
          {hasPasscode && (
            <form onSubmit={change.onSubmit} className={`space-y-4 border-t pt-4 ${theme === 'dark' ? 'border-white/10' : 'border-slate-200'}`}>
              <h3 className={`text-sm font-semibold ${t.text}`}>Change passcode</h3>
              <Field {...SECRET} {...change.bind('secret')} />
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="New passcode (4-10 characters)" {...PASSCODE} {...change.bind('next')} />
                <Field label="New passcode again" {...PASSCODE} {...change.bind('again')} />
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Submit busy={change.busy}>Change passcode</Submit>
                <button type="button" onClick={() => setShowResetModal(true)} className={`text-sm hover:underline ${t.muted}`}>
                  Forgot passcode? Reset with email code
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </Card>
  );
};

const Appearance = () => {
  const { theme, setTheme } = useTheme();
  const t = tokens[theme];
  return (
    <Card icon={Sun} title="Appearance" description="Saved on this browser">
      <div className="flex gap-3">
        {[['light', 'Light', Sun], ['dark', 'Dark', Moon]].map(([value, label, Icon]) => (
          <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${theme === value ? t.endBtn : t.iconBtn}`}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
    </Card>
  );
};

const MySettings = () => {
  const { ownRole } = useAuth();
  // Super Admin has a short profile, so the tall passcode card goes on that side to even the columns.
  const admin = ownRole === 'admin';
  return (
    <PageLayout title="My Settings" subtitle="Your profile, password and security" activeItem="my-settings">
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6"><Profile />{admin ? <Passcode /> : <Appearance />}</div>
        <div className="space-y-6"><Password />{admin ? <Appearance /> : <Passcode />}</div>
      </div>
    </PageLayout>
  );
};

export default MySettings;
