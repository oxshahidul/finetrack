import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authService } from "../services";
import toast from "react-hot-toast";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("finetrack_user");
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { user } = await authService.me();
      setUser(user);
      localStorage.setItem("finetrack_user", JSON.stringify(user));
      return user;
    } catch {
      logout();
      return null;
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("finetrack_token");
    if (!token) {
      setLoading(false);
      return;
    }
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const login = async (payload) => {
    const { token, user } = await authService.login(payload);
    localStorage.setItem("finetrack_token", token);
    localStorage.setItem("finetrack_user", JSON.stringify(user));
    setUser(user);
    toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
    return user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      /* ignore */
    }
    localStorage.removeItem("finetrack_token");
    localStorage.removeItem("finetrack_user");
    setUser(null);
  };

  const value = { user, loading, login, logout, refresh, setUser };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export default AuthContext;
