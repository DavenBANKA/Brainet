import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import axios from 'axios';
import { localPartFromEmail } from '../utils/nameFromEmail';

// Firebase (app + auth) chargé en import dynamique memoïsé : il sort ainsi du
// bundle critique initial (~220 Ko) et se télécharge en parallèle du rendu, sans
// changer la sémantique d'auth (l'init se fait toujours au montage du provider).
let _firebasePromise = null;
function loadFirebase() {
  if (!_firebasePromise) {
    _firebasePromise = Promise.all([
      import('../firebase/firebaseConfig'),
      import('firebase/auth'),
    ]).then(([cfg, authMod]) => ({ auth: cfg.auth, ...authMod }));
  }
  return _firebasePromise;
}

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
  const pushRegStartedRef = useRef(false);

  // Configuration axios
  const apiBaseUrl = process.env.REACT_APP_API_URL || 'https://www.lebrainet.com/api';
  axios.defaults.baseURL = apiBaseUrl.endsWith('/') ? apiBaseUrl.slice(0, -1) : apiBaseUrl;

  // Intercepteur pour s'assurer que les chemins commençant par / ne cassent pas la baseURL (ex: /api)
  axios.interceptors.request.use((config) => {
    if (config.url && config.url.startsWith('/') && config.baseURL && config.baseURL.endsWith('/api')) {
      // Si l'URL commence par / et que la baseURL se termine par /api, 
      // on rend l'URL relative pour conserver le /api
      config.url = config.url.substring(1);
    }
    return config;
  });

  // Gérer le résultat de la redirection Google (pour mobile)
  useEffect(() => {
    const handleRedirectResult = async () => {
      try {
        const { auth, getRedirectResult } = await loadFirebase();
        const result = await getRedirectResult(auth);
        if (result?.user) {
          console.log('✅ Connexion Google via redirect réussie:', result.user.email);
          // L'utilisateur sera géré par onAuthStateChanged
        }
      } catch (error) {
        if (error.code !== 'auth/popup-closed-by-user') {
          console.error('Erreur redirect Google:', error);
        }
      }
    };

    handleRedirectResult();
  }, []);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    loadFirebase().then(({ auth, onAuthStateChanged }) => {
      if (!active) return;
      unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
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

        // TOUJOURS FETCH LE PROFIL DEPUIS LE BACKEND (ne pas utiliser le cache)
        try {
          const { data: profile } = await axios.get(`/students/${firebaseUser.uid}`);
          if (profile) {
            userData = { ...userData, ...profile };
            console.log('✅ Profil chargé depuis le serveur:', userData);
          }
        } catch (err) {
          console.warn("Profil non trouvé, création automatique...", err);
          
          // Créer automatiquement le profil étudiant si inexistant
          try {
            const mailLocal = localPartFromEmail(firebaseUser.email || '');
            let firstName;
            let lastName = '';
            if (firebaseUser.displayName && firebaseUser.displayName.trim()) {
              const parts = firebaseUser.displayName.trim().split(/\s+/);
              firstName = parts[0];
              lastName = parts.length > 1 ? parts.slice(1).join(' ') : '';
            } else {
              firstName = mailLocal;
            }
            const displayName =
              firebaseUser.displayName && firebaseUser.displayName.trim()
                ? firebaseUser.displayName.trim()
                : `${firstName} ${lastName}`.trim();

            const createResponse = await axios.post('/students/create-from-firebase', {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              firstName,
              lastName,
              displayName,
              photoURL: firebaseUser.photoURL,
              provider: firebaseUser.providerData?.[0]?.providerId?.includes('google')
                ? 'google'
                : 'password'
            });
            
            if (createResponse.data) {
              userData = { ...userData, ...createResponse.data };
              console.log('✅ Profil étudiant créé automatiquement');
            }
          } catch (createError) {
            console.error('Erreur création profil:', createError);
            const mailLocal = localPartFromEmail(firebaseUser.email || '');
            if (firebaseUser.displayName && firebaseUser.displayName.trim()) {
              const parts = firebaseUser.displayName.trim().split(/\s+/);
              userData.firstName = parts[0];
              userData.lastName = parts.length > 1 ? parts.slice(1).join(' ') : '';
            } else {
              userData.firstName = mailLocal;
              userData.lastName = '';
            }
            userData.displayName =
              firebaseUser.displayName && firebaseUser.displayName.trim()
                ? firebaseUser.displayName.trim()
                : `${userData.firstName} ${userData.lastName}`.trim();
            userData.avatar_url = firebaseUser.photoURL;
          }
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
          
          // Rafraîchir aussi le profil de l'organisation depuis le backend
          try {
            const { data: orgProfile } = await axios.get(`/organizations/${parsedOrg.id}`);
            if (orgProfile) {
              const refreshedOrg = { ...parsedOrg, ...orgProfile, role: 'organization' };
              setUser(refreshedOrg);
              localStorage.setItem('organization', JSON.stringify(refreshedOrg));
              axios.defaults.headers.common['Authorization'] = `Bearer ${storedOrgToken}`;
              console.log('✅ Profil organisation rafraîchi:', refreshedOrg);
            } else {
              setUser(parsedOrg);
              axios.defaults.headers.common['Authorization'] = `Bearer ${storedOrgToken}`;
            }
          } catch (error) {
            console.warn('Erreur rafraîchissement organisation:', error);
            setUser(parsedOrg);
            axios.defaults.headers.common['Authorization'] = `Bearer ${storedOrgToken}`;
          }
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

      setLoading(false);
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  /* Notifications push (navigateur / PWA) — étudiants Firebase uniquement */
  useEffect(() => {
    if (loading) return;
    if (!user?.uid) {
      pushRegStartedRef.current = false;
      return;
    }
    if (user.role === 'organization') return;
    if (pushRegStartedRef.current) return;
    pushRegStartedRef.current = true;
    const t = setTimeout(() => {
      import('@capacitor/core').then(async ({ Capacitor }) => {
        if (Capacitor.isNativePlatform()) {
          const { registerNativePushForStudent } = await import('../push/registerNativePush');
          await registerNativePushForStudent();
        } else {
          const { registerWebPushForStudent } = await import('../push/registerWebPush');
          await registerWebPushForStudent();
        }
      });
    }, 2500);
    return () => clearTimeout(t);
  }, [loading, user?.uid, user?.role]);

  const login = async (email, password) => {
    try {
      // Tentative de connexion étudiant (Firebase)
      const { auth, signInWithEmailAndPassword } = await loadFirebase();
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

  const register = async (firstName, lastName, email, password, _accessCode) => {
    try {
      const { auth, createUserWithEmailAndPassword, updateProfile } = await loadFirebase();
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
    const { auth, GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await loadFirebase();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    provider.addScope('profile');
    provider.addScope('email');
    
    // Détecter si on est dans l'app native Brainet
    const isNativeApp = !!window.__BRAINET_NATIVE__;
    
    try {
      if (isNativeApp) {
        // Sur mobile: utiliser redirect pour rester dans la WebView
        console.log('🔄 Connexion Google via redirect (app native)');
        await signInWithRedirect(auth, provider);
        // La fonction retourne immédiatement, le résultat sera géré par getRedirectResult
        return { redirecting: true };
      } else {
        // Sur desktop/web: utiliser popup comme avant
        console.log('🔄 Connexion Google via popup (navigateur)');
        const userCredential = await signInWithPopup(auth, provider);
        return {
          user: userCredential.user,
          userType: 'student'
        };
      }
    } catch (error) {
      console.error("Firebase Google Login Error:", error?.code, error?.message);
      throw error;
    }
  };

  const logout = async () => {
    try {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (Capacitor.isNativePlatform()) {
          const { unregisterNativePush, resetNativePushRegistrationState } = await import(
            '../push/registerNativePush'
          );
          await unregisterNativePush();
          resetNativePushRegistrationState();
        } else {
          const { unregisterWebPush, resetWebPushRegistrationState } = await import('../push/registerWebPush');
          await unregisterWebPush();
          resetWebPushRegistrationState();
        }
      } catch (_) {
        /* ignore */
      }
      pushRegStartedRef.current = false;
      const { auth, signOut } = await loadFirebase();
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
    const updatedUser = { ...user, ...userData };
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
    
    // Forcer la mise à jour de l'affichage
    console.log('👤 Profil utilisateur mis à jour:', updatedUser);
  };

  const refreshUserProfile = async () => {
    if (!user?.uid && !user?.id) return;
    
    try {
      const { data: profile } = await axios.get(`/students/${user.uid || user.id}`);
      if (profile) {
        const refreshedUser = { ...user, ...profile };
        setUser(refreshedUser);
        localStorage.setItem('user', JSON.stringify(refreshedUser));
        console.log('🔄 Profil rafraîchi depuis le serveur:', refreshedUser);
        return refreshedUser;
      }
    } catch (error) {
      console.warn('Erreur rafraîchissement profil:', error);
    }
    return user;
  };

  const needsOnboarding = !!(user && !user.onboarding_completed && !user.username);

  const value = {
    user,
    role: user?.role || 'student',
    token: localStorage.getItem('token'),
    login,
    register,
    loginWithGoogle,
    logout,
    updateUser,
    refreshUserProfile,
    loading,
    needsOnboarding
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

