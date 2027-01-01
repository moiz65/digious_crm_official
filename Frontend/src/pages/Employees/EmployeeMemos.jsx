import { companyName } from '../../utils/branding';
import React, { useState } from 'react';
import EmployeeSidebar from '../../components/EmployeeSidebar';
import MemosPage from '../../components/MemosPage';
import { useTheme, tokens } from '../../utils/theme';

const EmployeeMemos = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState('memos');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { theme, isDark } = useTheme();
  const T = tokens[theme];

  return (
    <div className={`flex h-screen ${T.page}`}>
      {/* Sidebar */}
      <EmployeeSidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden transition-all duration-300 ease-in-out">
        {/* Mobile Header */}
        <header className={`p-4 lg:hidden ${T.topbar}`}>
          <div className="flex items-center justify-between">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`rounded-lg p-2 ${T.iconBtn}`}
              aria-label="Open menu"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <div className="flex items-center">
              <div className={`mr-3 flex h-8 w-8 items-center justify-center rounded-lg ${isDark ? 'bg-sky-400 text-slate-950' : 'bg-[#1670C9] text-white'}`}>
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h1 className={`text-lg font-bold ${T.tones.blue}`}>{companyName()}</h1>
            </div>

            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${isDark ? 'bg-sky-400 text-slate-950' : 'bg-[#1670C9] text-white'}`}>
              E
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="flex-1 overflow-y-auto">
          <MemosPage />
        </main>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className={`absolute inset-0 ${isDark ? 'bg-black/70' : 'bg-slate-900/40'}`}
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className={`absolute inset-y-0 left-0 w-64 ${isDark ? 'bg-[#11151D]' : 'bg-white'}`}>
            <EmployeeSidebar
              isCollapsed={false}
              setIsCollapsed={setIsMobileMenuOpen}
              activeItem={activeItem}
              setActiveItem={setActiveItem}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeMemos;