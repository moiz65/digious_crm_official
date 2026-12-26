import React, { useState, useEffect, useRef } from 'react';
import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Eye, EyeOff, Sun, Moon, Loader2, AlertCircle, Check, Circle,
  Shield, Users, BarChart3, Briefcase, Code2, Palette
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DforDigious from '../../src/DforDigious.png';

/* ---------- Theme: same behaviour and storage key as the login page ---------- */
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

/* ---------- Static content ---------- */
const roles = [
  { value: 'admin', label: 'Administrator', description: 'Full system access and management', Icon: Shield },
  { value: 'hr', label: 'HR Manager', description: 'Employee management and reporting', Icon: Users },
  { value: 'manager', label: 'Team Manager', description: 'Team and project management', Icon: BarChart3 },
  { value: 'salesagent', label: 'Sales Agent', description: 'Client management and sales', Icon: Briefcase },
  { value: 'developer', label: 'Developer', description: 'Technical development team', Icon: Code2 },
  { value: 'designer', label: 'Designer', description: 'Creative and UI/UX design', Icon: Palette }
];

const departments = [
  'Production & Development',
  'Product Design',
  'Digital Marketing',
  'Sales & Business Development',
  'Human Resources',
  'Project Management',
  'Quality Assurance',
  'Content Strategy',
  'SEO & SEM',
  'Social Media Management',
  'Client Services',
  'Operations'
];

const steps = [
  { title: 'Personal', heading: 'Personal information', intro: 'Start with your name and work email.' },
  { title: 'Work', heading: 'Employment details', intro: 'Tell us your employee ID and department.' },
  { title: 'Security', heading: 'Account security', intro: 'Create a password for your account.' },
  { title: 'Role', heading: 'Select your role', intro: 'Choose the role that matches your position.' }
];

const passwordRules = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'One number', test: (p) => /\d/.test(p) }
];

const strengthLevels = [
  { label: 'Very weak', bar: 'bg-red-500' },
  { label: 'Weak', bar: 'bg-orange-500' },
  { label: 'Fair', bar: 'bg-amber-400' },
  { label: 'Good', bar: 'bg-[#349dff]' },
  { label: 'Strong', bar: 'bg-emerald-500' }
];

const getPasswordStrength = (password) => {
  const score = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((rule) => rule.test(password)).length
    + (password.length >= 8 ? 1 : 0);
  return { score, ...strengthLevels[Math.max(score - 1, 0)] };
};

/* ---------- Shared styles and form pieces ---------- */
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

const linkClass =
  'rounded font-medium text-[#1670c9] dark:text-[#6bb8ff] hover:underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#349dff]';

const FieldError = ({ id, message }) =>
  message ? (
    <p id={id} className="mt-1.5 text-sm text-red-600 dark:text-red-400">{message}</p>
  ) : null;

const Field = ({ name, label, error, hint, children }) => (
  <div>
    <label htmlFor={name} className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
      {label}
    </label>
    {children}
    <FieldError id={`${name}-error`} message={error} />
    {!error && hint && <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
  </div>
);
import { endpoints } from '../config/api';

const DEFAULT_ALLOWED_DOMAINS = ['digioussolutions.com', 'digious.com'];

const SignUpPage = () => {
  const { login } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false,
    userRole: '',
    employeeId: '',
    department: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const [allowedDomains, setAllowedDomains] = useState(DEFAULT_ALLOWED_DOMAINS);
  const navigate = useNavigate();
  const headingRef = useRef(null);
  const previousStep = useRef(1);

  // Move focus to the new heading when the step changes
  useEffect(() => {
    if (previousStep.current !== currentStep) {
      headingRef.current?.focus({ preventScroll: true });
      previousStep.current = currentStep;
    }
  }, [currentStep]);

  useEffect(() => {
    let cancelled = false;
    fetch(endpoints.settings.companyPublic)
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (cancelled || !payload?.success) return;
        const domains = String(payload.data?.allowed_email_domains || '')
          .split(',')
          .map((domain) => domain.trim().toLowerCase().replace(/^@/, ''))
          .filter(Boolean);
        if (domains.length) setAllowedDomains(domains);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateStep = (step) => {
    const newErrors = {};

    if (step === 1) {
      if (!formData.firstName.trim()) {
        newErrors.firstName = 'First name is required';
      } else if (formData.firstName.trim().length < 2) {
        newErrors.firstName = 'First name must be at least 2 characters';
      }

      if (!formData.lastName.trim()) {
        newErrors.lastName = 'Last name is required';
      } else if (formData.lastName.trim().length < 2) {
        newErrors.lastName = 'Last name must be at least 2 characters';
      }

      if (!formData.email) {
        newErrors.email = 'Email is required';
      } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      } else if (!formData.email.toLowerCase().endsWith('@digious.com')) {
        newErrors.email = 'Please use your Digious Solutions email';
      } else if (
        !allowedDomains.some((domain) =>
          formData.email.trim().toLowerCase().endsWith(`@${domain}`)
        )
      ) {
        newErrors.email = `Use an allowed company email (${allowedDomains
          .map((domain) => `@${domain}`)
          .join(', ')})`;
      }
    }

    if (step === 2) {
      if (!formData.employeeId.trim()) {
        newErrors.employeeId = 'Employee ID is required';
      } else if (!/^DIG\d{3,}$/.test(formData.employeeId.trim().toUpperCase())) {
        newErrors.employeeId = 'Employee ID should be in format DIG001';
      }

      if (!formData.department) {
        newErrors.department = 'Please select your department';
      }
    }

    if (step === 3) {
      if (!formData.password) {
        newErrors.password = 'Password is required';
      } else if (formData.password.length < 8) {
        newErrors.password = 'Password must be at least 8 characters';
      } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
        newErrors.password = 'Include uppercase, lowercase, and numbers';
      }

      if (!formData.confirmPassword) {
        newErrors.confirmPassword = 'Please confirm your password';
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }
    }

    if (step === 4) {
      if (!formData.userRole) {
        newErrors.userRole = 'Please select your role';
      }
      if (!formData.agreeToTerms) {
        newErrors.agreeToTerms = 'You must agree to continue';
      }
    }

    return newErrors;
  };

  const goToStep = (step) => {
    setCurrentStep(step);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = () => {
    const newErrors = validateStep(currentStep);
    if (Object.keys(newErrors).length === 0) {
      goToStep(currentStep + 1);
    } else {
      setErrors(newErrors);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Pressing Enter on steps 1-3 continues to the next step
    if (currentStep < steps.length) {
      handleNext();
      return;
    }

    const newErrors = validateStep(4);

    if (Object.keys(newErrors).length === 0) {
      setIsSubmitting(true);

      // Simulate API call
      try {
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Passwords are left out of the user object
        const { password, confirmPassword, ...profile } = formData;

        // Create user object
        const newUser = {
          ...profile,
          employeeId: profile.employeeId.trim().toUpperCase(),
          id: Date.now(),
          createdAt: new Date().toISOString(),
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.firstName + ' ' + formData.lastName)}&background=349dff&color=fff`
        };

        // Login through AuthContext with the selected role
        login({
          email: formData.email,
          name: `${formData.firstName} ${formData.lastName}`,
          role: formData.userRole,
          ...newUser
        }, formData.userRole);

        // Success animation delay and navigate based on role
        setTimeout(() => {
          switch (formData.userRole) {
            case 'admin':
              navigate('/admin/dashboard');
              break;
            case 'hr':
              navigate('/hr/dashboard');
              break;
            case 'employee':
              navigate('/employee/dashboard');
              break;
            default:
              navigate('/login');
          }
        }, 500);

      } catch (error) {
        setErrors({ submit: 'Registration failed. Please try again.' });
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setErrors(newErrors);
    }
  };

  const a11y = (name) => ({
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `${name}-error` : undefined
  });

  const textField = (name, label, props = {}, hint) => (
    <Field name={name} label={label} error={errors[name]} hint={hint}>
      <input
        id={name}
        name={name}
        type="text"
        value={formData[name]}
        onChange={handleChange}
        {...a11y(name)}
        {...props}
        className={`${inputClass(errors[name])} ${props.className || ''}`}
      />
    </Field>
  );

  const passwordField = (name, label, placeholder) => (
    <Field name={name} label={label} error={errors[name]}>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={formData[name]}
          onChange={handleChange}
          {...a11y(name)}
          className={`${inputClass(errors[name])} pr-12`}
          placeholder={placeholder}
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
    </Field>
  );

  const strength = getPasswordStrength(formData.password);

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {textField('firstName', 'First name', { autoComplete: 'given-name', placeholder: 'First name' })}
              {textField('lastName', 'Last name', { autoComplete: 'family-name', placeholder: 'Last name' })}
            </div>
            {textField(
              'email',
              'Work email',
              { type: 'email', autoComplete: 'email', placeholder: 'your.name@digious.com' },
              'Use your official Digious Solutions email address.'
            )}
          </>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
                  First Name *
                </label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  value={formData.firstName}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 bg-white border-2 rounded-xl shadow-sm focus:outline-none transition-all duration-300 text-gray-900 placeholder-gray-500 ${
                    errors.firstName 
                      ? 'border-red-500 focus:ring-2 focus:ring-red-200' 
                      : 'border-gray-200 focus:border-[#349dff] focus:ring-2 focus:ring-blue-100'
                  }`}
                  placeholder="Enter your first name"
                />
                {errors.firstName && (
                  <p className="text-sm text-red-600 animate-shake">{errors.firstName}</p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
                  Last Name *
                </label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  value={formData.lastName}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 bg-white border-2 rounded-xl shadow-sm focus:outline-none transition-all duration-300 text-gray-900 placeholder-gray-500 ${
                    errors.lastName 
                      ? 'border-red-500 focus:ring-2 focus:ring-red-200' 
                      : 'border-gray-200 focus:border-[#349dff] focus:ring-2 focus:ring-blue-100'
                  }`}
                  placeholder="Enter your last name"
                />
                {errors.lastName && (
                  <p className="text-sm text-red-600 animate-shake">{errors.lastName}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Work Email *
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-white border-2 rounded-xl shadow-sm focus:outline-none transition-all duration-300 text-gray-900 placeholder-gray-500 ${
                  errors.email 
                    ? 'border-red-500 focus:ring-2 focus:ring-red-200' 
                    : 'border-gray-200 focus:border-[#349dff] focus:ring-2 focus:ring-blue-100'
                }`}
                placeholder={`your.name@${allowedDomains[0] || 'digious.com'}`}
              />
              {errors.email ? (
                <p className="text-sm text-red-600 animate-shake">{errors.email}</p>
              ) : (
                <p className="text-xs text-gray-500 flex items-center">
                  <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                  Use an allowed company email ({allowedDomains.map((domain) => `@${domain}`).join(', ')})
                </p>
              )}
            </div>
          </div>
        );

      case 2:
        return (
          <>
            {textField('employeeId', 'Employee ID', {
              placeholder: 'DIG001',
              autoComplete: 'off',
              className: 'uppercase tabular-nums'
            })}
            <Field name="department" label="Department" error={errors.department}>
              <select
                id="department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                {...a11y('department')}
                className={`${inputClass(errors.department)} dark:bg-slate-950`}
              >
                <option value="">Select your department</option>
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </Field>
          </>
        );

      case 3:
        return (
          <>
            {passwordField('password', 'Password', 'Create a strong password')}

            <div className="space-y-3">
              <div className="flex gap-1.5" aria-hidden="true">
                {strengthLevels.map((level, i) => (
                  <span
                    key={level.label}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      i < strength.score ? strength.bar : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                ))}
              </div>
              <p aria-live="polite" className="text-sm text-slate-600 dark:text-slate-400">
                {formData.password ? `Password strength: ${strength.label}` : 'Your password needs:'}
              </p>
              <ul className="grid gap-2 text-sm sm:grid-cols-2">
                {passwordRules.map((rule) => {
                  const met = rule.test(formData.password);
                  return (
                    <li
                      key={rule.label}
                      className={`flex items-center gap-2 ${
                        met ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {met ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                      {rule.label}
                      <span className="sr-only">{met ? '(met)' : '(not met)'}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {passwordField('confirmPassword', 'Confirm password', 'Re-enter your password')}
          </>
        );

      case 4:
        return (
          <>
            <fieldset aria-describedby={errors.userRole ? 'userRole-error' : undefined}>
              <legend className="sr-only">Role</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {roles.map(({ value, label, description, Icon }) => {
                  const selected = formData.userRole === value;
                  return (
                    <label
                      key={value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors focus-within:ring-4 focus-within:ring-[#349dff]/30 ${
                        selected
                          ? 'border-[#349dff] bg-blue-50 dark:bg-[#349dff]/10'
                          : 'border-slate-200 hover:border-slate-400 dark:border-slate-800 dark:hover:border-slate-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name="userRole"
                        value={value}
                        checked={selected}
                        onChange={handleChange}
                        className="sr-only"
                      />
                      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${selected ? 'text-[#1670c9] dark:text-[#6bb8ff]' : 'text-slate-400'}`} />
                      <span className="flex-1">
                        <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</span>
                        <span className="mt-0.5 block text-sm leading-snug text-slate-600 dark:text-slate-400">{description}</span>
                      </span>
                      <Check className={`h-4 w-4 shrink-0 text-[#1670c9] dark:text-[#6bb8ff] ${selected ? '' : 'invisible'}`} />
                    </label>
                  );
                })}
              </div>
              <FieldError id="userRole-error" message={errors.userRole} />
            </fieldset>

            <div>
              <div className="flex items-start gap-3">
                <input
                  id="agreeToTerms"
                  name="agreeToTerms"
                  type="checkbox"
                  checked={formData.agreeToTerms}
                  onChange={handleChange}
                  {...a11y('agreeToTerms')}
                  className="mt-1 h-4 w-4 shrink-0 rounded accent-[#1670c9]"
                />
                <label htmlFor="agreeToTerms" className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  I agree to the <a href="#" className={linkClass}>Terms of Service</a> and{' '}
                  <a href="#" className={linkClass}>Privacy Policy</a> of Digious Solutions. I understand that my
                  account will be subject to company policies and procedures.
                </label>
              </div>
              <FieldError id="agreeToTerms-error" message={errors.agreeToTerms} />
            </div>

            {errors.submit && (
              <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{errors.submit}</p>
              </div>
            )}
          </>
        );

      default:
        return null;
    }
  };

  const step = steps[currentStep - 1];
  const isLastStep = currentStep === steps.length;

  return (
    <div className="min-h-screen grid lg:grid-cols-[0.8fr_1.2fr] bg-white dark:bg-[#0b1220] transition-colors duration-300">
      {/* Brand panel with step list (desktop) */}
      <aside className="hidden lg:flex flex-col justify-between m-3 rounded-3xl p-12 bg-[#0f5fae] dark:bg-[#0d2a4d]">
        <p className="text-xl font-semibold text-white">Digious Solutions</p>

        <ol>
          {steps.map((item, index) => {
            const number = index + 1;
            const done = currentStep > number;
            const active = currentStep === number;
            return (
              <li key={item.title} aria-current={active ? 'step' : undefined} className="relative flex gap-4 pb-10 last:pb-0">
                {number < steps.length && (
                  <span className={`absolute left-5 top-10 h-[calc(100%-2.5rem)] w-px ${done ? 'bg-white' : 'bg-white/25'}`} />
                )}
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors ${
                    done || active ? 'bg-white text-[#0f5fae]' : 'border border-white/40 text-blue-100'
                  } ${active ? 'ring-4 ring-white/25' : ''}`}
                >
                  {done ? <Check className="h-5 w-5" /> : number}
                </span>
                <span className="pt-2">
                  <span className={`block leading-6 ${active ? 'text-xl font-semibold text-white' : 'text-base text-blue-100'}`}>
                    {item.title}
                  </span>
                  {done && <span className="sr-only">(completed)</span>}
                </span>
              </li>
            );
          })}
        </ol>

        <p className="max-w-sm leading-relaxed text-blue-100">
          Join the team workspace using your Digious email and employee ID.
        </p>
      </aside>

      {/* Form side */}
      <main className="flex min-h-screen lg:min-h-0 flex-col px-6 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white p-1.5 ring-1 ring-slate-200 dark:ring-white/10">
            <img src={DforDigious} alt="Digious" className="max-h-full max-w-full object-contain" />
          </div>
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
          <div className="w-full max-w-lg">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Step {currentStep} of {steps.length}
            </p>

            {/* Progress bar replaces the side list on small screens */}
            <div className="mt-2 flex gap-1.5 lg:hidden" aria-hidden="true">
              {steps.map((item, index) => (
                <span
                  key={item.title}
                  className={`h-1.5 flex-1 rounded-full ${index < currentStep ? 'bg-[#349dff]' : 'bg-slate-200 dark:bg-slate-800'}`}
                />
              ))}
            </div>

            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white focus:outline-none"
            >
              {step.heading}
            </h1>
            <p className="mt-2 text-slate-600 dark:text-slate-400">{step.intro}</p>

            <form className="mt-8" onSubmit={handleSubmit} noValidate>
              <div className="space-y-5">{renderStepContent()}</div>

              <div className="mt-8 flex gap-3">
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={() => goToStep(currentStep - 1)}
                    disabled={isSubmitting}
                    className="h-12 rounded-lg border border-slate-300 px-6 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#349dff]/40 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
                  >
                    Back
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-[#1670c9] font-semibold text-white hover:bg-[#115fac] dark:bg-[#349dff] dark:text-[#06182c] dark:hover:bg-[#5ab1ff] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#349dff]/40 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />
                      Creating account...
                    </>
                  ) : isLastStep ? (
                    'Create account'
                  ) : (
                    'Continue'
                  )}
                </button>
              </div>
            </form>

            <p className="mt-8 text-center text-sm text-slate-600 dark:text-slate-400">
              Already part of our team? <Link to="/login" className={linkClass}>Sign in</Link>
            </p>
          </div>
        </div>

        <footer className="text-center text-sm text-slate-500 dark:text-slate-400">
          © 2026 Digious Solutions. All rights reserved.
        </footer>
      </main>
    </div>
  );
};

export default SignUpPage;