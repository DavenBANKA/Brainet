import React, { createContext, useState, useContext, useEffect } from 'react';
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
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  // Configuration axios
  axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';
  
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      // Récupérer les infos utilisateur depuis le localStorage
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    }
    setLoading(false);
  }, [token]);

  const login = async (email, password) => {
    const response = await axios.post('/auth/unified-login', { email, password });
    const { userType, token: newToken, user: userData } = response.data;
    
    if (userType === 'student') {
      setToken(newToken);
      setUser(userData);
      localStorage.setItem('token', newToken);
      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('student', JSON.stringify(userData));
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
      
      return { ...response.data, userType: 'student' };
    } else if (userType === 'organization') {
      // Pour les organisations, on stocke différemment
      localStorage.setItem('org_token', newToken);
      localStorage.setItem('organization', JSON.stringify(userData));
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
      
      return { ...response.data, userType: 'organization' };
    }
    
    return response.data;
  };

  const register = async (firstName, lastName, email, password, accessCode) => {
    const response = await axios.post('/auth/register', {
      firstName,
      lastName,
      email,
      password,
      accessCode
    });
    const { token: newToken, student } = response.data;
    
    setToken(newToken);
    setUser(student);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(student));
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    
    return response.data;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
  };

  const value = {
    user,
    token,
    login,
    register,
    logout,
    loading
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
