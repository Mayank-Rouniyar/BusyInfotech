import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stalledCount, setStalledCount] = useState(0);

  const refreshStalledCount = useCallback(async (role) => {
    if (role !== "recruiter") {
      setStalledCount(0);
      return;
    }
    try {
      const res = await api.get("/applications/alerts/stalled");
      setStalledCount(res.data?.data?.count ?? 0);
    } catch {
      setStalledCount(0);
    }
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const res = await api.get("/users/current-user");
      const currentUser = res.data?.data || null;
      setUser(currentUser);
      if (currentUser) {
        await refreshStalledCount(currentUser.role);
      }
    } catch {
      setUser(null);
      setStalledCount(0);
    } finally {
      setLoading(false);
    }
  }, [refreshStalledCount]);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (email, password) => {
    const res = await api.post("/users/login", { email, password });
    const loggedInUser = res.data?.data?.safeUser;
    setUser(loggedInUser);
    await refreshStalledCount(loggedInUser?.role);
    return loggedInUser;
  };

  const register = async (name, email, password, role) => {
    await api.post("/users/register", { name, email, password, role });
    return await login(email, password);
  };

  const logout = async () => {
    try {
      await api.post("/users/logout");
    } finally {
      setUser(null);
      setStalledCount(0);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        stalledCount,
        refreshStalledCount: () => refreshStalledCount(user?.role),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
