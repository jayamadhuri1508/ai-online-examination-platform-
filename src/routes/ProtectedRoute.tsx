import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium text-sm animate-pulse">Loading secure platform...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Redirect to respective login page depending on path context, or default landing
    let loginPath = "/";
    if (location.pathname.startsWith("/student")) {
      loginPath = "/student/login";
    } else if (location.pathname.startsWith("/faculty")) {
      loginPath = "/faculty/login";
    } else if (location.pathname.startsWith("/admin")) {
      loginPath = "/admin/login";
    }
    
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
