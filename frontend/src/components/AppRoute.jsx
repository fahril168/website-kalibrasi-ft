import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { isAllowedPath } from "../menu";

export default function AppRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="font-label text-label-lg animate-pulse text-on-surface-variant">Memuat data pengguna...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!isAllowedPath(user.role, location.pathname)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
