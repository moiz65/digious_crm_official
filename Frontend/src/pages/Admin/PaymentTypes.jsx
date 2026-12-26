// pages/Admin/PaymentTypes.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Plus, Edit, Trash2, X, Check, RefreshCw, Loader2,
  Banknote, Wallet, CreditCard, Coins, Smartphone, Search, XCircle, CheckCircle,
  Landmark, DollarSign, Zap, FilterX, Tag,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { confirmDialog } from '../../utils/confirm';
import { useTheme, tokens } from '../../utils/theme';

const API_BASE = process.env.REACT_APP_API_URL
  ? `${process.env.REACT_APP_API_URL}/api/${process.env.REACT_APP_API_VERSION || "v1"}`
  : "http://localhost:5000/api/v1";

// Icon mapping for payment types
const ICON_MAP = {
  'Bank Account': Banknote,
  'PayPal': Wallet,
  'Cash': Coins,
  'Credit Card': CreditCard,
  'Debit Card': CreditCard,
  'Bank Transfer': Landmark,
  'JazzCash': Smartphone,
  'EasyPaisa': Smartphone,
  'Crypto': Zap,
  'Default': DollarSign,
};

/* ------------------------------------------------------------------ */
/* Theme (same approach as AdminExpense)                               */
/* ------------------------------------------------------------------ */

const pageExt = {
  light: {
    line: "border-[#DCE7F3]",
    soft: "bg-[#F5F9FE]",
    input:
      "bg-white border border-[#CBDAEA] text-[#10243C] placeholder:text-slate-400 outline-none focus:border-[#1670C9] focus:ring-2 focus:ring-[#1670C9]/20",
    thead: "bg-[#F5F9FE] text-slate-500",
    rowHover: "hover:bg-[#F5F9FE]",
    btnPrimary:
      "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-[#CBDAEA] bg-white text-slate-700 hover:bg-[#F5F9FE]",
    btnDanger: "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
    errorBox: "border-rose-200 bg-rose-50 text-rose-700",
    okBox: "border-emerald-200 bg-emerald-50 text-emerald-700",
    iconBlue: "text-blue-600 hover:bg-blue-50",
    iconAmber: "text-amber-600 hover:bg-amber-50",
    iconRose: "text-rose-600 hover:bg-rose-50",
    iconGreen: "text-emerald-600 hover:bg-emerald-50",
    pillOn: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    pillOff: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dd: "shadow-xl shadow-slate-900/10",
  },
  dark: {
    line: "border-white/[0.08]",
    soft: "bg-white/[0.03]",
    input:
      "bg-[#11151D] border border-white/10 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20",
    thead: "bg-white/[0.03] text-slate-400",
    rowHover: "hover:bg-white/[0.04]",
    btnPrimary:
      "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]",
    btnDanger: "border border-rose-400/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
    errorBox: "border-rose-400/20 bg-rose-500/10 text-rose-300",
    okBox: "border-emerald-400/20 bg-emerald-500/10 text-emerald-300",
    iconBlue: "text-sky-300 hover:bg-white/10",
    iconAmber: "text-amber-300 hover:bg-white/10",
    iconRose: "text-rose-300 hover:bg-white/10",
    iconGreen: "text-emerald-300 hover:bg-white/10",
    pillOn: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
    pillOff: "bg-white/10 text-slate-300 ring-white/10",
    dd: "shadow-2xl shadow-black/50",
  },
};

const useT = () => {
  const { theme } = useTheme();
  return { T: { ...tokens[theme], ...pageExt[theme] } };
};

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

const Th = ({ children, className = "" }) => (
  <th className={`px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider ${className}`}>
    {children}
  </th>
);

const ActiveBadge = ({ active, T }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
      active ? T.pillOn : T.pillOff
    }`}
  >
    {active ? 'Active' : 'Inactive'}
  </span>
);

const IconBtn = ({ onClick, title, className, children }) => (
  <button onClick={onClick} title={title} aria-label={title} className={`rounded-lg p-2 transition ${className}`}>
    {children}
  </button>
);

const Banner = ({ kind, children, onClose, T }) => (
  <div
    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
      kind === "error" ? T.errorBox : T.okBox
    }`}
  >
    {kind === "error" ? <X className="h-4 w-4 shrink-0" /> : <Check className="h-4 w-4 shrink-0" />}
    <span className="min-w-0 flex-1">{children}</span>
    <button onClick={onClose} aria-label="Dismiss" className="shrink-0 hover:opacity-70">
      <X className="h-4 w-4" />
    </button>
  </div>
);

const Empty = ({ icon: Icon, title, text, T }) => (
  <div className="px-6 py-14 text-center">
    <Icon className={`mx-auto mb-3 h-10 w-10 ${T.faint}`} />
    <p className={`font-medium ${T.text}`}>{title}</p>
    <p className={`mt-1 text-sm ${T.muted}`}>{text}</p>
  </div>
);

const ModalShell = ({ title, subtitle, icon: Icon, onClose, maxWidth = "max-w-md", children }) => {
  const { T } = useT();

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`max-h-[92vh] w-full ${maxWidth} overflow-y-auto rounded-t-3xl shadow-2xl sm:rounded-3xl ${T.card}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-4 text-white sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className="rounded-lg bg-white/20 p-2">
                <Icon className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{title}</h2>
              {subtitle && <p className="truncate text-sm text-blue-100">{subtitle}</p>}
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 transition hover:bg-white/20">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

const FieldLabel = ({ children, required, T }) => (
  <label className={`mb-1.5 block text-sm font-semibold ${T.text}`}>
    {children} {required && <span className="text-rose-500">*</span>}
  </label>
);

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const PaymentTypes = ({ paymentTypes, setPaymentTypes, fetchPaymentTypes }) => {
  const { T } = useT();

  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    icon: 'Default',
    color: '#3B82F6',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const getToken = () => localStorage.getItem('token') || '';

  const fetchPaymentTypesData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/types/payment-types?include_inactive=true`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (data.success) {
        if (setPaymentTypes) setPaymentTypes(data.data);
      }
    } catch (err) {
      console.error('Error fetching payment types:', err);
      toast.error('Failed to load payment types');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!paymentTypes || paymentTypes.length === 0) {
      fetchPaymentTypesData();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const url = editingType
        ? `${API_BASE}/types/payment-types/${editingType.id}`
        : `${API_BASE}/types/payment-types`;
      const method = editingType ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(editingType ? 'Payment type updated!' : 'Payment type created!');
        setShowModal(false);
        setEditingType(null);
        setFormData({ name: '', description: '', icon: 'Default', color: '#3B82F6' });
        if (fetchPaymentTypes) {
          fetchPaymentTypes();
        } else {
          fetchPaymentTypesData();
        }
      } else {
        setError(data.message || 'Failed to save');
        toast.error(data.message || 'Failed to save');
      }
    } catch (err) {
      console.error('Error saving payment type:', err);
      setError('Something went wrong');
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (type) => {
    if (!(await confirmDialog(`Delete payment type "${type.name}"?`))) return;

    try {
      const res = await fetch(`${API_BASE}/types/payment-types/${type.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Payment type deleted!');
        if (fetchPaymentTypes) {
          fetchPaymentTypes();
        } else {
          fetchPaymentTypesData();
        }
      } else {
        toast.error(data.message || 'Failed to delete');
      }
    } catch (err) {
      console.error('Error deleting payment type:', err);
      toast.error('Something went wrong');
    }
  };

  const toggleActive = async (type) => {
    try {
      const res = await fetch(`${API_BASE}/types/payment-types/${type.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ is_active: type.is_active ? 0 : 1 }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(type.is_active ? 'Payment type deactivated' : 'Payment type activated');
        if (fetchPaymentTypes) {
          fetchPaymentTypes();
        } else {
          fetchPaymentTypesData();
        }
      }
    } catch (err) {
      console.error('Error toggling payment type:', err);
      toast.error('Failed to update');
    }
  };

  const openEdit = (type) => {
    setEditingType(type);
    setFormData({
      name: type.name,
      description: type.description || '',
      icon: type.icon || 'Default',
      color: type.color || '#3B82F6',
    });
    setShowModal(true);
  };

  const getIconComponent = (iconName) => ICON_MAP[iconName] || ICON_MAP['Default'];

  const filteredPaymentTypes =
    paymentTypes?.filter(
      (type) =>
        type.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (type.description || '').toLowerCase().includes(searchQuery.toLowerCase()),
    ) || [];

  if (loading) {
    return (
      <div className={`flex items-center justify-center gap-3 rounded-2xl p-12 ${T.card}`}>
        <RefreshCw className={`h-6 w-6 animate-spin ${T.tones.blue}`} />
        <span className={`text-base ${T.muted}`}>Loading payment types…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${T.title}`}>
            Payment Types
          </h1>
          <p className={`mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm ${T.muted}`}>
            <span className="flex items-center gap-1.5">
              <CreditCard className="h-4 w-4" />
              Manage payment methods available for expenses
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={fetchPaymentTypesData}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${T.btnGhost}`}
          >
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={() => {
              setEditingType(null);
              setFormData({ name: '', description: '', icon: 'Default', color: '#3B82F6' });
              setShowModal(true);
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${T.btnPrimary}`}
          >
            <Plus className="h-4 w-4" />
            Add Payment Type
          </button>
        </div>
      </div>

      {/* Search + stats */}
      <section className={`rounded-2xl ${T.card}`}>
        <div className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
            <div className="relative">
              <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${T.muted}`} htmlFor="pt-search">
                Search
              </label>
              <Search className={`pointer-events-none absolute bottom-3 left-3.5 h-4 w-4 ${T.muted}`} />
              <input
                id="pt-search"
                type="text"
                placeholder="Search payment types…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full rounded-xl py-2.5 pl-10 pr-9 text-sm font-medium ${T.input}`}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className={`absolute bottom-2.5 right-3 hover:opacity-70 ${T.muted}`}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${T.runningChip}`}>
              {filteredPaymentTypes.length} records
            </span>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className={`flex items-center gap-1.5 text-sm font-medium transition hover:opacity-70 ${T.text}`}
              >
                <FilterX className="h-4 w-4" /> Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Phones: cards in 2-column grid */}
      <div className="grid grid-cols-2 gap-3 md:hidden">
        {filteredPaymentTypes.length === 0 ? (
          <div className={`col-span-2 rounded-2xl ${T.card}`}>
            <Empty
              T={T}
              icon={CreditCard}
              title="No payment types found"
              text={searchQuery ? 'Try a different search.' : 'Click "Add Payment Type" to create one.'}
            />
          </div>
        ) : (
          filteredPaymentTypes.map((type) => {
            const IconComponent = getIconComponent(type.icon);
            return (
              <div
                key={type.id}
                className={`rounded-2xl p-3 ${T.card} ${!type.is_active ? 'opacity-60' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{ background: type.color + '22' }}
                  >
                    <IconComponent className="h-4 w-4" style={{ color: type.color || '#3B82F6' }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-semibold ${T.title}`}>{type.name}</p>
                    <p className={`text-[10px] ${T.muted}`}>ID #{type.id}</p>
                  </div>
                  <ActiveBadge T={T} active={!!type.is_active} />
                </div>

                {type.description && (
                  <p className={`mt-2 line-clamp-2 text-xs ${T.text}`}>{type.description}</p>
                )}

                <div className={`mt-3 flex items-center justify-end gap-1 border-t pt-3 ${T.line}`}>
                  <IconBtn
                    onClick={() => toggleActive(type)}
                    title={type.is_active ? 'Deactivate' : 'Activate'}
                    className={type.is_active ? T.iconAmber : T.iconGreen}
                  >
                    {type.is_active ? <XCircle size={14} /> : <CheckCircle size={14} />}
                  </IconBtn>
                  <IconBtn onClick={() => openEdit(type)} title="Edit" className={T.iconBlue}>
                    <Edit size={14} />
                  </IconBtn>
                  <IconBtn onClick={() => handleDelete(type)} title="Delete" className={T.iconRose}>
                    <Trash2 size={14} />
                  </IconBtn>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Tablet / desktop: table */}
      <div className={`hidden overflow-hidden rounded-2xl md:block ${T.card}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className={T.thead}>
              <tr>
                <Th>Payment Type</Th>
                <Th>Description</Th>
                <Th>Status</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className={`divide-y ${T.line}`}>
              {filteredPaymentTypes.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <Empty
                      T={T}
                      icon={CreditCard}
                      title="No payment types found"
                      text={searchQuery ? 'Try a different search.' : 'Click "Add Payment Type" to create one.'}
                    />
                  </td>
                </tr>
              ) : (
                filteredPaymentTypes.map((type) => {
                  const IconComponent = getIconComponent(type.icon);
                  return (
                    <tr
                      key={type.id}
                      className={`transition-colors ${T.rowHover} ${!type.is_active ? 'opacity-60' : ''}`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                            style={{ background: type.color + '22' }}
                          >
                            <IconComponent className="h-5 w-5" style={{ color: type.color || '#3B82F6' }} />
                          </div>
                          <div>
                            <p className={`text-sm font-semibold ${T.title}`}>{type.name}</p>
                            <p className={`text-xs ${T.muted}`}>ID #{type.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`px-5 py-3.5 text-sm ${T.text}`}>
                        {type.description || <span className={T.faint}>—</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        <ActiveBadge T={T} active={!!type.is_active} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1">
                          <IconBtn
                            onClick={() => toggleActive(type)}
                            title={type.is_active ? 'Deactivate' : 'Activate'}
                            className={type.is_active ? T.iconAmber : T.iconGreen}
                          >
                            {type.is_active ? <XCircle size={16} /> : <CheckCircle size={16} />}
                          </IconBtn>
                          <IconBtn onClick={() => openEdit(type)} title="Edit" className={T.iconBlue}>
                            <Edit size={16} />
                          </IconBtn>
                          <IconBtn onClick={() => handleDelete(type)} title="Delete" className={T.iconRose}>
                            <Trash2 size={16} />
                          </IconBtn>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredPaymentTypes.length > 0 && (
        <p className={`flex flex-wrap gap-x-6 gap-y-1 px-1 text-sm ${T.muted}`}>
          <span>
            <strong className={T.title}>{paymentTypes?.filter((c) => c.is_active).length || 0}</strong> active
          </span>
          <span>
            <strong className={T.title}>{paymentTypes?.filter((c) => !c.is_active).length || 0}</strong> inactive
          </span>
          <span>
            <strong className={T.title}>{paymentTypes?.length || 0}</strong> total
          </span>
        </p>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <ModalShell
          title={editingType ? 'Edit Payment Type' : 'Add Payment Type'}
          subtitle={editingType ? 'Update payment method' : 'Create a new payment method'}
          icon={CreditCard}
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
            {error && (
              <div className={`rounded-lg border px-3 py-2.5 text-sm ${T.errorBox}`}>{error}</div>
            )}

            <div>
              <FieldLabel T={T} required>Name</FieldLabel>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Bank Transfer, Wise, JazzCash..."
                className={`w-full rounded-xl px-4 py-3 text-sm ${T.input}`}
                required
              />
            </div>

            <div>
              <FieldLabel T={T}>Description</FieldLabel>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
                className={`w-full rounded-xl px-4 py-3 text-sm ${T.input}`}
              />
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className={`flex-1 rounded-xl py-3 text-sm font-semibold transition ${T.btnGhost}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`flex-1 rounded-xl py-3 text-sm font-semibold transition disabled:opacity-60 ${T.btnPrimary}`}
              >
                {saving ? 'Saving…' : editingType ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};

export default PaymentTypes;