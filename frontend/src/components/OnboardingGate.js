import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Redirects authenticated users who haven't completed onboarding to /onboarding.
 * Existing users with a pseudo pass through; new users get the onboarding flow.
 */
const OnboardingGate = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;

  // Not logged in — let RequireAuth handle it
  if (!user) return children;

  // Already on the onboarding page — don't redirect
  if (location.pathname === '/onboarding') return children;

  // Check if user needs onboarding (no username in settings)
  const needsOnboarding = !user.onboarding_completed && !user.username;

  if (needsOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
};

export default OnboardingGate;
