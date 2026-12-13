import { createContext, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from '../services/api';

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const logout = () => {
    tokenStore.clear();
    setUser(null);
  };

  useEffect(() => {
    window.addEventListener('session-expired', logout);
    if (tokenStore.get()) {
      api.me()
        .then((data) => setUser(data.user))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener('session-expired', logout);
  }, []);

  const login = async (credentials) => {
    const data = await api.login(credentials);
    tokenStore.set(data.token);
    setUser(data.user);
  };

  const register = async (details) => {
    await api.register(details);
    await login({ email: details.email, password: details.password });
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
