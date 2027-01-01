import { companyName } from '../../utils/branding';
import React, { useState } from 'react';
import { Menu, Zap } from 'lucide-react';
import HrSidebar from '../../components/HrSidebar';
import MemosPage from '../../components/MemosPage';
import { useTheme, tokens } from '../../utils/theme';

const HrMemos = () => {
  const { theme } = useTheme();
  const T = tokens[theme];
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState('memos');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className={`flex h-screen ${T.page}`}>
      {/* Sidebar */}
      <HrSidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile Header */}
        <header className={`p-4 lg:hidden ${T.topbar}`}>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Open menu"
              aria-expanded={isMobileMenuOpen}
              className={`rounded-lg p-2 ${T.iconBtn}`}
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${T.endBtn}`}>
                <Zap className="h-4 w-4" />
              </div>
              <h1 className={`text-lg ${T.title}`}>{companyName()}</h1>
            </div>

            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${T.endBtn}`}>
              HR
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
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className={`absolute inset-y-0 left-0 w-64 ${T.page}`}>
            <HrSidebar
              isCollapsed={false}
              setIsCollapsed={() => setIsMobileMenuOpen(false)}
              activeItem={activeItem}
              setActiveItem={setActiveItem}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default HrMemos;