import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { auth } from '../firebase/firebaseConfig';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Configuration axios
  const apiOrigin = process.env.REACT_APP_API_ORIGIN || 'https://lebrainet.com';
  axios.defaults.baseURL = process.env.REACT_APP_API_URL || `${apiOrigin}/api`;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // L'utilisateur est connecté via Firebase (Étudiants)
        const token = await firebaseUser.getIdToken();
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

        let userData = {
          id: firebaseUser.uid,
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          role: 'student'
        };

        // FETCH FULL PROFILE FROM BACKEND
        try {
          const { data: profile } = await axios.get(`/students/${firebaseUser.uid}`);
          if (profile) {
            userData = { ...userData, ...profile };
          }
        } catch (err) {
          const names = firebaseUser.displayName ? firebaseUser.displayName.split(' ') : ['', ''];
          const fallbackFirstName = names[0] || '';
          const fallbackLastName = names.slice(1).join(' ') || '';

          try {
            const { data: syncResult } = await axios.post('/auth/firebase-sync', {
              id: firebaseUser.uid,
              email: firebaseUser.email,
              firstName: fallbackFirstName,
              lastName: fallbackLastName,
              avatar_url: firebaseUser.photoURL || null
            });

            if (syncResult?.student) {
              userData = { ...userData, ...syncResult.student, uid: firebaseUser.uid };
            }

            const resolvedStudentId = syncResult?.student?.id || firebaseUser.uid;
            const { data: syncedProfile } = await axios.get(`/students/${resolvedStudentId}`);
            if (syncedProfile) {
              userData = { ...userData, ...syncedProfile, uid: firebaseUser.uid };
            }
          } catch (syncErr) {
            console.warn("Impossible de récupérer le profil complet, utilisation des données Firebase", syncErr);
          }

          // Fallback to Firebase data
          userData.firstName = fallbackFirstName;
          userData.lastName = fallbackLastName;
          userData.displayName = firebaseUser.displayName;
          userData.avatar_url = firebaseUser.photoURL || userData.avatar_url;
        }

        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
        localStorage.setItem('token', token);
      } else {
        // Vérifier si une organisation est connectée (Legacy Flow)
        const storedOrgToken = localStorage.getItem('org_token');
        const orgData = localStorage.getItem('organization');

        if (storedOrgToken && orgData) {
          const parsedOrg = JSON.parse(orgData);
          if (!parsedOrg.role) parsedOrg.role = 'organization';
          setUser(parsedOrg);
          axios.defaults.headers.common['Authorization'] = `Bearer ${storedOrgToken}`;
        } else {
          setUser(null);
          localStorage.removeItem('user');
          localStorage.removeItem('token');
          // Clean org data too
          localStorage.removeItem('organization');
          localStorage.removeItem('org_token');
          delete axios.defaults.headers.common['Authorization'];
        }
      }

      setTimeout(() => setLoading(false), 1500);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email, password) => {
    try {
      // Tentative de connexion étudiant (Firebase)
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return { user: userCredential.user, userType: 'student' };
    } catch (error) {
      // Si Firebase échoue, on tente la connexion organisation via l'API classique
      try {
        const response = await axios.post('/auth/unified-login', { email, password });
        const { userType, token: newToken, user: userData } = response.data;

        if (userType === 'organization') {
          const userWithRole = { ...userData, role: 'organization' };
          localStorage.setItem('org_token', newToken);
          localStorage.setItem('organization', JSON.stringify(userWithRole));
          axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
          setUser(userWithRole);
          return { user: userWithRole, userType: 'organization' };
        }
        throw error; // Re-jeter l'erreur Firebase si ce n'est pas une org
      } catch (orgError) {
        console.error("Auth Error:", error);
        throw error; // On renvoie l'erreur Firebase originale par défaut
      }
    }
  };

  const register = async (firstName, lastName, email, password, accessCode) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // Mettre à jour le profil avec le nom
      await updateProfile(firebaseUser, {
        displayName: `${firstName} ${lastName}`
      });

      return {
        user: firebaseUser,
        userType: 'student'
      };
    } catch (error) {
      console.error("Firebase Register Error:", error);
      throw error;
    }
  };

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      return {
        user: userCredential.user,
        userType: 'student'
      };
    } catch (error) {
      console.error("Firebase Google Login Error:", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      // Clean all storage items
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('organization');
      localStorage.removeItem('org_token');

      // Clean axios header
      delete axios.defaults.headers.common['Authorization'];

      // Set user to null immediately to avoid race conditions with router
      setUser(null);
    } catch (error) {
      console.error("Firebase Logout Error:", error);
    }
  };

  const updateUser = (userData) => {
    setUser(prev => ({ ...prev, ...userData }));
    localStorage.setItem('user', JSON.stringify({ ...user, ...userData }));
  };

  const value = {
    user,
    role: user?.role || 'student',
    token: localStorage.getItem('token'),
    login,
    register,
    loginWithGoogle,
    logout,
    updateUser,
    loading
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

