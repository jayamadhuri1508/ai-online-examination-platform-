import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../components/LanguageSwitcher";
import InstallPWA from "../components/InstallPWA";
import { 
  GraduationCap, 
  LogOut, 
  LayoutDashboard, 
  BookOpen, 
  Award, 
  HelpCircle, 
  ShieldAlert, 
  Users, 
  Settings, 
  ShieldCheck, 
  LineChart, 
  Menu, 
  X,
  BookMarked,
  ClipboardCheck
} from "lucide-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
  hideSidebar?: boolean;
}

export default function DashboardLayout({ children, hideSidebar = false }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch (err) {
      console.error(err);
    }
  };

  if (!user) return null;

  // Active link helper
  const isActive = (path: string) => location.pathname === path;

  // Get active navigation based on user role
  const getNavigation = () => {
    switch (user.role) {
      case "Student":
        return [
          { name: t("nav.dashboard", "Dashboard"), href: "/student/home", icon: LayoutDashboard },
          { name: t("nav.myExams", "My Exams"), href: "/student/exams", icon: BookOpen },
          { name: t("nav.results", "Results"), href: "/student/results", icon: Award },
        ];
      case "Faculty":
        return [
          { name: t("nav.dashboard", "Dashboard"), href: "/faculty/home", icon: LayoutDashboard },
          { name: t("nav.subjects", "Subjects"), href: "/faculty/subjects", icon: BookMarked },
          { name: t("nav.questionBank", "Question Bank"), href: "/faculty/questions", icon: HelpCircle },
          { name: t("nav.exams", "Exams"), href: "/faculty/exams", icon: BookOpen },
          { name: t("nav.students", "Students"), href: "/faculty/students", icon: Users },
          { name: t("nav.pendingReviews", "Pending Reviews"), href: "/faculty/reviews", icon: ClipboardCheck },
          { name: t("nav.results", "Results"), href: "/faculty/results", icon: Award },
        ];
      case "Admin":
        return [
          { name: t("nav.dashboard", "Dashboard"), href: "/admin/home", icon: LayoutDashboard },
          { name: t("nav.subjects", "Subjects"), href: "/admin/subjects", icon: BookMarked },
          { name: t("nav.users", "Users"), href: "/admin/users", icon: Users },
          { name: t("nav.faculty", "Faculty"), href: "/admin/faculty", icon: ShieldCheck },
          { name: t("nav.students", "Students"), href: "/admin/students", icon: GraduationCap },
          { name: t("nav.exams", "Exams"), href: "/admin/exams", icon: BookOpen },
          { name: t("nav.reports", "Reports"), href: "/admin/reports", icon: LineChart },
          { name: t("nav.settings", "Settings"), href: "/admin/settings", icon: Settings },
        ];
      default:
        return [];
    }
  };

  const navItems = getNavigation();

  return (
    <div className="min-h-screen bg-[#FCFCFD] flex flex-col font-sans text-slate-800 w-full">
      
      {/* 1. Global Header & Top Horizontal Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-rose-100/60 shadow-2xs w-full">
        {/* Top Branding & Actions Bar */}
        <div className="px-4 py-3 sm:px-6 w-full flex items-center justify-between gap-3">
          
          {/* Logo, Mobile Menu Toggle & University Name */}
          <div className="flex items-center gap-3">
            {!hideSidebar && (
              <button 
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg md:hidden transition-colors cursor-pointer"
                aria-label="Toggle Navigation Menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}

            <Link to={`/${user.role.toLowerCase()}/home`} className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white shadow-sm shadow-rose-100 group-hover:from-rose-600 group-hover:to-pink-700 transition-colors shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="font-extrabold text-slate-900 tracking-tight text-xs sm:text-[13px] md:text-sm uppercase leading-tight line-clamp-1">
                  {t("app.title", "AI-PROCTORED ONLINE EXAMINATION PLATFORM")}
                </span>
                <span className="text-[10px] text-rose-600 font-bold tracking-tight line-clamp-1 uppercase">
                  {t("app.subtitle", "With Intelligent Performance Evaluation")}
                </span>
              </div>
              <div className="flex sm:hidden flex-col">
                <span className="font-extrabold text-slate-900 tracking-tight text-xs leading-none">
                  {t("app.shortTitle", "AI EXAM PORTAL")}
                </span>
                <span className="text-[9px] text-rose-600 font-bold tracking-tight uppercase leading-none mt-1">
                  {t("app.shortSubtitle", "Secure Proctoring")}
                </span>
              </div>
            </Link>
          </div>

          {/* User Profile Info, PWA Install & Language Switcher */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Install PWA Button */}
            <InstallPWA compact />

            {/* Language Switcher */}
            <LanguageSwitcher compact />

            <div className="flex items-center gap-2 pl-2 border-l border-slate-150">
              <div className="flex flex-col items-end hidden lg:flex">
                <span className="text-xs font-bold text-slate-800">{user.fullname}</span>
                <span className="inline-flex items-center gap-1 text-[9px] font-extrabold px-1.5 py-0.5 bg-rose-50 text-rose-700 rounded-md uppercase tracking-wider border border-rose-100/50 mt-0.5">
                  {user.role}
                </span>
              </div>
              
              {/* Profile Icon Avatar */}
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200 flex items-center justify-center shadow-3xs shrink-0 select-none text-xs">
                {user.fullname.charAt(0).toUpperCase()}
              </div>

              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-all cursor-pointer flex items-center gap-1 text-xs font-bold border border-slate-100 hover:border-rose-200"
                title={t("nav.logout", "Logout")}
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden xl:inline">{t("nav.logout", "Logout")}</span>
              </button>
            </div>
          </div>

        </div>

        {/* Top Horizontal Navigation Bar (Desktop & Tablet) */}
        {!hideSidebar && (
          <div className="hidden md:block bg-slate-50/80 border-t border-slate-100 px-4 sm:px-6 w-full">
            <div className="w-full flex items-center overflow-x-auto py-2 gap-2 scrollbar-none">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider pr-2 border-r border-slate-200 shrink-0 hidden lg:inline-block">
                {user.role} Nav
              </span>
              <nav className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
                {navItems.map((item) => {
                  const IconComponent = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                        active 
                          ? "bg-rose-600 text-white shadow-xs font-extrabold" 
                          : "text-slate-600 hover:text-rose-600 hover:bg-white border border-transparent hover:border-slate-200"
                      }`}
                    >
                      <IconComponent className={`w-3.5 h-3.5 shrink-0 ${active ? "text-white" : "text-slate-400 group-hover:text-rose-500"}`} />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        )}
      </header>


      {/* 2. Responsive Mobile Overlay Sidebar Menu */}
      {!hideSidebar && isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-50 flex md:hidden bg-slate-900/40 backdrop-blur-xs" 
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div 
            className="w-64 bg-white h-full p-5 flex flex-col border-r border-rose-100 shadow-xl" 
            onClick={e => e.stopPropagation()}
          >
            {/* Header of mobile drawer */}
            <div className="flex items-center justify-between pb-5 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-rose-600 flex items-center justify-center text-white font-bold text-sm">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <span className="font-extrabold text-xs text-slate-900 uppercase tracking-tight">{t("nav.navigation", "Navigation")}</span>
              </div>
              <button 
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* User profile capsule */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-150 mb-5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center justify-center text-xs">
                {user.fullname.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate leading-none">{user.fullname}</p>
                <span className="text-[9px] font-extrabold text-rose-600 uppercase tracking-wider">{user.role}</span>
              </div>
            </div>

            {/* Navigation links inside drawer */}
            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const IconComponent = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      active 
                        ? "bg-rose-50 text-rose-700 border-l-4 border-rose-600 shadow-3xs" 
                        : "text-slate-500 hover:text-rose-600 hover:bg-slate-50"
                    }`}
                  >
                    <IconComponent className={`w-4 h-4 shrink-0 ${active ? "text-rose-600" : "text-slate-400 group-hover:text-rose-500"}`} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Signout button in drawer */}
            <div className="pt-5 border-t border-slate-100 mt-auto">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 hover:bg-rose-100/80 text-rose-700 text-xs font-bold rounded-xl border border-rose-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t("nav.signOut", "Sign Out")}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Main Frame containing Main Body */}
      <div className="flex-grow flex flex-col min-w-0 w-full">
        {/* Main Scrollable Body */}
        <main className="flex-grow min-w-0 flex flex-col justify-between w-full">
          <div className="p-4 sm:p-6 lg:p-8 space-y-6 flex-grow w-full">
            {/* Context Verification Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse"></span>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                  {user.role} {t("nav.commandTerminal", "Command Terminal")}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-extrabold text-rose-600 uppercase bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100/30">
                {t("nav.secureSessionActive", "Secure Session Active")}
              </div>
            </div>

            {/* Children content injection */}
            <div className="animate-fade-in w-full">
              {children}
            </div>
          </div>
        </main>

      </div>

    </div>
  );
}
