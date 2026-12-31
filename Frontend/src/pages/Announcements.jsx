import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import HrSidebar from '../components/HrSidebar';
import EmployeeSidebar from '../components/EmployeeSidebar';
import AnnouncementsPage from '../components/AnnouncementsPage';
import { useTheme, tokens } from '../utils/theme';

const SIDEBARS = { admin: Sidebar, hr: HrSidebar };

const Announcements = () => {
  const { role } = useAuth();
  const { theme } = useTheme();
  const t = tokens[theme];
  const [isCollapsed, setIsCollapsed] = useState(window.innerWidth < 1024);
  const [activeItem, setActiveItem] = useState('announcements');
  const RoleSidebar = SIDEBARS[role] || EmployeeSidebar;

  return (
    <div className={`flex h-[100dvh] ${t.page}`}>
      <RoleSidebar
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />
      <main className="min-w-0 flex-1 overflow-y-auto pt-12 lg:pt-0">
        <AnnouncementsPage />
      </main>
    </div>
  );
};

export default Announcements;