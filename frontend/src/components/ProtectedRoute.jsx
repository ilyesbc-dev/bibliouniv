import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingText } from './States';

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingText>Vérification de la session...</LoadingText>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role && user.role !== role) {
    const fallback = user.role === 'admin' ? '/admin/dashboard' : '/etudiant/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
