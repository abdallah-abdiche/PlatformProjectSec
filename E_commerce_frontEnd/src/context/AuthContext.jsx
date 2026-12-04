import { createContext, useContext, useState, useEffect } from 'react';
import { loginApi, registerApi, fetchMeApi, logoutApi } from '../api/auth';
import { mergeCartApi } from '../api/cart';
import { getSessionToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('auth_token'));
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(true);

  const checkIsAdmin = (userData) => {
    if (!userData) return false;
    if (userData.roles) {
      if (Array.isArray(userData.roles)) {
        return userData.roles.some((r) =>
          typeof r === 'string' ? r === 'admin' : r.name === 'admin'
        );
      }
    }
    return false;
  };

  const isAdmin = checkIsAdmin(user);

  useEffect(() => {
    async function loadUser() {
      if (token) {
        try {
          const res = await fetchMeApi();
          const userData = res.user || res.data || res;
          setUser(userData);
        } catch (err) {
          console.error("Token invalid or expired", err);
          localStorage.removeItem('auth_token');
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    }
    loadUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await loginApi(email, password);
    const newToken = res.token || res.access_token;
    if (newToken) {
      localStorage.setItem('auth_token', newToken);
      setToken(newToken);
    }
    const userData = res.user || res.data;
    setUser(userData);

    // Merge guest cart if any
    const guestSessionToken = getSessionToken();
    if (guestSessionToken) {
      try {
        await mergeCartApi(guestSessionToken);
      } catch (err) {
        console.warn("Cart merge notice", err);
      }
    }

    setIsAuthModalOpen(false);
    return { ...res, user: userData, isAdmin: checkIsAdmin(userData) };
  };

  const register = async (name, email, password, password_confirmation) => {
    const res = await registerApi(name, email, password, password_confirmation);
    const newToken = res.token || res.access_token;
    if (newToken) {
      localStorage.setItem('auth_token', newToken);
      setToken(newToken);
    }
    const userData = res.user || res.data;
    setUser(userData);
    setIsAuthModalOpen(false);
    return res;
  };

  const refreshUser = async () => {
    if (!localStorage.getItem('auth_token')) return null;
    try {
      const res = await fetchMeApi();
      const userData = res.user || res.data || res;
      setUser(userData);
      return userData;
    } catch (err) {
      console.error("Error refreshing user", err);
      return null;
    }
  };

  const logout = async () => {
    try {
      await logoutApi();
    } catch (err) {
      console.warn("Logout error", err);
    }
    localStorage.removeItem('auth_token');
    setToken(null);
    setUser(null);
  };

  const openAuthModal = (mode = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      isAdmin,
      login,
      register,
      logout,
      refreshUser,
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      setAuthModalMode,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
