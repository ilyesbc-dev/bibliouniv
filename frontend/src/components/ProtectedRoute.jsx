import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingText, ErrorState } from './States';

export default function ProtectedRoute({ children, role }) {
  const { user, loading, sessionError, checkSession } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingText>Vérification de la session...</LoadingText>;
  }

  if (sessionError) return <div className="container section"><ErrorState message={sessionError} onRetry={checkSession} /></div>;

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role && user.role !== role) {
    const fallback = user.role === 'admin' ? '/admin/dashboard' : '/etudiant/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
