import React, { useState } from 'react';
import EmployeeSidebar from '../../components/EmployeeSidebar';
import { EmployeeAttendancePage } from '../../components/EmployeeAttendancePage';

const Attendance = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState('dashboard');

  return (
    <div className="flex h-screen bg-gray-50">
      
      {/* 
        Sidebar: Ye ab khud hi mobile aur desktop dono handle karta hai.
        Isliye humein alag se mobile overlay ya mobile header banane ki zaroorat nahi.
      */}
      <EmployeeSidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Dashboard Content */}
        <main className="flex-1 overflow-y-auto">
          <EmployeeAttendancePage />
        </main>
      </div>

    </div>
  );
};

export default Attendance;