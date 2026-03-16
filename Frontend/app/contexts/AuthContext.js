'use client';

import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check for existing auth on mount
  useEffect(() => {
    const checkAuth = () => {
      try {
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');
        
        if (token && userData) {
          const parsedUser = JSON.parse(userData);
          setUser(parsedUser);
        }
      } catch (error) {
        console.error('Error checking auth:', error);
        // Clear invalid data
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = (userData, token) => {
    try {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
    } catch (error) {
      console.error('Error storing auth data:', error);
    }
  };

  const logout = (clearRememberedCredentials = false) => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Clear remembered credentials if explicitly requested
      if (clearRememberedCredentials) {
        localStorage.removeItem('rememberedEmail');
        localStorage.removeItem('rememberedPassword');
      }
      
      setUser(null);
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  const clearRememberedCredentials = () => {
    try {
      localStorage.removeItem('rememberedEmail');
      localStorage.removeItem('rememberedPassword');
    } catch (error) {
      console.error('Error clearing remembered credentials:', error);
    }
  };

  const value = {
    user,
    login,
    logout,
    clearRememberedCredentials,
    loading,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
