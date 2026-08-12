import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { 
  GraduationCap, 
  ShieldCheck, 
  UserCheck, 
  FileText, 
  Lock, 
  ArrowRight,
  BookOpen,
  Users
} from "lucide-react";
import Navbar from "../components/Navbar";

export default function LandingPage() {
  const { t } = useTranslation();

  const portals = [
    {
      role: t("landing.studentPortal", "Student Portal"),
      description: t("landing.studentDesc", "Secure workspace for verified students to join active examination halls, access timed question sheets, and review evaluation reports."),
      link: "/student/login",
      actionText: t("landing.enterStudentPortal", "Enter Student Portal"),
      icon: <GraduationCap className="w-6 h-6 text-rose-600" />,
      bg: "bg-rose-50/50 hover:bg-rose-50",
      border: "border-rose-100 hover:border-rose-200"
    },
    {
      role: t("landing.facultyHub", "Faculty Hub"),
      description: t("landing.facultyDesc", "Secure gateway for professors and instructors to manage private question papers, review real-time proctor logs, and release grades."),
      link: "/faculty/login",
      actionText: t("landing.enterFacultyHub", "Enter Faculty Hub"),
      icon: <Users className="w-6 h-6 text-rose-600" />,
      bg: "bg-rose-50/50 hover:bg-rose-50",
      border: "border-rose-100 hover:border-rose-200"
    },
    {
      role: t("landing.adminPortal", "System Administration"),
      description: t("landing.adminDesc", "Root security panel for system administrators to audit identity rosters, manage global server integrations, and adjust validation thresholds."),
      link: "/admin/login",
      actionText: t("landing.enterAdminConsole", "Enter Admin Console"),
      icon: <Lock className="w-6 h-6 text-rose-600" />,
      bg: "bg-slate-50/50 hover:bg-slate-100",
      border: "border-slate-150 hover:border-slate-200"
    }
  ];

  const features = [
    {
      icon: <ShieldCheck className="w-6 h-6 text-rose-600" />,
      title: t("landing.secureValidation", "Secure Identity Validation"),
      description: t("landing.secureValidationDesc", "Rigorous verification protocols to confirm identity, preventing unauthorized access and securing student records.")
    },
    {
      icon: <Lock className="w-6 h-6 text-rose-600" />,
      title: t("landing.assessmentSafeguards", "Assessment Safeguards"),
      description: t("landing.assessmentSafeguardsDesc", "Built-in browser tracking, active window locking controls, and auto-save timers to maintain maximum test session reliability.")
    },
    {
      icon: <FileText className="w-6 h-6 text-rose-600" />,
      title: t("landing.doubleVerifier", "Double-Verifier Evaluation"),
      description: t("landing.doubleVerifierDesc", "Integrated grading matrices and multi-layered performance records designed for robust academic accountability.")
    }
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col font-sans">
      <Navbar />

      {/* Hero Welcome Header */}
      <header className="py-16 sm:py-24 border-b border-slate-100 bg-linear-to-b from-rose-50/20 to-transparent">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-50 text-rose-700 text-xs font-bold uppercase tracking-wider rounded-full border border-rose-100">
            {t("landing.badge", "Official University Assessment Platform")}
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight max-w-4xl mx-auto">
            {t("app.title", "AI-Proctored Online Examination Platform")}{" "}
            <span className="text-rose-600">{t("app.subtitle", "with Intelligent Performance Evaluation")}</span>
          </h1>

          <p className="text-slate-650 text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed font-medium">
            {t("landing.heroSubtitle", "A secure, role-governed portal designed for students, faculty members, and academic administrators. Maintain assessment standards through validated credentials and precise monitoring.")}
          </p>
        </div>
      </header>

      {/* Main Portals Grid */}
      <main className="max-w-7xl mx-auto w-full px-6 sm:px-8 lg:px-12 py-16">
        <div className="text-center mb-10">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{t("landing.accessGateways", "Access Gateways")}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{t("landing.selectRoleDesc", "Select your designated academic role to log in and access resources.")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {portals.map((portal, idx) => (
            <div 
              key={idx} 
              className={`p-8 rounded-[24px] border ${portal.border} ${portal.bg} flex flex-col justify-between space-y-6 transition-all duration-300 shadow-2xs`}
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center border border-rose-100 shadow-2xs">
                  {portal.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900">{portal.role}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                  {portal.description}
                </p>
              </div>

              <Link
                to={portal.link}
                className="inline-flex items-center justify-center w-full py-3 px-4 bg-white hover:bg-rose-600 text-rose-700 hover:text-white text-xs sm:text-sm font-bold rounded-xl border border-rose-200 hover:border-rose-600 transition-all shadow-2xs cursor-pointer group"
              >
                <span>{portal.actionText}</span>
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          ))}
        </div>
      </main>

      {/* About & Guidelines Section */}
      <section id="about" className="py-16 sm:py-20 bg-slate-50 border-y border-slate-150">
        <div className="max-w-5xl mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <span className="text-[10px] font-bold text-rose-600 uppercase tracking-widest">{t("landing.academicIntegrity", "Academic Integrity")}</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{t("landing.honorCode", "Examination Honor Code")}</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                {t("landing.honorCodeDesc", "Every user logging into this platform must abide by the Academic Integrity Charter. System actions, session verifications, and intelligent AI proctoring controls are logged to confirm identity and preserve the validity of academic achievements.")}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-700">
                  <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                  <span>{t("landing.validatedId", "Validated Institutional ID")}</span>
                </div>
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-700">
                  <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                  <span>{t("landing.encryptedLogs", "Encrypted Evaluation Logs")}</span>
                </div>
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-700">
                  <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                  <span>{t("landing.focusAccountability", "Browser-Focus Accountability")}</span>
                </div>
              </div>
            </div>
            <div className="md:col-span-5 p-6 bg-white border border-slate-150 rounded-2xl shadow-2xs space-y-4">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t("landing.studentGuide", "Student Guide")}</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {t("landing.studentGuideDesc", "First-time students must create an official account with their student email address to enable access to active academic assessments.")}
              </p>
              <Link 
                to="/register" 
                className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <span>{t("landing.registerProfile", "Register Student Profile")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Features Section */}
      <section id="features" className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{t("landing.platformStandards", "Platform Standards")}</h2>
            <p className="text-slate-500 text-xs sm:text-sm font-medium">
              {t("landing.platformStandardsDesc", "A balanced approach to digital testing, focusing on ease of use, security, and administrative transparency.")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feat, idx) => (
              <div key={idx} className="p-8 rounded-2xl border border-slate-150 bg-slate-50/50 space-y-4 hover:bg-white hover:border-rose-200 hover:shadow-xs transition-all duration-300">
                <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center border border-slate-150 shadow-2xs text-rose-600">
                  {feat.icon}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">{feat.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">{feat.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
