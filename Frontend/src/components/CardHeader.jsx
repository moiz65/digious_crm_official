import React from 'react';
import { useTheme, tokens } from '../utils/theme';

const accents = {
  light: {
    divider: 'border-[#DCE7F3]',
    badge: 'bg-gradient-to-br from-[#349DFF] to-[#1670C9] text-white shadow-md shadow-[#1670C9]/25',
  },
  dark: {
    divider: 'border-white/[0.08]',
    badge: 'bg-sky-400/10 text-sky-400 ring-1 ring-inset ring-sky-400/20',
  },
};

// Goes first inside a .ui-card
const CardHeader = ({ icon: Icon, title, description, children }) => {
  const { theme } = useTheme();
  const t = tokens[theme];
  const a = accents[theme];

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b px-4 py-4 sm:px-5 ${a.divider}`}
    >
      {/* Icon + text: takes the free space, so actions drop below when it gets tight */}
      <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
        {Icon && (
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${a.badge}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className={`m-0 break-words text-base leading-6 ${t.title}`}>{title}</h2>
          {description && (
            <p className={`m-0 mt-0.5 break-words text-xs leading-4 ${t.muted}`}>{description}</p>
          )}
        </div>
      </div>

      {/* Buttons, filters, etc. */}
      {children && (
        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
          {children}
        </div>
      )}
    </div>
  );
};

export default CardHeader;