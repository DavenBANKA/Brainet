import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const hasInitialized = useRef(false);

  // Configuration de base d'Axios
  axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';
  
  useEffect(() => {
    // S'assurer que l'initialisation ne se fait qu'une seule fois
    if (hasInitialized.current) {
      return;
    }
    
    hasInitialized.current = true;
    
    // Charger le token et l'admin depuis localStorage
    const savedToken = localStorage.getItem('admin_token');
    const savedAdmin = localStorage.getItem('admin');
    
    if (savedToken && savedAdmin) {
      try {
        const parsedAdmin = JSON.parse(savedAdmin);
        setToken(savedToken);
        setAdmin(parsedAdmin);
        axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
      } catch (e) {
        console.error('Erreur parsing admin:', e);
        localStorage.removeItem('admin');
        localStorage.removeItem('admin_token');
      }
    }
    
    setLoading(false);
  }, []);

  useEffect(() => {
    // Intercepteur pour gérer les erreurs 401
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 && hasInitialized.current) {
          // Token invalide, nettoyer sans rediriger
          localStorage.removeItem('admin_token');
          localStorage.removeItem('admin');
          delete axios.defaults.headers.common['Authorization'];
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, []);

  const login = async (email, password) => {
    const response = await axios.post('/admin/login', { email, password });
    const { token: newToken, admin: adminData } = response.data;
    
    setToken(newToken);
    setAdmin(adminData);
    localStorage.setItem('admin_token', newToken);
    localStorage.setItem('admin', JSON.stringify(adminData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    
    return response.data;
  };

  const logout = () => {
    setAdmin(null);
    setToken(null);
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin');
    delete axios.defaults.headers.common['Authorization'];
  };

  const value = {
    admin,
    token,
    login,
    logout,
    loading
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
