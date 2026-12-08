import { createContext, useContext, useState } from 'react';

export const TOKEN_STORAGE_KEY = 'swiftparcel_token';
export const AUTH_STORAGE_KEY = 'swiftparcel_auth';

function isJwtFormat(token) {
  return typeof token === 'string' && token.split('.').length === 3;
}

function readInitialAuth() {
  if (typeof window === 'undefined') {
    return { customer: null, token: null, role: null };
  }

  try {
    const rawAuth = window.localStorage.getItem(AUTH_STORAGE_KEY);
    const storedToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);

    if (rawAuth) {
      const parsed = JSON.parse(rawAuth);
      const token = parsed?.token || storedToken;
      if (isJwtFormat(token)) {
        return {
          customer: parsed.customer || null,
          token,
          role: parsed.role || null,
        };
      }
    } else if (isJwtFormat(storedToken)) {
      return { customer: null, token: storedToken, role: null };
    }

    // Clear stale or non-JWT tokens from earlier demo sessions
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage read errors and fall back to logged-out state
  }

  return { customer: null, token: null, role: null };
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readInitialAuth);

  const login = ({ customer, token, role }) => {
    if (!token || typeof token !== 'string') {
      throw new Error('Authentication failed: valid token is required.');
    }

    const nextAuth = {
      customer: customer || null,
      token,
      role: role || null,
    };

    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
    } catch {
      // Ignore storage quota/privacy mode errors; React state still holds auth
    }

    setAuth(nextAuth);
  };

  const logout = () => {
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }

    setAuth({
      customer: null,
      token: null,
      role: null,
    });
  };

  const value = {
    customer: auth.customer,
    token: auth.token,
    role: auth.role,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
