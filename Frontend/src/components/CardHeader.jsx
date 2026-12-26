import React from 'react';

// Goes first inside a .ui-card
const CardHeader = ({ icon: Icon, title, description, children }) => (
  <div className="ui-card-header">
    <div className="flex items-center gap-3 min-w-0">
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#349dff] to-[#1e87e6] text-white shadow-md shadow-blue-500/25">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {description && <p className="text-xs text-slate-500">{description}</p>}
      </div>
    </div>
    {children}
  </div>
);

export default CardHeader;
