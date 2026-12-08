import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { Spinner } from '../../components/common';
import { clearAccessToken, getAccessToken } from './auth.storage';
import { useCurrentUser } from './useAuth';

export function ProtectedRoute() {
  const location = useLocation();
  const hasToken = Boolean(getAccessToken());
  const currentUserQuery = useCurrentUser();

  useEffect(() => {
    if (currentUserQuery.isError) {
      clearAccessToken();
    }
  }, [currentUserQuery.isError]);

  if (!hasToken) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (currentUserQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <Spinner label="Checking session..." />
      </div>
    );
  }

  if (currentUserQuery.isError || !currentUserQuery.data) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const hasToken = Boolean(getAccessToken());
  const currentUserQuery = useCurrentUser();

  if (hasToken && currentUserQuery.data) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

