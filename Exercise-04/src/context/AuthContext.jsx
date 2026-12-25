import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../api/authApi";
import {
  registerUnauthorizedHandler,
  resetUnauthorizedFlag,
} from "../api/axiosClient";
import { SESSION_EXPIRED_MESSAGE } from "../utils/validators";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [sessionMessage, setSessionMessage] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const locationPathRef = useRef(location.pathname);

  useEffect(() => {
    locationPathRef.current = location.pathname;
  }, [location.pathname]);

  const clearAuthState = useCallback((message = "") => {
    setUser(null);
    setStatus("guest");
    setSessionMessage(message);
  }, []);

  const restoreSession = useCallback(
    async ({ isInitial = false } = {}) => {
      if (isInitial) {
        setStatus("loading");
      }

      try {
        const data = await getCurrentUser({ skipAuthRedirect: isInitial });
        setUser(data.user ?? null);
        setStatus(data.user ? "authenticated" : "guest");
        setSessionMessage("");
        resetUnauthorizedFlag();
        return data;
      } catch (error) {
        if (error?.response?.status === 401) {
          clearAuthState(isInitial ? "" : SESSION_EXPIRED_MESSAGE);
          return null;
        }

        if (isInitial) {
          clearAuthState("");
          return null;
        }

        throw error;
      }
    },
    [clearAuthState]
  );

  useEffect(() => {
    restoreSession({ isInitial: true });
  }, [restoreSession]);

  useEffect(() => {
    const unregister = registerUnauthorizedHandler(() => {
      clearAuthState(SESSION_EXPIRED_MESSAGE);
      if (locationPathRef.current !== "/login") {
        navigate("/login", {
          replace: true,
          state: { message: SESSION_EXPIRED_MESSAGE, type: "error" },
        });
      }
    });

    return unregister;
  }, [clearAuthState, navigate]);

  const register = useCallback(async (payload) => {
    return registerUser(payload);
  }, []);

  const login = useCallback(async (payload) => {
    const data = await loginUser(payload);
    setUser(data.user ?? null);
    setStatus(data.user ? "authenticated" : "guest");
    setSessionMessage("");
    resetUnauthorizedFlag();
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      clearAuthState("");
      resetUnauthorizedFlag();
    }
  }, [clearAuthState]);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage("");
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
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
