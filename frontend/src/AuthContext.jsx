import { createContext, useContext, useEffect, useState } from "react";
import { loginRequest, registerRequest, fetchMe } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("crisisiq_token"));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    fetchMe(token)
      .then(setUser)
      .catch(() => {
        // token expired or invalid
        localStorage.removeItem("crisisiq_token");
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  async function login(username, password) {
    const data = await loginRequest(username, password);
    localStorage.setItem("crisisiq_token", data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }

  async function register(username, password, adminCode) {
    const data = await registerRequest(username, password, adminCode);
    localStorage.setItem("crisisiq_token", data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem("crisisiq_token");
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
