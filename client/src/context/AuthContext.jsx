import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, clearTokens, setTokens } from "../lib/api.js";
import { disconnectSocket } from "../lib/socket.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!window.localStorage.getItem("accessToken")) {
        setLoading(false);
        return;
      }
      try {
        const me = await api.get("/auth/me");
        if (!cancelled) setUser(me);
      } catch {
        clearTokens();
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(() => {
    const login = async (email, password) => {
      const data = await api.post("/auth/login", { email, password }, { auth: false });
      setTokens(data);
      disconnectSocket();
      setUser(data.user);
      return data.user;
    };

    const register = async (fullName, email, password, phone) => {
      const data = await api.post("/auth/register", { fullName, email, password, phone }, { auth: false });
      setTokens(data);
      disconnectSocket();
      setUser(data.user);
      return data.user;
    };

    const logout = async () => {
      try {
        await api.post("/auth/logout", { refreshToken: window.localStorage.getItem("refreshToken") }, { auth: false });
      } catch {
        /* ignore */
      }
      clearTokens();
      disconnectSocket();
      setUser(null);
    };

    const refreshUser = async () => {
      const me = await api.get("/auth/me");
      setUser(me);
      return me;
    };

    return { user, loading, login, register, logout, refreshUser, setUser };
  }, [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
