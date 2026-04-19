import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import RequireAuth from './RequireAuth';
import Profile from '../pages/Profile';

/**
 * Profil public (lecture) si ?user=… ; sinon profil « moi » → connexion requise.
 */
const ProfileGate = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const viewOtherId = searchParams.get('user');

  if (viewOtherId) {
    return <Profile />;
  }

  if (!user) {
    return (
      <RequireAuth>
        <Profile />
      </RequireAuth>
    );
  }

  return <Profile />;
};

export default ProfileGate;
