import { NotificationBell } from './Notifications';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { confirmDialog } from '../utils/confirm';
import { useTheme } from '../utils/theme';
import {
  LayoutDashboard,
  Calendar,
  User,
  FileText,
  Wallet,
  LogOut,
  ChevronsLeft,
  ChevronsRight,
  DollarSign,
  ClipboardCheck,
  Banknote,
  Monitor,
  Menu,
  Sun,
  Moon,
  X,
  Megaphone
} from 'lucide-react';

/**
 * Responsive layout
 *  - < 768px   : slide-in drawer (floating menu button, top-left).
 *  - 768-1023  : slim floating icon rail (always collapsed)
 *  - >= 1024   : floating sidebar card, collapsible via isCollapsed / setIsCollapsed
 */

const GROUP_ORDER = ['Workspace', 'Finance', 'Account'];

const bpOf = (w) => (w < 768 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop');

const S = {
  light: {
    card: 'bg-white/95 border-blue-100 shadow-xl shadow-blue-900/10',
    divider: 'border-blue-100',
    brand: 'text-slate-900',
    name: 'text-slate-800',
    sub: 'text-slate-500',
    heading: 'text-slate-400',
    ghost: 'text-slate-500 hover:bg-blue-50 hover:text-blue-700',
    navOff: 'text-slate-600 hover:bg-blue-50 hover:text-blue-700',
    navIconOff: 'text-blue-500',
    profile: 'bg-blue-50',
    seg: 'bg-blue-50',
    segOn: 'bg-white text-blue-700 shadow-sm',
    segOff: 'text-slate-500 hover:text-slate-800',
    logout: 'text-red-600 hover:bg-red-50',
    copy: 'text-slate-400',
  },
  dark: {
    card: 'bg-slate-900 border-slate-800 shadow-2xl shadow-black/40',
    divider: 'border-slate-800',
    brand: 'text-white',
    name: 'text-white',
    sub: 'text-slate-400',
    heading: 'text-slate-500',
    ghost: 'text-slate-400 hover:bg-slate-800 hover:text-cyan-300',
    navOff: 'text-slate-400 hover:bg-slate-800 hover:text-white',
    navIconOff: 'text-blue-400',
    profile: 'bg-slate-800',
    seg: 'bg-slate-800',
    segOn: 'bg-slate-950 text-cyan-300 shadow-sm',
    segOff: 'text-slate-400 hover:text-slate-100',
    logout: 'text-rose-300 hover:bg-rose-500/15',
    copy: 'text-slate-600',
  },
};

const ACTIVE = 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/30';

const EmployeeSidebar = ({
  isCollapsed = false,
  setIsCollapsed = () => {},
  activeItem,
  setActiveItem = () => {},
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logoutNoCheckout, user } = useAuth();
  const { isDark, setTheme } = useTheme();
  const s = isDark ? S.dark : S.light;

  const [bp, setBp] = useState(() => (typeof window === 'undefined' ? 'desktop' : bpOf(window.innerWidth)));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const touchStartX = useRef(null);

  const isMobile = bp === 'mobile';
  const isDesktop = bp === 'desktop';
  const collapsed = bp === 'tablet' || (isDesktop && isCollapsed);

  const isOpsManager = user?.designation?.trim().toLowerCase() === 'operations manager';

  const menuItems = useMemo(
    () => [
      {
        id: 'dashboard',
        group: 'Workspace',
        icon: LayoutDashboard,
        label: 'Dashboard',
        path: isOpsManager ? '/operations-manager/dashboard' : '/employee/dashboard',
      },
      { id: 'attendance', group: 'Workspace', icon: Calendar, label: 'Attendance', path: '/employee/attendance' },
      {
        id: 'corrections',
        group: 'Workspace',
        icon: ClipboardCheck,
        label: 'Corrections',
        path: '/employee/attendance-corrections',
      },
      { id: 'applications', group: 'Workspace', icon: FileText, label: 'Applications', path: '/employee/applications' },
      { id: 'memos', group: 'Workspace', icon: FileText, label: 'Memos', path: '/employee/memos' },
      // Sales menu only visible for Sales department employees
      ...(user?.department === 'Sales'
        ? [{ id: 'sales', group: 'Workspace', icon: DollarSign, label: 'Sales', path: '/employee/sales' }]
        : []),
      ...(isOpsManager
        ? [
            {
              id: 'desktop-monitor',
              group: 'Workspace',
              icon: Monitor,
              label: 'Desktop Monitor',
              path: '/operations-manager/desktop-monitor',
            },
            { id: 'expenses', group: 'Finance', icon: Wallet, label: 'Expense', path: '/operations-manager/expenses' },
          ]
        : []),
      { id: 'payroll', group: 'Finance', icon: Wallet, label: 'Payroll', path: '/employee/payroll' },
      { id: 'advances', group: 'Finance', icon: Banknote, label: 'Advances & Loans', path: '/employee/advances' },
      { id: 'profile', group: 'Account', icon: User, label: 'My Profile', path: '/employee/profile' },
    ],
    [user?.department, isOpsManager],
  );
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  const menuItems = useMemo(() => [
    {
      id: 'dashboard',
      icon: LayoutDashboard,
      label: 'My Dashboard',
      path: user?.designation?.trim().toLowerCase() === 'operations manager'
        ? '/operations-manager/dashboard'
        : '/employee/dashboard',
      children: user?.designation?.trim().toLowerCase() === 'operations manager'
        ? [{ id: 'my-attendance', icon: Calendar, label: 'My Attendance', path: '/employee/dashboard' }]
        : []
    },
    { id: 'attendance', icon: Calendar, label: 'Attendance', path: '/employee/attendance' },
    { id: 'profile', icon: User, label: 'My Profile', path: '/employee/profile' },
    // Sales menu only visible for Sales department employees
    ...(user?.department === 'Sales' ? [{ id: 'sales', icon: DollarSign, label: 'Sales', path: '/employee/sales' }] : []),
    ...(user?.designation?.trim().toLowerCase() === 'operations manager'
      ? [
        { id: 'expenses', icon: Wallet, label: 'Expense', path: '/operations-manager/expenses' },
        { id: 'desktop-monitor', icon: Monitor, label: 'Desktop Monitor', path: '/operations-manager/desktop-monitor' }
      ]
      : []),
    { id: 'corrections', icon: ClipboardCheck, label: 'Corrections', path: '/employee/attendance-corrections' },
    { id: 'applications', icon: FileText, label: 'Applications', path: '/employee/applications' },
    { id: 'memos', icon: FileText, label: 'Memos', path: '/employee/memos' },
    { id: 'announcements', icon: Megaphone, label: 'Announcements', path: '/announcements' },
    { id: 'payroll', icon: Wallet, label: 'My Payroll', path: '/employee/payroll' },
    { id: 'advances', icon: Banknote, label: 'Advances & Loans', path: '/employee/advances' },
    // { id: 'settings', icon: FileText, label: 'Settings', path: '/employee/settings' }
  ], [user?.department, user?.designation]);

  // Detect mobile screen
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile) {
        // On desktop, ensure sidebar is visible
        setIsCollapsed(false);
      } else {
        // On mobile, collapse by default
        setIsCollapsed(true);
      }
    };

  const groups = GROUP_ORDER.map((name) => ({
    name,
    items: menuItems.filter((i) => i.group === name),
  })).filter((g) => g.items.length > 0);

  const displayName = user?.name || user?.username || user?.email || 'Employee';
  const initial = String(displayName).charAt(0).toUpperCase();

  /* ---------------------------- effects ---------------------------- */

  useEffect(() => {
    const onResize = () => setBp(bpOf(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Keep activeItem in sync with the current route
  useEffect(() => {
    menuItems.forEach((item) => {
      if (item.path && location.pathname === item.path) setActiveItem(item.id);
    const currentPath = location.pathname;
    
    // Check menu items
    menuItems.flatMap(item => [item, ...(item.children || [])]).forEach(item => {
      if (item.path && currentPath === item.path) {
        setActiveItem(item.id);
      }
    });
  }, [location.pathname, menuItems, setActiveItem]);

  // Close the drawer on route change, Escape, or when leaving the mobile breakpoint
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMobile) setDrawerOpen(false);
  }, [isMobile]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Lock page scroll while the drawer is open
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  /* ---------------------------- handlers --------------------------- */

  const isItemActive = (item) => activeItem === item.id || location.pathname === item.path;

  const handleNavigation = (item) => {
    setActiveItem(item.id);
    navigate(item.path);
    setDrawerOpen(false);
  };

  const handleLogout = async () => {
    if (!(await confirmDialog('Are you sure you want to logout?', { confirmText: 'Logout', type: 'warning' }))) return;

    try {
      const token = localStorage.getItem('token') || localStorage.getItem('authToken');
      await logoutNoCheckout(!!token);
    } catch (err) {
      console.error('Logout failed:', err);
    } finally {
      navigate('/login', { replace: true });
      setTimeout(() => {
        if (window.location.pathname !== '/login') window.location.href = '/login';
      }, 250);
    }
  };

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchStartX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (dx < -60) setDrawerOpen(false);

  const isItemActive = (item) => {
    const currentItem = menuItems.flatMap(menuItem => [menuItem, ...(menuItem.children || [])])
      .find(menuItem => menuItem.path === location.pathname);
    return currentItem ? currentItem.id === item.id : activeItem === item.id;
  };

  const renderMenuItem = (item, isChild = false) => {
    const Icon = item.icon;
    const active = isItemActive(item);

    return (
      <button
        key={item.id}
        onClick={() => handleNavigation(item)}
        className={`
          w-full flex items-center rounded-xl px-4 py-3 text-sm font-medium transition-all duration-300 relative
          backdrop-blur-sm border
          ${active
            ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/30 border-transparent transform -translate-y-0.5'
            : 'bg-white/60 text-slate-700 border-blue-200/40 hover:bg-white/80 hover:border-blue-300 hover:shadow-md'
          }
          ${(isCollapsed && !isMobile) ? 'justify-center' : 'justify-start'}
          ${isChild && (!isCollapsed || isMobile) ? 'pl-6' : ''}
        `}
        title={item.label}
        aria-current={active ? 'page' : undefined}
      >
        <Icon className={`h-5 w-5 flex-shrink-0 ${(isCollapsed && !isMobile) ? '' : 'mr-3'} ${active ? 'text-white' : 'text-blue-500'}`} />
        {(!isCollapsed || isMobile) && (
          <span className="font-semibold text-left">{item.label}</span>
        )}
        {isCollapsed && !isMobile && active && (
          <span className="absolute -right-1 top-1/2 transform -translate-y-1/2 w-1.5 h-8 bg-blue-500 rounded-l shadow-lg"></span>
        )}
      </button>
    );
  };

  /* ----------------------------- pieces ---------------------------- */

  const themeControl = (isCollapsedView) =>
    isCollapsedView ? (
      <button
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className={`flex h-10 w-full items-center justify-center rounded-xl transition ${s.ghost}`}
      >
        {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </button>
    ) : (
      <div className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${s.seg}`} role="group" aria-label="Theme">
        {[
          { id: 'light', label: 'Light', Icon: Sun },
          { id: 'dark', label: 'Dark', Icon: Moon },
        ].map(({ id, label, Icon }) => {
          const on = (id === 'dark') === isDark;
          return (
            <button
              key={id}
              onClick={() => setTheme(id)}
              aria-pressed={on}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                on ? s.segOn : s.segOff
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          );
        })}
      </div>
    );

  const renderBody = (isCollapsedView, inDrawer) => (
    <div className="flex h-full min-h-0 flex-col">
      {/* header */}
      <div
        className={`flex shrink-0 items-center ${isCollapsedView ? 'flex-col gap-2 px-2 pb-3 pt-4' : 'justify-between px-4 pb-3 pt-4'}`}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 text-sm font-bold text-white shadow-md shadow-blue-500/30">
            D
          </span>
          {!isCollapsedView && <span className={`text-sm font-semibold tracking-tight ${s.brand}`}>Digious CRM</span>}
        </div>

        {inDrawer && (
          <button
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${s.ghost}`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {isDesktop && (
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${s.ghost}`}
          >
            {isCollapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* profile */}
      <div className="shrink-0 px-3 pb-2">
        <div
          className={`flex items-center rounded-2xl ${s.profile} ${isCollapsedView ? 'justify-center p-2' : 'gap-3 p-3'}`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-sm font-semibold text-white shadow-md shadow-blue-500/30">
            {initial}
          </div>
          {!isCollapsedView && (
            <>
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-semibold ${s.name}`}>{displayName}</p>
                <p className={`truncate text-xs ${s.sub}`}>{user?.designation || 'Employee'}</p>
              </div>
        {/* User Profile */}
        <div className={`p-4 border-b border-blue-200/40 ${isMobile ? 'pt-16' : ''}`}>
          {!isCollapsed || isMobile ? (
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center text-white font-semibold text-lg shadow-lg shadow-blue-500/30">
                {String(user?.name || user?.username || user?.email || 'Employee').charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">{user?.name || user?.email || 'Employee'}</p>
                <p className="text-xs text-slate-500 truncate">Employee</p>
              </div>
              <NotificationBell />
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center text-white font-semibold text-lg shadow-lg shadow-blue-500/30">
                {String(user?.name || user?.username || user?.email || 'Employee').charAt(0).toUpperCase()}
              </div>
              <NotificationBell />
              {/* Desktop Expand Button (only visible when collapsed) */}
              <button
                title="Notifications"
                className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition ${s.ghost}`}
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* nav */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {groups.map((group, gi) => (
          <div key={group.name} className={gi > 0 ? 'mt-3' : ''}>
            {isCollapsedView ? (
              gi > 0 && <div className={`mx-2 mb-2 border-t ${s.divider}`} />
            ) : (
              <p className={`mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] ${s.heading}`}>
                {group.name}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigation(item)}
                    title={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={`flex w-full items-center rounded-xl text-sm font-semibold transition ${
                      isCollapsedView ? 'h-10 justify-center' : 'gap-3 px-3 py-2.5'
                    } ${active ? ACTIVE : s.navOff}`}
                  >
                    <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-white' : s.navIconOff}`} />
                    {!isCollapsedView && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto py-6">
          <div className="space-y-2 px-4">
            {menuItems.map((item) => (
              <div key={item.id}>
                {renderMenuItem(item)}
                {item.children?.length > 0 && (
                  <div className={`mt-2 space-y-2 ${(!isCollapsed || isMobile) ? 'ml-4' : ''}`}>
                    {item.children.map(child => renderMenuItem(child, true))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </nav>

      {/* footer */}
      <div className={`shrink-0 space-y-2 border-t p-3 ${s.divider}`}>
        {themeControl(isCollapsedView)}
        <button
          onClick={handleLogout}
          title="Logout"
          className={`flex w-full items-center rounded-xl text-sm font-semibold transition ${s.logout} ${
            isCollapsedView ? 'h-10 justify-center' : 'gap-3 px-3 py-2.5'
          }`}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {!isCollapsedView && <span>Logout</span>}
        </button>
        {!isCollapsedView && <p className={`pt-1 text-center text-[11px] ${s.copy}`}>© 2026 Digious CRM</p>}
      </div>
    </div>
  );

  /* ----------------------------- render ---------------------------- */

  // Phones: floating menu button + drawer
  if (isMobile) {
    return (
      <>
        <button
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
          className="fixed left-3 top-3 z-40 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/30 transition active:scale-95"
          style={{ marginTop: 'env(safe-area-inset-top)' }}
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className={`fixed inset-0 z-50 ${drawerOpen ? '' : 'pointer-events-none'}`} aria-hidden={!drawerOpen}>
          <div
            onClick={() => setDrawerOpen(false)}
            className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${
              drawerOpen ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <aside
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            className={`absolute inset-y-0 left-0 w-[85%] max-w-xs rounded-r-3xl border-r transition-transform duration-300 ease-out ${s.card} ${
              drawerOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
            style={{
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
          >
            {renderBody(false, true)}
          </aside>
        </div>
      </>
    );
  }

  // Tablet rail + desktop sidebar: floating card
  return (
    <aside
      className={`sticky h-[calc(100dvh)] shrink-0 overflow-hidden border transition-[width] duration-300 ease-in-out ${s.card} ${
        collapsed ? 'w-[76px]' : 'w-64'
      }`}
    >
      {renderBody(collapsed, false)}
    </aside>
  );
};

export default EmployeeSidebar;