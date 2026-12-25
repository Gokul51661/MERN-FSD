import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../api/authApi';
import {
  resetSessionExpiredFlag,
  setSessionExpiredHandler,
} from '../api/axiosClient';
import { SESSION_EXPIRED_MESSAGE } from '../utils/validators';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [sessionMessage, setSessionMessage] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const currentPathRef = useRef(location.pathname);

  useEffect(() => {
    currentPathRef.current = location.pathname;
  }, [location.pathname]);

  const clearAuth = useCallback((message = '') => {
    setUser(null);
    setStatus('guest');
    setSessionMessage(message);
  }, []);

  const restoreSession = useCallback(
    async ({ isInitial = false } = {}) => {
      if (isInitial) {
        setStatus('loading');
      }

      try {
        const result = await getCurrentUser({ skipAuthRedirect: isInitial });
        const currentUser = result.data || result.user || null;
        setUser(currentUser);
        setStatus(currentUser ? 'authenticated' : 'guest');
        setSessionMessage('');
        resetSessionExpiredFlag();
        return currentUser;
      } catch (error) {
        if (error?.response?.status === 401) {
          clearAuth(isInitial ? '' : SESSION_EXPIRED_MESSAGE);
          return null;
        }
        if (isInitial) {
          clearAuth('');
          return null;
        }
        throw error;
      }
    },
    [clearAuth]
  );

  useEffect(() => {
    restoreSession({ isInitial: true });
  }, [restoreSession]);

  useEffect(() => {
    return setSessionExpiredHandler(() => {
      clearAuth(SESSION_EXPIRED_MESSAGE);
      if (currentPathRef.current !== '/login') {
        navigate('/login', {
          replace: true,
          state: { message: SESSION_EXPIRED_MESSAGE, type: 'error' },
        });
      }
    });
  }, [clearAuth, navigate]);

  const register = useCallback(async (payload) => {
    return registerUser(payload);
  }, []);

  const login = useCallback(async (payload) => {
    const result = await loginUser(payload);
    const loggedInUser = result.data || result.user || null;
    setUser(loggedInUser);
    setStatus(loggedInUser ? 'authenticated' : 'guest');
    setSessionMessage('');
    resetSessionExpiredFlag();
    return result;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      clearAuth('');
      resetSessionExpiredFlag();
    }
  }, [clearAuth]);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage('');
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      sessionMessage,
      clearSessionMessage,
      register,
      login,
      logout,
      restoreSession,
    }),
    [
      user,
      status,
      sessionMessage,
      clearSessionMessage,
      register,
      login,
      logout,
      restoreSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
