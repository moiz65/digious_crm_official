// components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, ActingAs } from '../context/AuthContext';
import { canOpen } from '../utils/moduleAccess';

const ProtectedRoute = ({ children, requiredRole, requiredDesignation }) => {
  const { isAuthenticated, role, user, isLoading, access } = useAuth();
  const { pathname } = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const allowedRoles = (Array.isArray(requiredRole) ? requiredRole : [requiredRole]).filter(Boolean);
  const roleOk = !allowedRoles.length
    || allowedRoles.some((allowed) => role?.toLowerCase() === allowed.toLowerCase());
  const designationOk = !requiredDesignation
    || user?.designation?.trim().toLowerCase() === requiredDesignation.toLowerCase();

  if (roleOk && designationOk) return children;

  // A granted module also opens its pages; wait for the grants before refusing.
  if (!canOpen(access, pathname)) {
    return access ? <Navigate to="/unauthorized" replace /> : null;
  }

  return roleOk ? children : <ActingAs role={allowedRoles[0]}>{children}</ActingAs>;
};

export default ProtectedRoute;
