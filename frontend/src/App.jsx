import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import PublicDashboardPage from "./pages/PublicDashboardPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import { useAuth } from "./AuthContext";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8000/ws/dashboard";

export default function App() {
  const { user, loading } = useAuth();
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  // Single shared websocket connection for the whole app, regardless of role.
  // Pages subscribe to the "crisisiq:report-update" window event to react to it.
  useEffect(() => {
    let retryTimer;

    function connect() {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        retryTimer = setTimeout(connect, 3000);
      };
      ws.onerror = () => ws.close();

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "report_update") {
            window.dispatchEvent(new CustomEvent("crisisiq:report-update", { detail: msg }));
          }
        } catch (err) {
          console.error("Bad websocket message:", err);
        }
      };
    }

    connect();
    return () => {
      clearTimeout(retryTimer);
      wsRef.current?.close();
    };
  }, []);

  if (loading) {
    return <div className="loading-screen">Loading CrisisIQ…</div>;
  }

  return (
    <div className="app-shell">
      {user && <Navbar connected={connected} />}

      <Routes>
        <Route path="/login" element={user ? <Navigate to={user.role === "admin" ? "/admin" : "/"} replace /> : <LoginPage />} />
        <Route path="/register" element={user ? <Navigate to={user.role === "admin" ? "/admin" : "/"} replace /> : <RegisterPage />} />

        <Route
          path="/"
          element={
            <ProtectedRoute requireRole="public">
              <PublicDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute requireRole="admin">
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
