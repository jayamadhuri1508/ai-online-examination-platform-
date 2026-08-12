import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldAlert, ArrowLeft, LogOut, Home } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import Navbar from "../components/Navbar";

export default function UnauthorizedPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const getDashboardPath = () => {
    if (!user) return "/";
    switch (user.role) {
      case "Student": return "/student/home";
      case "Faculty": return "/faculty/home";
      case "Admin": return "/admin/home";
      default: return "/";
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      <Navbar />

      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mx-auto animate-bounce">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{t("common.accessRestricted", "Access Restricted")}</h2>
            <p className="text-slate-500 text-sm">
              {t("common.accessRestrictedDesc", "You do not possess the required role clearance to view this directory dashboard.")}
            </p>
          </div>

          {user && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-left text-xs space-y-1">
              <p className="font-semibold text-slate-800">{t("common.activeProfileStatus", "Active Profile Status:")}</p>
              <p className="text-slate-600">{t("auth.fullName", "Name")}: <span className="font-medium">{user.fullname}</span></p>
              <p className="text-slate-600">{t("common.identifiedRole", "Identified Role:")} <span className="font-semibold text-blue-600 uppercase">{user.role}</span></p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            {user ? (
              <>
                <Link
                  to={getDashboardPath()}
                  className="w-full inline-flex items-center justify-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-blue-100 transition-all cursor-pointer"
                >
                  <Home className="w-4 h-4 mr-2" />
                  <span>{t("nav.dashboard", "Go to My Dashboard")}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full inline-flex items-center justify-center px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm rounded-xl border border-slate-200 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  <span>{t("common.signWithAnotherRole", "Sign In Another Role")}</span>
                </button>
              </>
            ) : (
              <Link
                to="/"
                className="w-full inline-flex items-center justify-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                <span>{t("common.returnToHome", "Return to Home")}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
