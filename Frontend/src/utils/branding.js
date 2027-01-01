// The company name comes from Settings → Company Profile. Cached so the first paint already has it.
import { endpoints } from '../config/api';

export const DEFAULT_COMPANY = 'Digious Solutions';
export const companyName = () => localStorage.getItem('companyName') || DEFAULT_COMPANY;
export const emailDomains = () =>
  (localStorage.getItem('emailDomains') || 'digioussolutions.com,digious.com').split(',');

export const applyBranding = ({ company_name: name, allowed_email_domains: domains } = {}) => {
  if (domains) localStorage.setItem('emailDomains', domains);
  if (name && name !== companyName()) {
    localStorage.setItem('companyName', name);
    window.dispatchEvent(new Event('branding:changed'));
  }
};

export const loadBranding = () => fetch(endpoints.settings.companyPublic)
  .then((res) => res.json())
  .then((body) => body.success && applyBranding(body.data))
  .catch((error) => console.warn('Branding unavailable:', error.message));
