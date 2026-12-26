import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../utils/theme';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  FileText,
  Activity,
  Calendar,
  User,
  ClipboardList,
  X,
} from 'lucide-react';

// Placeholder image URL
const PLACEHOLDER_IMAGE =
  'https://res.cloudinary.com/dmxf2mega/image/upload/q_auto/f_auto/v1775678503/Portrait_Placeholder_wg1pzs.png';

/* ------------------------------------------------------------------ */
/* theme classes (blue / cyan in light and dark)                       */
/* ------------------------------------------------------------------ */

const T = {
  light: {
    bar: 'bg-white/80 backdrop-blur-md border-slate-200',
    title: 'text-slate-900',
    sub: 'text-slate-500',
    userCard: 'bg-slate-50 border border-slate-200',
    userName: 'text-slate-900',
    userMeta: 'text-slate-500',
    dotRing: 'ring-white',
    badge: {
      admin: 'bg-red-100 text-red-700',
      hr: 'bg-blue-100 text-blue-700',
      employee: 'bg-emerald-100 text-emerald-700',
    },
    // Nav Tabs
    tabOff: 'text-slate-500 hover:text-slate-900 hover:bg-slate-100',
    tabIconOff: 'text-slate-400 group-hover:text-blue-500',
    tabTextOff: 'text-slate-600 group-hover:text-slate-900',
    tabActive: 'bg-blue-50 text-blue-700 border border-blue-200 shadow-sm',
    tabIconActive: 'text-blue-600',
    tabTextActive: 'text-blue-700',
    // Mobile Sheet
    sheet: 'bg-white',
    sheetItemOff: 'text-slate-700 hover:bg-slate-50',
    sheetItemOn: 'bg-blue-50 text-blue-700 font-semibold',
    sheetIconOff: 'text-slate-400',
    sheetIconOn: 'text-blue-600',
    sheetDivider: 'border-slate-100',
    sheetCopy: 'text-slate-400',
  },
  dark: {
    bar: 'bg-slate-900/80 backdrop-blur-md border-slate-800',
    title: 'text-slate-50',
    sub: 'text-slate-400',
    userCard: 'bg-slate-800/50 border border-slate-700',
    userName: 'text-slate-50',
    userMeta: 'text-slate-400',
    dotRing: 'ring-slate-900',
    badge: {
      admin: 'bg-red-500/15 text-red-300',
      hr: 'bg-blue-500/15 text-blue-300',
      employee: 'bg-emerald-500/15 text-emerald-300',
    },
    // Nav Tabs
    tabOff: 'text-slate-400 hover:text-white hover:bg-slate-800',
    tabIconOff: 'text-slate-500 group-hover:text-cyan-400',
    tabTextOff: 'text-slate-400 group-hover:text-white',
    tabActive: 'bg-slate-800 text-cyan-300 border border-slate-700 shadow-sm',
    tabIconActive: 'text-cyan-400',
    tabTextActive: 'text-cyan-300',
    // Mobile Sheet
    sheet: 'bg-slate-900',
    sheetItemOff: 'text-slate-300 hover:bg-slate-800',
    sheetItemOn: 'bg-slate-800 text-cyan-300',
    sheetIconOff: 'text-slate-500',
    sheetIconOn: 'text-cyan-400',
    sheetDivider: 'border-slate-800',
    sheetCopy: 'text-slate-500',
  },
};

const getInitialsOf = (name) => {
  if (!name) return '?';
  if (name.includes(' ')) {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }
  return name.charAt(0).toUpperCase();
};

/* ------------------------------------------------------------------ */
/* DashboardHeader                                                     */
/* ------------------------------------------------------------------ */

export const DashboardHeader = ({ title, subtitle }) => {
  const { user, role } = useAuth();
  const { isDark } = useTheme();
  const t = isDark ? T.dark : T.light;

  const [profileImage, setProfileImage] = useState(null);
  const [employeeData, setEmployeeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  // Fetch employee data including profile photo
  useEffect(() => {
    const fetchEmployeeData = async () => {
      if (!user?.employeeId && !user?.id) {
        setLoading(false);
        return;
      }

      try {
        const token = localStorage.getItem('token');
        const employeeId = user?.employeeId || user?.id;

        const response = await fetch(
          `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/v1/employees/${employeeId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            setEmployeeData(data.data);
            setProfileImage(data.data.profile_photo || PLACEHOLDER_IMAGE);
          }
        } else {
          setProfileImage(PLACEHOLDER_IMAGE);
        }
      } catch (error) {
        console.error('Error fetching employee data:', error);
        setProfileImage(PLACEHOLDER_IMAGE);
            // Set profile photo from the response (if exists)
            if (data.data.profile_photo) {
              setProfileImage(data.data.profile_photo);
            } else {
              // No profile photo, use placeholder
              setProfileImage(null);
            }
          }
        } else {
          console.error('Failed to fetch employee data:', response.status);
          // Use placeholder if API fails
          setProfileImage(null);
        }
      } catch (error) {
        console.error('Error fetching employee data:', error);
        // Use placeholder on error
        setProfileImage(null);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployeeData();
  }, [user]);

  const getUserInitials = () => {
    const name = user?.name || employeeData?.name || user?.email || 'User';
    return getInitialsOf(name);
  };
  const getUserName = () => user?.name || employeeData?.name || user?.email || 'User';
  const getUserEmail = () => user?.email || employeeData?.email || '';
  const getUserDesignation = () => user?.designation || employeeData?.designation || '';

  const handleImageError = () => {
    if (!imageError) {
      setImageError(true);
      if (profileImage !== PLACEHOLDER_IMAGE) {
        setProfileImage(null);
      } else {
        setProfileImage(null);
      }
    }
  };

  return (
    <header className={`border-b ${t.bar}`}>
      <div className="mx-auto flex  items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        
        {/* Left Side: Title and Subtitle */}
        <div className="min-w-0">
          <h1 className={`truncate text-xl font-bold tracking-tight sm:text-2xl ${t.title}`}>
            {title}
          </h1>
          {subtitle && (
            <p className={`mt-1 truncate text-xs font-medium sm:text-sm ${t.sub}`}>
              {subtitle}
            </p>
          )}
        </div>

        {/* Right Side: User Profile (Hidden on very small screens) */}
        <div className={`hidden items-center gap-3 rounded-full px-4 py-1.5 md:flex ${t.userCard}`}>
          <div className="relative shrink-0">
            {!loading && profileImage && !imageError ? (
              <img
                src={profileImage}
                alt={getUserName()}
                className="h-9 w-9 rounded-full object-cover shadow-sm"
                onError={handleImageError}
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 text-xs font-bold text-white shadow-sm">
                {loading ? '...' : getUserInitials()}
    <div className="bg-gradient-to-r from-white via-white to-blue-50 border-b border-blue-100 px-4 py-4 md:px-8 shadow-sm">
      <div className="max-w-8xl mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* Profile Image as Logo/Brand */}
            <div className="relative">
              {!loading && profileImage && !imageError ? (
                <img
                  src={profileImage}
                  alt={getUserName()}
                  className="w-14 h-14 rounded-xl object-cover shadow-lg ring-2 ring-blue-500/20"
                  onError={handleImageError}
                />
              ) : (
                /* Fallback: Show initials if no image, loading failed, or placeholder failed */
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg ring-2 ring-blue-500/20">
                  {loading ? '...' : getUserInitials()}
                </div>
              )}
              
              {/* Status indicator */}
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full ring-2 ring-white"></div>
            </div>
            
            <div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{title}</h1>
              {subtitle && <p className="text-gray-500 mt-1 text-sm font-medium">{subtitle}</p>}
            </div>
          </div>

          <div className="hidden md:flex items-center space-x-6">
            {/* User Info Card */}
            <div className="flex items-center space-x-4 bg-white border border-blue-100 shadow-sm rounded-2xl px-5 py-2">
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">{getUserName()}</p>
                <p className="text-xs text-gray-500 mt-0.5">{getUserEmail()}</p>
                <span className={`inline-block px-2 py-0.5 text-xs font-bold rounded-full mt-1 ${roleInfo[role]?.badgeColor}`}>
                  {getUserDesignation()}
                </span>
              </div>
            )}
            <div className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ${t.dotRing}`} />
          </div>

          <div className="min-w-0 pr-2">
            <p className={`truncate text-sm font-semibold leading-tight ${t.userName}`}>
              {getUserName()}
            </p>
            {getUserDesignation() ? (
              <p className={`truncate text-[11px] font-medium leading-tight ${t.userMeta}`}>
                {getUserDesignation()}
              </p>
            ) : (
              <p className={`truncate text-[11px] leading-tight ${t.userMeta}`}>
                {getUserEmail()}
              </p>
            )}
          </div>
        </div>

      </div>
    </header>
  );
};

/* ------------------------------------------------------------------ */
/* ProfileImage (reusable anywhere in the app)                         */
/* ------------------------------------------------------------------ */

export const ProfileImage = ({
  employeeId,
  name,
  size = 'md',
  className = '',
  showStatus = false,
  usePlaceholder = true,
}) => {
  const { isDark } = useTheme();
  const t = isDark ? T.dark : T.light;

  const [profileImage, setProfileImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  const sizeClasses = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-12 h-12 text-lg',
    lg: 'w-16 h-16 text-2xl',
    xl: 'w-24 h-24 text-3xl',
  };

  useEffect(() => {
    const fetchEmployeePhoto = async () => {
      if (!employeeId) {
        if (usePlaceholder) setProfileImage(PLACEHOLDER_IMAGE);
        setLoading(false);
        return;
      }

      try {
        const token = localStorage.getItem('token');
        const response = await fetch(
          `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/v1/employees/${employeeId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            if (data.data.profile_photo) {
              setProfileImage(data.data.profile_photo);
            } else if (usePlaceholder) {
              setProfileImage(PLACEHOLDER_IMAGE);
            }
          } else if (usePlaceholder) {
            setProfileImage(PLACEHOLDER_IMAGE);
          }
        } else if (usePlaceholder) {
          setProfileImage(PLACEHOLDER_IMAGE);
        }
      } catch (error) {
        console.error('Error fetching employee photo:', error);
        if (usePlaceholder) setProfileImage(PLACEHOLDER_IMAGE);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployeePhoto();
  }, [employeeId, usePlaceholder]);

  const handleImageError = () => {
    if (!imageError) {
      setImageError(true);
      if (usePlaceholder && profileImage !== PLACEHOLDER_IMAGE) {
        setProfileImage(PLACEHOLDER_IMAGE);
      } else {
        setProfileImage(null);
      }
    }
  };

  return (
    <div className={`${sizeClasses[size]} ${className} relative shrink-0`}>
      {!loading && profileImage && !imageError ? (
        <img
          src={profileImage}
          alt={name || 'Profile'}
          className="h-full w-full rounded-full object-cover shadow-sm ring-2 ring-blue-500/20"
          onError={handleImageError}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 font-bold text-white shadow-sm">
          {loading ? '...' : getInitialsOf(name)}
        </div>
      )}

      {showStatus && (
        <div className={`absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 ring-2 ${t.dotRing}`} />
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* LogoWithProfile                                                     */
/* ------------------------------------------------------------------ */

export const LogoWithProfile = ({ title, subtitle }) => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const t = isDark ? T.dark : T.light;

  const [profileImage, setProfileImage] = useState(null);
  const [employeeName, setEmployeeName] = useState('');
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const fetchEmployeeData = async () => {
      const employeeId = user?.employeeId || user?.id;
      if (!employeeId) {
        setProfileImage(PLACEHOLDER_IMAGE);
        setLoading(false);
        return;
      }

      try {
        const token = localStorage.getItem('token');
        const response = await fetch(
          `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/v1/employees/${employeeId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            setProfileImage(data.data.profile_photo || PLACEHOLDER_IMAGE);
            setEmployeeName(data.data.name || '');
          } else {
            setProfileImage(PLACEHOLDER_IMAGE);
          }
        } else {
          setProfileImage(PLACEHOLDER_IMAGE);
        }
      } catch (error) {
        console.error('Error:', error);
        setProfileImage(PLACEHOLDER_IMAGE);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployeeData();
  }, [user]);

  const handleImageError = () => {
    if (!imageError) {
      setImageError(true);
      setProfileImage(PLACEHOLDER_IMAGE);
    }
  };

  return (
    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
      <div className="relative shrink-0">
        {!loading && profileImage && !imageError ? (
          <img
            src={profileImage}
            alt={employeeName || 'Profile'}
            className="h-10 w-10 rounded-xl object-cover shadow-lg ring-2 ring-blue-500/20 sm:h-14 sm:w-14"
            onError={handleImageError}
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-base font-bold text-white shadow-lg ring-2 ring-blue-500/20 sm:h-14 sm:w-14 sm:text-xl">
            {loading ? '...' : getInitialsOf(employeeName || user?.name || 'User')}
          </div>
        )}
        <div className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-green-500 ring-2 sm:h-4 sm:w-4 ${t.dotRing}`} />
      </div>

      <div className="min-w-0">
        <h1 className={`truncate text-lg font-bold tracking-tight sm:text-3xl ${t.title}`}>{title}</h1>
        {subtitle && <p className={`mt-0.5 truncate text-xs font-medium sm:mt-1 sm:text-sm ${t.sub}`}>{subtitle}</p>}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* RoleBasedNav (Horizontal Pills)                                     */
/* ------------------------------------------------------------------ */

export const RoleBasedNav = ({ role }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const t = isDark ? T.dark : T.light;
  const scrollerRef = useRef(null);

  const isOps = user?.designation?.trim().toLowerCase() === 'operations manager';

  const navItems = {
    admin: [
      { id: 'dashboard', label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { id: 'sales', label: 'Sales Management', path: '/admin/sales', icon: Briefcase },
      { id: 'attendance', label: 'Attendance', path: '/admin/attendance', icon: Calendar },
      { id: 'employees', label: 'Employees', path: '/admin/employees', icon: Users },
      { id: 'applications', label: 'Applications', path: '/admin/applications', icon: FileText },
      { id: 'activity', label: 'Activity Tracker', path: '/admin/activity', icon: Activity },
      { id: 'desktop-monitor', label: 'Desktop Monitor', path: '/admin/desktop-monitor', icon: Activity },
    ],
    hr: [
      { id: 'dashboard', label: 'Dashboard', path: '/hr/dashboard', icon: LayoutDashboard },
      { id: 'my_attendance', label: 'My Attendance', path: '/hr/my-attendance', icon: Calendar },
      { id: 'employees', label: 'Team', path: '/hr/employee-management', icon: Users },
      { id: 'desktop-monitor', label: 'Desktop Monitor', path: '/hr/desktop-monitor', icon: Activity },
      { id: 'leaves', label: 'Leave Management', path: '/hr/attendance-corrections', icon: Calendar },
      { id: 'attendance', label: 'Attendance', path: '/hr/attendance/overview', icon: ClipboardList },
      { id: 'applications', label: 'Applications', path: '/hr/applications', icon: FileText },
    ],
    employee: [
      {
        id: 'dashboard',
        label: 'My Dashboard',
        path: isOps ? '/operations-manager/dashboard' : '/employee/dashboard',
        icon: LayoutDashboard,
      },
      { id: 'attendance', label: 'My Attendance', path: '/employee/attendance', icon: Calendar },
      { id: 'profile', label: 'My Profile', path: '/employee/profile', icon: User },
      { id: 'applications', label: 'My Applications', path: '/employee/applications', icon: FileText },
      ...(isOps
        ? [{ id: 'desktop-monitor', label: 'Desktop Monitor', path: '/operations-manager/desktop-monitor', icon: Activity }]
        : []),
    ],
  };

  const items = navItems[role] || [];

  const checkActive = (item) =>
    item.id === 'attendance'
      ? [
          '/admin/attendance',
          '/hr/attendance/overview',
          '/hr/attendance/calendar',
          '/hr/attendance/employee',
          '/employee/attendance',
        ].includes(location.pathname)
      : item.id === 'applications' && role === 'hr'
        ? ['/hr/applications', '/hr/applications-memos'].includes(location.pathname)
        : item.id === 'applications' && role === 'admin'
          ? ['/admin/applications', '/application-memos'].includes(location.pathname)
          : location.pathname === item.path;

  // Keep the active tab visible when the strip is scrollable
  useEffect(() => {
    const el = scrollerRef.current?.querySelector('[data-active="true"]');
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
  }, [location.pathname]);

  return (
    <nav className={`sticky top-0 z-10 border-b px-3 py-2 sm:px-6 sm:py-3 ${t.bar}`} aria-label="Section navigation">
      <div ref={scrollerRef} className="scrollbar-hide mx-auto flex items-center gap-2 overflow-x-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = checkActive(item);

          return (
            <button
              key={item.id}
              data-active={isActive ? 'true' : 'false'}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => navigate(item.path)}
              className={`group flex shrink-0 items-center gap-2 rounded-full px-4 py-2 transition-all duration-200 ${
                isActive ? t.tabActive : t.tabOff
              }`}
            >
              <Icon
                className={`h-4 w-4 transition-colors ${
                  isActive ? t.tabIconActive : t.tabIconOff
                }`}
              />
              <span
                className={`whitespace-nowrap text-xs font-medium sm:text-sm ${
                  isActive ? t.tabTextActive : t.tabTextOff
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </nav>
  );
};

/* ------------------------------------------------------------------ */
/* MobileNav (Modern Slide-in)                                         */
/* ------------------------------------------------------------------ */

export const MobileNav = ({ role, isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const t = isDark ? T.dark : T.light;

  const isOps = user?.designation?.trim().toLowerCase() === 'operations manager';

  const navItems = {
    admin: [
      { id: 'dashboard', label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { id: 'sales', label: 'Sales', path: '/admin/sales', icon: Briefcase },
      { id: 'attendance', label: 'Attendance', path: '/admin/attendance', icon: Calendar },
      { id: 'employees', label: 'Employees', path: '/admin/employees', icon: Users },
      { id: 'applications', label: 'Applications', path: '/admin/applications', icon: FileText },
    ],
    hr: [
      { id: 'dashboard', label: 'Dashboard', path: '/hr/dashboard', icon: LayoutDashboard },
      { id: 'my_attendance', label: 'My Attendance', path: '/hr/my-attendance', icon: Calendar },
      { id: 'employees', label: 'Team', path: '/hr/employee-management', icon: Users },
      { id: 'leaves', label: 'Leaves', path: '/hr/attendance-corrections', icon: Calendar },
      { id: 'attendance', label: 'Attendance', path: '/hr/attendance/overview', icon: ClipboardList },
      { id: 'applications', label: 'Applications', path: '/hr/applications', icon: FileText },
    ],
    employee: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        path: isOps ? '/operations-manager/dashboard' : '/employee/dashboard',
        icon: LayoutDashboard,
      },
      { id: 'attendance', label: 'Attendance', path: '/employee/attendance', icon: Calendar },
      { id: 'profile', label: 'Profile', path: '/employee/profile', icon: User },
      { id: 'applications', label: 'Applications', path: '/employee/applications', icon: FileText },
    ],
  };

  const items = navItems[role] || [];

  // Close on Escape and lock page scroll while open
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const checkActive = (item) =>
    item.id === 'attendance'
      ? [
          '/admin/attendance',
          '/hr/attendance/overview',
          '/hr/attendance/employee',
          '/hr/attendance/calendar',
          '/employee/attendance',
        ].includes(location.pathname)
      : item.id === 'applications' && role === 'hr'
        ? ['/hr/applications', '/hr/applications-memos'].includes(location.pathname)
        : item.id === 'applications' && role === 'admin'
          ? ['/admin/applications', '/application-memos'].includes(location.pathname)
          : location.pathname === item.path;

  return (
    <>
      <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm lg:hidden" onClick={onClose} />

      <div
        className={`fixed bottom-0 right-0 top-0 z-50 w-[85%] max-w-sm transform rounded-l-3xl shadow-2xl transition-transform duration-300 ease-out lg:hidden ${t.sheet}`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex h-full flex-col">
          <div
            className={`flex items-center justify-between border-b px-6 py-5 ${t.sheetDivider}`}
            style={{ paddingTop: 'calc(1.25rem + env(safe-area-inset-top))' }}
          >
            <div>
              <h2 className={`text-xl font-bold ${t.title}`}>Navigation</h2>
              <p className={`mt-1 text-xs ${t.sub}`}>Go to any section quickly</p>
            </div>
            <button
              aria-label="Close menu"
              onClick={onClose}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                isDark ? 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-6">
            <div className="space-y-2">
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = checkActive(item);

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      navigate(item.path);
                      onClose();
                    }}
                    className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 transition-all duration-200 ${
                      isActive ? t.sheetItemOn : t.sheetItemOff
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${isActive ? t.sheetIconOn : t.sheetIconOff}`} />
                    <span className={`text-sm ${isActive ? 'font-bold' : 'font-medium'}`}>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`border-t p-6 ${t.sheetDivider}`}>
            <p className={`text-center text-[11px] font-medium ${t.sheetCopy}`}>© 2024 HR Management System</p>
          </div>
        </div>
      </div>
    </>
  );
};