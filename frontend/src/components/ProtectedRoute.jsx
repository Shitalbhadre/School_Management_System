// src/components/ProtectedRoute.jsx
// PURPOSE: Protect routes based on authentication and role

import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, allowedRoles }) => {
  // Get token and user from localStorage
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');

  // If not logged in, redirect to login
  if (!token || !userStr) {
    return <Navigate to="/login" replace />;
  }

  // Parse user data
  const user = JSON.parse(userStr);

  // Check if user's role is allowed
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to their own dashboard
    if (user.role === 'admin') {
      return <Navigate to="/admin/dashboard" replace />;
    } else if (user.role === 'teacher') {
      return <Navigate to="/teacher/dashboard" replace />;
    } else if (user.role === 'parent') {
      return <Navigate to="/parent/dashboard" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  // User is authorized, render the component
  return children;
};

export default ProtectedRoute;