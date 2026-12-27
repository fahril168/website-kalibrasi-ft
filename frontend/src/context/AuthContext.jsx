import React, { createContext, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, clearTokens, save } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!localStorage.getItem("access")) {
      setUser(null);
      return;
    }
    api.get("/auth/me")
      .then((r) => setUser(r.data))
      .catch(() => {
        clearTokens();
        setUser(null);
      });
  }, []);

  async function login(identifier, password) {
    const { data } = await api.post("/auth/login", { identifier, password });
    save(data);
    queryClient.clear();
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch {
      // tetap hapus sesi lokal meski server gagal
    }
    clearTokens();
    setUser(null);
    queryClient.clear();
  }

  async function refreshUser() {
    const { data } = await api.get("/auth/me");
    setUser(data);
    return data;
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
