import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

type GuestOnlyProps = {
  children: ReactNode;
};

export default function GuestOnly({ children }: GuestOnlyProps) {
  const { user, isAuthenticated } = useAuth();
  const loggedIn = Boolean(user) || Boolean(isAuthenticated);

  if (loggedIn) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}