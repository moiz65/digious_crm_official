import { NotificationBell } from './Notifications';
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { confirmDialog } from '../utils/confirm';
import { useTheme } from '../utils/theme';
import {
import { Megaphone,
  FileText,
  Settings,
  LogOut,
  ChevronRight,
  SheetIcon,
  BarChart3,
  Briefcase,
  ClipboardList,
  RefreshCw,
  Users,
  FileText,
  DollarSign,
  CreditCard,
  Wallet,
  Banknote,
  TrendingUp,
  Award,
  Calendar,
  Trophy,
  Receipt,
  Bell,
  LogOut,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Menu,
  Sun,
  Moon,
  X,
  MessageSquare,
  CreditCard,
  Wallet,
  Banknote,
  Phone,
  Shield,
  X,
  Menu,
  ChevronLeft,
  Receipt,
  Clock,
  Coffee,
  Fingerprint,
  Palmtree,
  Network,
} from 'lucide-react';

/**
 * Responsive layout (mirrors HrSidebar / AdminSidebar)
 *  - < 768px   : slide-in drawer (floating menu button, top-left)
 *  - 768-1023  : slim floating icon rail (always collapsed)
 *  - >= 1024   : floating sidebar card, collapsible via isCollapsed / setIsCollapsed
 */

const GROUP_ORDER = ['Overview', 'Business'];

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
    subOff: 'text-slate-500 hover:bg-blue-50 hover:text-blue-700',
    subIconOff: 'text-blue-400',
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
    subOff: 'text-slate-400 hover:bg-slate-800 hover:text-slate-100',
    subIconOff: 'text-blue-400',
    profile: 'bg-slate-800',
    seg: 'bg-slate-800',
    segOn: 'bg-slate-950 text-cyan-300 shadow-sm',
    segOff: 'text-slate-400 hover:text-slate-100',
    logout: 'text-rose-300 hover:bg-rose-500/15',
    copy: 'text-slate-600',
  },
};

const ACTIVE = 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/30';
const ACTIVE_SUB = 'bg-blue-600/90 text-white shadow-md shadow-blue-500/30';

// Route matches exactly, or is a nested route of the item (e.g. /employees/12)
const matchesPath = (current, path) =>
  !!path && (current === path || current.startsWith(`${path}/`));

const Sidebar = ({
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

  const [bp, setBp] = useState(() =>
    typeof window === 'undefined' ? 'desktop' : bpOf(window.innerWidth),
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState({}); // nothing open by default
  const touchStartX = useRef(null);

  const isMobile = bp === 'mobile';
  const isDesktop = bp === 'desktop';
  const collapsed = bp === 'tablet' || (isDesktop && isCollapsed);

  const menuItems = [
    // Overview
    { id: 'dashboard', group: 'Overview', icon: BarChart3, label: 'Dashboard', path: '/dashboard' },

    // Business
    // Announcements
    { id: 'announcements', label: 'Announcements', icon: Megaphone, path: '/announcements' },

    // Operations
    {
      id: 'operations',
      group: 'Business',
      icon: Briefcase,
      label: 'Operations',
      hasSubmenu: true,
      submenu: [
        { id: 'attendance', label: 'Attendance', path: '/attendance', icon: ClipboardList },
        { id: 'desktop-monitor', label: 'Desktop Monitor', path: '/admin/desktop-monitor', icon: RefreshCw },
        { id: 'employees', label: 'Employees', path: '/employees', icon: Users },
        { id: 'applications-memos', label: 'Applications', path: '/admin/applications', icon: FileText },
      ],
    },
    {
      id: 'finance',
      group: 'Business',
      icon: DollarSign,
      label: 'Finance',
      hasSubmenu: true,
      submenu: [
        { id: 'payroll', label: 'Payroll', path: '/admin/payroll', icon: CreditCard },
        { id: 'expenses', label: 'Expenses', path: '/expenses', icon: Wallet },
        { id: 'advances', label: 'Advances & Loans', path: '/admin/advances', icon: Banknote },
      ],
    },
    {
      id: 'business-development',
      group: 'Business',
      icon: TrendingUp,
      label: 'Sales Insights',
      hasSubmenu: true,
      submenu: [
        { id: 'sales', label: 'Sales', path: '/admin/sales', icon: TrendingUp },
        { id: 'customers', label: 'Customers', path: '/admin/customers', icon: Users },
        { id: 'sales-tiers', label: 'Sales Tiers', path: '/admin/sales-tiers', icon: Award },
        { id: 'sales-quarters', label: 'Sales Quarters', path: '/admin/sales-quarters', icon: Calendar },
        { id: 'sales-performance', label: 'Performance', path: '/admin/sales-performance', icon: Trophy },
        { id: 'sales-employees', label: 'Sales Employees', path: '/admin/sales-employees', icon: Users },
      ],
    },
    { id: 'invoice', group: 'Business', icon: Receipt, label: 'Invoice', path: '/admin/invoice' },

    // System Settings
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      children: [
        { id: 'company', label: 'Company Profile', icon: Settings, path: '/admin/settings/company' },
        { id: 'attendance-settings', label: 'Attendance Rules', icon: Clock, path: '/admin/settings/attendance' },
        { id: 'break-settings', label: 'Break Rules', icon: Coffee, path: '/admin/settings/breaks' },
        { id: 'user-roles', label: 'Roles & Permissions', icon: Shield, path: '/admin/roles' },
        { id: 'zk-devices', label: 'ZK Device', icon: Fingerprint, path: '/admin/settings/zk-devices' },
        { id: 'leave-policy', label: 'Leave Policy', icon: Palmtree, path: '/admin/settings/leave-policy' },
        { id: 'payroll', label: 'Payroll Rules', icon: Wallet, path: '/admin/settings/payroll' },
        { id: 'policies', label: 'Policies', icon: FileText, path: '/admin/settings/policies' },
        { id: 'org', label: 'Organization', icon: Network, path: '/admin/settings/org' },
        { id: 'holidays', label: 'Holidays', icon: Calendar, path: '/admin/settings/holidays' },
      ]
    },
  ];

  const groups = GROUP_ORDER.map((name) => ({
    name,
    items: menuItems.filter((i) => i.group === name),
  })).filter((g) => g.items.length > 0);

  const displayName = user?.name || user?.username || user?.email || 'Super Admin';
  const initial = String(displayName).charAt(0).toUpperCase();

  /* ---------------------------- effects ---------------------------- */

  useEffect(() => {
    const onResize = () => setBp(bpOf(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Sync active item + auto-expand the submenu that contains the current route
  useEffect(() => {
    const currentPath = location.pathname;
    menuItems.forEach((item) => {
      if (item.path && matchesPath(currentPath, item.path)) setActiveItem(item.id);
      if (item.submenu) {
        item.submenu.forEach((sub) => {
          if (matchesPath(currentPath, sub.path)) {
            setActiveItem(sub.id);
            setExpandedItems((prev) => (prev[item.id] ? prev : { ...prev, [item.id]: true }));
          }
        });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, setActiveItem]);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  // Close drawer when leaving mobile breakpoint
  useEffect(() => {
    if (!isMobile) setDrawerOpen(false);
  }, [isMobile]);

  // Collapsing the sidebar closes all dropdowns
  useEffect(() => {
    if (collapsed) setExpandedItems({});
  }, [collapsed]);

  // Escape to close drawer
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Lock body scroll while drawer open
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  /* ---------------------------- handlers --------------------------- */

  const isItemActive = (item) => {
    if (activeItem === item.id || matchesPath(location.pathname, item.path)) return true;
    if (item.submenu) {
      return item.submenu.some((sub) => sub.id === activeItem || matchesPath(location.pathname, sub.path));
    }
    return false;
  };

  const isSubItemActive = (sub) => activeItem === sub.id || matchesPath(location.pathname, sub.path);

  const handleNavigation = (item, isSubmenuItem = false) => {
    if (item.hasSubmenu && !isSubmenuItem) {
      if (collapsed) {
        if (isDesktop) {
          // Desktop rail: expand the sidebar and open this group
          setIsCollapsed(false);
          setExpandedItems({ [item.id]: true });
        } else {
          // Tablet rail can't expand: go to the group's first page
          const first = item.submenu[0];
          setActiveItem(first.id);
          navigate(first.path);
        }
        return;
      }
      setExpandedItems((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
      return;
    }

    setActiveItem(item.id);
    navigate(item.path);
    setDrawerOpen(false);
  };

  const handleLogout = async () => {
    if (
      !(await confirmDialog('Are you sure you want to logout?', {
        confirmText: 'Logout',
        type: 'warning',
      }))
    )
      return;

    try {
      await logoutNoCheckout(true);
    } catch (err) {
      console.warn('Logout encountered error', err);
    } finally {
      navigate('/login', { replace: true });
      setTimeout(() => {
        if (window.location.pathname !== '/login') window.location.href = '/login';
      }, 300);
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
        className={`flex shrink-0 items-center ${
          isCollapsedView ? 'flex-col gap-2 px-2 pb-3 pt-4' : 'justify-between px-4 pb-3 pt-4'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 text-sm font-bold text-white shadow-md shadow-blue-500/30">
            D
          </span>
          {!isCollapsedView && (
            <span className={`text-sm font-semibold tracking-tight ${s.brand}`}>Digious CRM</span>
          )}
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
          className={`flex items-center rounded-2xl ${s.profile} ${
            isCollapsedView ? 'justify-center p-2' : 'gap-3 p-3'
          }`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-sm font-semibold text-white shadow-md shadow-blue-500/30">
            {initial}
          </div>
          {!isCollapsedView && (
            <>
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-semibold ${s.name}`}>{displayName}</p>
                <p className={`truncate text-xs ${s.sub}`}>{user?.designation || 'Administrator'}</p>
              </div>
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
                const isExpanded = !!expandedItems[item.id];

                return (
                  <div key={item.id}>
                    {/* Parent item */}
                    <button
                      onClick={() => handleNavigation(item)}
                      title={item.label}
                      aria-current={active ? 'page' : undefined}
                      aria-expanded={item.hasSubmenu ? isExpanded : undefined}
                      className={`flex w-full items-center rounded-xl text-sm font-semibold transition ${
                        isCollapsedView ? 'h-10 justify-center' : 'gap-3 px-3 py-2.5'
                      } ${active ? ACTIVE : s.navOff}`}
                    >
                      <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-white' : s.navIconOff}`} />
                      {!isCollapsedView && (
                        <>
                          <span className="flex-1 truncate text-left">{item.label}</span>
                          {item.hasSubmenu &&
                            (isExpanded ? (
                              <ChevronDown className="h-4 w-4 shrink-0 opacity-80" />
                            ) : (
                              <ChevronRight className="h-4 w-4 shrink-0 opacity-80" />
                            ))}
                        </>
        {/* Render children if expanded and not collapsed */}
        {!isCollapsed && hasChildren && (
          <div
            className={`
              grid transition-all duration-300 ease-in-out
              ${isExpanded
                ? 'grid-rows-[1fr] opacity-100 translate-y-0'
                : isClosing
                  ? 'grid-rows-[0fr] opacity-0 -translate-y-4'
                  : 'grid-rows-[0fr] opacity-0'
              }
            `}
          >
            <div className="overflow-hidden min-h-0">
            <div className="pl-2 py-2 space-y-1">
              {item.children.map((child) => {
                const ChildIcon = child.icon;
                const isChildActiveValue = isChildActive(child);

                return (
                  <button
                    key={child.id}
                    onClick={() => handleChildClick(child, item.id)}
                    className={`
                      w-full flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200
                      ${isChildActiveValue
                        ? 'bg-blue-100/80 text-blue-700 border border-blue-300/50'
                        : 'text-slate-600 hover:bg-blue-100/50 hover:text-slate-800'
                      }
                    `}
                  >
                    <div className="flex items-center w-full">
                      <ChildIcon className="h-4 w-4 mr-3 opacity-70 flex-shrink-0" />
                      <span className="truncate text-left">{child.label}</span>
                      {isChildActiveValue && (
                        <ChevronRight className="h-3 w-3 ml-auto" />
                      )}
                    </button>

                    {/* Submenu (expanded view only) */}
                    {item.hasSubmenu && !isCollapsedView && isExpanded && (
                      <div className={`mt-1 space-y-1 pl-3 ${isDark ? 'border-l border-slate-800' : 'border-l border-blue-100'}`}>
                        {item.submenu.map((sub) => {
                          const SubIcon = sub.icon;
                          const subActive = isSubItemActive(sub);
                          return (
                            <button
                              key={sub.id}
                              onClick={() => handleNavigation(sub, true)}
                              aria-current={subActive ? 'page' : undefined}
                              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                                subActive ? ACTIVE_SUB : s.subOff
                              }`}
                            >
                              <SubIcon className={`h-4 w-4 shrink-0 ${subActive ? 'text-white' : s.subIconOff}`} />
                              <span className="truncate text-left">{sub.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            </div>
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
        {!isCollapsedView && (
          <p className={`pt-1 text-center text-[11px] ${s.copy}`}>© 2026 Digious CRM</p>
        )}
      </div>
    </div>
  );

  /* ----------------------------- render ---------------------------- */
    );
  };

  return (
    <>
      {/* Mobile toggle button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="fixed top-4 left-4 z-50 lg:hidden p-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg shadow-lg"
      >
        {isCollapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
      </button>

      {/* Mobile Overlay */}
      {!isCollapsed && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
          onClick={() => setIsCollapsed(true)}
        />
      )}

      {/* Sidebar */}
      <div
        ref={sidebarRef}
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          bg-gradient-to-b from-blue-50/95 to-cyan-50/90 backdrop-blur-xl border-r border-blue-200/40
          transition-all duration-300 ease-in-out
          flex flex-col
          ${isCollapsed ? '-translate-x-full lg:translate-x-0 lg:w-20' : 'translate-x-0 w-72 lg:w-64'}
          shadow-2xl shadow-blue-500/10
          overflow-y-auto
        `}
      >
        {/* User Profile */}
        <div className="p-4 border-b border-blue-200/40">
          {!isCollapsed ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-[#349dff] to-[#1e87e6] rounded-xl flex items-center justify-center text-white font-semibold text-lg shadow-lg shadow-blue-500/30">
                  SA
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">Super Admin</p>
                  <p className="text-xs text-gray-600 truncate">Administrator</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <NotificationBell />
                {/* Desktop Toggle Button */}
                <button
                  onClick={() => setIsCollapsed(true)}
                  className="hidden lg:flex p-2 rounded-lg bg-white/80 backdrop-blur-sm border border-blue-200/40 hover:bg-white hover:shadow-md transition-all duration-300"
                  title="Collapse sidebar"
                >
                  <ChevronLeft className="h-4 w-4 text-slate-600" />
                </button>

                {/* Mobile Close Button */}
                <button
                  onClick={() => setIsCollapsed(true)}
                  className="lg:hidden p-2 rounded-lg bg-white/70 backdrop-blur-sm border border-blue-200/40 hover:bg-white/90 transition-all duration-300 shadow-sm"
                >
                  <X className="h-4 w-4 text-slate-600" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-4">
              <div
                className="w-12 h-12 bg-gradient-to-br from-[#349dff] to-[#1e87e6] rounded-xl flex items-center justify-center text-white font-semibold text-lg shadow-lg shadow-blue-500/30 cursor-pointer"
                onClick={() => setIsCollapsed(false)}
                title="Expand sidebar"
              >
                SA
              </div>

              <div className="flex flex-col items-center space-y-2">
                <NotificationBell />

                {/* Desktop Expand Button (only visible when collapsed) */}
                <button
                  onClick={() => setIsCollapsed(false)}
                  className="hidden lg:flex p-2 rounded-lg bg-white/80 backdrop-blur-sm border border-blue-200/40 hover:bg-white hover:shadow-md transition-all duration-300 mt-2"
                  title="Expand sidebar"
                >
                  <ChevronRight className="h-4 w-4 text-slate-600" />
                </button>
              </div>
            </div>
          )}
        </div>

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
      className={`sticky top-0 h-[100dvh] shrink-0 overflow-hidden border transition-[width] duration-300 ease-in-out ${s.card} ${
        collapsed ? 'w-[76px]' : 'w-64'
      }`}
    >
      {renderBody(collapsed, false)}
    </aside>
  );
};

export default Sidebar;