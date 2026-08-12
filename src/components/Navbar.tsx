import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTranslation } from "react-i18next";
import { GraduationCap, ShieldAlert, LogOut, LayoutDashboard, Database, User } from "lucide-react";
import LanguageSwitcher from "./LanguageSwitcher";
import InstallPWA from "./InstallPWA";

export default function Navbar() {
  const { user, logout, isSimulatedMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch (err) {
      console.error(err);
    }
  };

  // Determine home dashboard path based on role
  const getDashboardPath = () => {
    if (!user) return "/";
    switch (user.role) {
      case "Student":
        return "/student/home";
      case "Faculty":
        return "/faculty/home";
      case "Admin":
        return "/admin/home";
      default:
        return "/";
    }
  };

  return (
    <nav className="sticky top-0 z-40 w-full bg-white border-b border-slate-100 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-3">
            <Link to="/" className="flex items-center space-x-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center text-white shadow-md shadow-rose-100 group-hover:bg-rose-700 transition-colors">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <span className="font-extrabold text-slate-900 tracking-tight block leading-none text-xs sm:text-sm">
                  {t("app.title", "AI-Proctored Online Examination Platform")}
                </span>
                <span className="text-[9px] text-slate-400 font-bold tracking-wider uppercase block mt-1">
                  {t("app.subtitle", "with Intelligent Performance Evaluation")}
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center space-x-3">
            <InstallPWA compact />
            <LanguageSwitcher compact />

            {user ? (
              <div className="flex items-center space-x-3">
                <Link
                  to={getDashboardPath()}
                  className="hidden sm:flex items-center space-x-1.5 text-sm font-semibold text-slate-700 hover:text-rose-600 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-all"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>{t("nav.dashboard", "Exam Dashboard")}</span>
                </Link>

                <div className="flex items-center space-x-2 pl-2 border-l border-slate-100">
                  <div className="flex flex-col items-end hidden sm:flex">
                    <span className="text-xs font-bold text-slate-800">{user.fullname}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 bg-rose-50 text-rose-700 rounded-md uppercase tracking-wider">{user.role}</span>
                  </div>
                  
                  <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200 flex items-center justify-center text-xs">
                    {user.fullname.charAt(0).toUpperCase()}
                  </div>

                  <button
                    onClick={handleLogout}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-all cursor-pointer"
                    title={t("nav.logout", "Sign Out")}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/register"
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    location.pathname === "/register"
                      ? "text-rose-600 bg-rose-50"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  {t("auth.registerButton", "Register")}
                </Link>

                <div className="h-4 w-px bg-slate-200 mx-1"></div>
                
                <Link
                  to="/student/login"
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-100 hover:shadow-lg hover:shadow-rose-200 transition-all cursor-pointer"
                >
                  {t("auth.signInButton", "Sign In")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
