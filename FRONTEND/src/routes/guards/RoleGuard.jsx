import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/slices/authSlice';

export const RoleGuard = ({ children, allowedRoles }) => {
  const user = useSelector(selectCurrentUser);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Intersect user roles with allowed roles array
  const hasAccess = user.roles.some(role => allowedRoles.includes(role));

  if (!hasAccess) {
    // Route violators back to home feed safely
    return <Navigate to="/" replace />;
  }

  return children;
};

export default RoleGuard;
