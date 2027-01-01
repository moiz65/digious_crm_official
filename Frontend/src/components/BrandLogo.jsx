import React from 'react';
import DforDigious from '../DforDigious.png';
import { companyName, DEFAULT_COMPANY } from '../utils/branding';

// shortcut: there is no logo upload yet, so a renamed company shows its initial; add upload when asked.
const BrandLogo = () => (companyName() === DEFAULT_COMPANY
  ? <img src={DforDigious} alt={DEFAULT_COMPANY} className="max-h-full max-w-full object-contain" />
  : <span role="img" aria-label={companyName()} className="text-2xl font-bold text-[#0f5fae]">{companyName().charAt(0).toUpperCase()}</span>);

export default BrandLogo;
