// components/ProtectedRoute.jsx
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { isAuthenticated, SESSION_EXPIRED_EVENT } from "../config/auth";

export default function ProtectedRoute({ children }) {
  const [authenticated, setAuthenticated] = useState(isAuthenticated);

  useEffect(() => {
    const handleSessionExpired = () => setAuthenticated(false);
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, []);

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}