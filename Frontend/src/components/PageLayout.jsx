import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from './Sidebar';
import HrSidebar from './HrSidebar';
import EmployeeSidebar from './EmployeeSidebar';
import { DashboardHeader } from './DashboardComponents';

const SIDEBARS = { admin: Sidebar, hr: HrSidebar };

// Sidebar, header and full-width content, like the rest of the app.
const PageLayout = ({ title, subtitle, activeItem, actions, children }) => {
  const { role } = useAuth();
  // The sidebar is a drawer below lg, so start closed there
  const [isCollapsed, setIsCollapsed] = useState(() => window.innerWidth < 1024);
  const RoleSidebar = SIDEBARS[role] || EmployeeSidebar;

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <RoleSidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} activeItem={activeItem} setActiveItem={() => {}} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Room for the sidebar's fixed mobile menu button */}
        <div className="h-16 shrink-0 bg-white lg:hidden" />
        <DashboardHeader title={title} subtitle={subtitle} />
        <main className="flex-1 overflow-y-auto px-4 py-10 md:px-8">
          {actions && <div className="mb-6 flex flex-wrap justify-end gap-3">{actions}</div>}
          {children}
        </main>
      </div>
    </div>
  );
};

export default PageLayout;
