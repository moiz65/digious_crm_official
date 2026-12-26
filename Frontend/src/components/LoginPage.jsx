import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sun, Moon, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { prepareLoginDeviceInfo, collectAdditionalDeviceInfoBackground } from '../utils/systemDeviceInfo';
import { endpoints } from '../config/api';
import DforDigious from '../../src/DforDigious.png';

/* ---------- Theme: follows the system until the user picks one ---------- */
const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Storage can be blocked; fall back to the system setting
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const useTheme = () => {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // The choice still applies for this visit
    }
  };

  return [theme, toggleTheme];
};

/* ---------- Left panel: live clock ---------- */
const WorkdayClock = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hour = now.getHours();
  const greeting =
    hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';

  const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const [digits, period] = time.split(/\s/);
  const date = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div>
      <p className="text-lg text-blue-100">{greeting}</p>
      <p className="mt-2 flex items-baseline gap-3 text-white">
        <time className="text-7xl xl:text-8xl font-semibold tracking-tighter tabular-nums leading-none">
          {digits}
        </time>
        <span className="text-2xl font-medium text-blue-200">{period}</span>
      </p>
      <p className="mt-3 text-lg text-blue-100">{date}</p>
    </div>
  );
};

const inputClass = (hasError) =>
  `block w-full h-12 rounded-lg border px-4 text-base transition-colors
   bg-white text-slate-900 placeholder:text-slate-400
   dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500
   dark:autofill:shadow-[inset_0_0_0_1000px_#0b1220] dark:autofill:[-webkit-text-fill-color:#f1f5f9]
   focus:outline-none focus:ring-4 ${
     hasError
       ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
       : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 focus:border-[#349dff] dark:focus:border-[#349dff] focus:ring-[#349dff]/20'
   }`;

const LoginPage = () => {
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });

  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm();

    if (Object.keys(newErrors).length === 0) {
      setErrors({});
      setIsLoading(true);
      try {
        // Get device information
        const deviceInfo = await prepareLoginDeviceInfo();

        // Send login request to backend
        const response = await fetch(endpoints.auth.login, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password,
            ...deviceInfo
          })
        });

        const data = await response.json();

        if (!response.ok) {
          setErrors({ submit: data.message || 'Invalid email or password' });
          setIsLoading(false);
          return;
        }

        // Extract user role from response
        // For employees: role is the department name from backend
        // Map department to proper role: admin, hr, or employee
        const backendRole = data.data.role || '';
        const department = data.data.department || '';

        let userRole = 'employee'; // Default

        if (backendRole.toLowerCase() === 'admin') {
          userRole = 'admin';
        } else if (department.toLowerCase() === 'hr' || backendRole.toLowerCase() === 'hr') {
          userRole = 'hr';
        } else {
          userRole = 'employee'; // All other departments are treated as employees
        }

        // Login with real user data from backend.
        // employeeId = employee_onboarding.id (chat FK identity). Admin also receives this.
        // userId/id = admin_users.id for Super Admin, or user_as_employees.id for employees.
        login({
          id: data.data.userId ?? data.data.id,
          userId: data.data.userId ?? data.data.id,
          email: data.data.email,
          name: data.data.name,
          employeeId: data.data.employeeId,
          department: data.data.department,
          designation: data.data.designation,
          device_user_id: data.data.device_user_id
        }, userRole, data.data.token);

        // Collect additional device info in background (non-blocking)
        // This avoids delays from geolocation permissions or external API calls
        collectAdditionalDeviceInfoBackground().catch(error => {
          console.warn('⚠️ Background device info collection failed:', error);
        });

        // Check if password change is required
        if (data.data.requestPasswordChange) {
          navigate('/change-password');
          return;
        }

        // Navigate based on role (check-in is now manual only)
        if (userRole === 'admin') {
          navigate('/admin/dashboard');
        } else if (userRole === 'hr') {
          navigate('/hr/dashboard');
        } else if (data.data.designation?.trim().toLowerCase() === 'operations manager') {
          navigate('/operations-manager/dashboard');
        } else {
          navigate('/employee/dashboard');
        }

      } catch (error) {
        console.error('❌ Login error:', error);
        setErrors({ submit: error.message || 'Login failed. Please try again.' });
      } finally {
        setIsLoading(false);
      }
    } else {
      setErrors(newErrors);
    }
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    navigate('/forgot-password');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-white dark:bg-[#0b1220] transition-colors duration-300">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden m-3 rounded-3xl p-12 xl:p-16 bg-[#0f5fae] dark:bg-[#0d2a4d]">
        {/* Concentric rings, like a clock face running off the edge */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          className="pointer-events-none absolute -right-72 -bottom-80 w-[46rem] h-[46rem] text-white"
          fill="none"
          stroke="currentColor"
        >
          <circle cx="300" cy="300" r="290" strokeOpacity="0.10" />
          <circle cx="300" cy="300" r="230" strokeOpacity="0.14" />
          <circle cx="300" cy="300" r="170" strokeOpacity="0.18" />
          <circle cx="300" cy="300" r="260" strokeOpacity="0.22" strokeWidth="14" strokeDasharray="2 25.23" />
        </svg>

        <p className="relative text-xl font-semibold text-white">Digious Solutions</p>

        <div className="relative">
          <WorkdayClock />
        </div>

        <p className="relative max-w-sm text-blue-100 leading-relaxed">
          Your internal employee portal. Sign in with your Digious account to open your dashboard.
        </p>
      </aside>

      {/* Form side */}
      <main className="flex min-h-screen lg:min-h-0 flex-col px-6 py-6 sm:px-10">
        <div className="flex justify-end">
          {/* <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#349dff] transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button> */}
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">
            {/* The white tile keeps the logo readable in both themes */}
            <div className="mb-8 grid h-14 w-14 place-items-center rounded-2xl bg-white p-2 ring-1 ring-slate-200 dark:ring-white/10 shadow-sm">
              <img src={DforDigious} alt="Digious" className="max-h-full max-w-full object-contain" />
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Welcome back
            </h1>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Sign in to the Digious employee portal.
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Digious email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={formData.email}
                  onChange={handleChange}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className={inputClass(errors.email)}
                  placeholder="Enter your Digious email"
                />
                {errors.email && (
                  <p id="email-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400">{errors.email}</p>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="rounded text-sm font-medium text-[#1670c9] dark:text-[#6bb8ff] hover:underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#349dff]"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={handleChange}
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    className={`${inputClass(errors.password)} pr-12`}
                    placeholder="Enter your Digious password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#349dff]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {errors.password && (
                  <p id="password-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400">{errors.password}</p>
                )}
              </div>

              <label htmlFor="rememberMe" className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <input
                  id="rememberMe"
                  name="rememberMe"
                  type="checkbox"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  className="h-4 w-4 rounded accent-[#1670c9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#349dff]"
                />
                Remember me for 30 days
              </label>

              {errors.submit && (
                <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{errors.submit}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#1670c9] text-base font-semibold text-white hover:bg-[#115fac] dark:bg-[#349dff] dark:text-[#06182c] dark:hover:bg-[#5ab1ff] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#349dff]/40 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />
                    Signing in...
                  </>
                ) : (
                  'Sign in to dashboard'
                )}
              </button>
            </form>
          </div>
            </div>

            {process.env.REACT_APP_SHOW_DEMO_CREDENTIALS === 'true' && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <h4 className="text-sm font-semibold text-blue-900 mb-2">Demo Credentials:</h4>
                <div className="text-xs text-blue-700 space-y-1">
                  <p><span className="font-medium">Super Admin:</span> superadmin@demo.com / Karachi123</p>
                  <p><span className="font-medium">HR:</span> hr@demo.com / Karachi123</p>
                  <p><span className="font-medium">Employee:</span> emp@demo.com / Karachi123</p>
                </div>
              </div>
            )}
          </form>

          {/* Sign Up Link */}
          {/* <div className="mt-8 text-center">
            <p className="text-gray-600 text-sm">
              Don't have an account?{' '}
              <Link 
                to="/signup" 
                className="font-medium text-[#349dff] hover:text-[#1e87e6] transition duration-200 inline-flex items-center"
              >
                Create account
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
            </p>
          </div> */}
        </div>

        <footer className="text-center text-sm text-slate-500 dark:text-slate-400">
          <p>© 2026 Digious Solutions. All rights reserved.</p>
          <p className="mt-1 text-xs">Secure employee portal v2.1.0</p>
        </footer>
      </main>
    </div>
  );
};

export default LoginPage;