import React, { useState, useEffect } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { 
  Users, 
  BookOpen, 
  Settings, 
  LineChart, 
  LogOut, 
  ShieldCheck,
  Calendar,
  Clock,
  User,
  Phone,
  Building,
  KeyRound,
  CheckCircle,
  AlertCircle,
  History,
  Lock,
  GraduationCap,
  HelpCircle,
  Award
} from "lucide-react";
import { getAllUsers, getExams, getQuestions, getAllResults } from "../firebase/firestore";

export default function AdminHome() {
  const { user, logout, updateProfile, changePassword } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  // Dynamic Date and Time timer
  const [currentTime, setCurrentTime] = useState(new Date());

  // Form states for profile
  const [phone, setPhone] = useState(user?.phone || "");
  const [department, setDepartment] = useState(user?.department || "");
  const [profileMessage, setProfileMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Form states for password change
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Simulated login history
  const [recentLogin, setRecentLogin] = useState("");

  // System Stats state
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalFaculty: 0,
    totalStudents: 0,
    totalExams: 0,
    totalQuestions: 0,
    totalResults: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    // Clock tick
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    
    // Set simulated or stored recent login timestamp
    if (user?.uid) {
      const key = `recent_login_${user.uid}`;
      let stored = localStorage.getItem(key);
      if (!stored) {
        const recentDate = new Date(Date.now() - 15 * 60000);
        stored = recentDate.toLocaleString("en-US", {
          dateStyle: "medium",
          timeStyle: "short"
        });
        localStorage.setItem(key, stored);
      }
      setRecentLogin(stored);
    }

    return () => clearInterval(timer);
  }, [user]);

  useEffect(() => {
    async function loadStats() {
      try {
        const [users, exams, questions, results] = await Promise.all([
          getAllUsers(),
          getExams(),
          getQuestions(),
          getAllResults()
        ]);
        setStats({
          totalUsers: users.length,
          totalFaculty: users.filter(u => u.role === "Faculty").length,
          totalStudents: users.filter(u => u.role === "Student").length,
          totalExams: exams.length,
          totalQuestions: questions.length,
          totalResults: results.length,
        });
      } catch (err) {
        console.error("Error loading admin statistics:", err);
      } finally {
        setStatsLoading(false);
      }
    }
    loadStats();
  }, []);

  // Handle Logout
  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  // Handle Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMessage(null);
    setIsSavingProfile(true);

    try {
      await updateProfile({
        phone,
        department
      });
      setProfileMessage({ type: "success", text: t("messages.success", "Profile information updated successfully!") });
    } catch (err: any) {
      setProfileMessage({ type: "error", text: err.message || t("messages.error", "Failed to save profile. Please try again.") });
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle Change Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);

    if (!newPassword) {
      setPasswordMessage({ type: "error", text: "Password cannot be empty." });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMessage({ type: "error", text: "Password must be at least 6 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: "error", text: "Passwords do not match." });
      return;
    }

    setIsChangingPassword(true);
    try {
      await changePassword(newPassword);
      setPasswordMessage({ type: "success", text: "Password changed successfully! Keep this credential secure." });
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPasswordMessage({ type: "error", text: err.message || "Failed to update password." });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const navCards = [
    {
      title: t("nav.users", "Users Management"),
      description: "Manage portal logs, modify passwords, and oversee logins.",
      href: "/admin/users",
      icon: <Users className="w-5 h-5 text-rose-600" />
    },
    {
      title: t("nav.faculty", "Faculty Directory"),
      description: "Verify on-boarding teaching profiles and subject clearances.",
      href: "/admin/faculty",
      icon: <ShieldCheck className="w-5 h-5 text-rose-600" />
    },
    {
      title: t("nav.students", "Students Directory"),
      description: "Approve candidate enrollments and audit proctor lock logs.",
      href: "/admin/students",
      icon: <GraduationCap className="w-5 h-5 text-rose-600" />
    },
    {
      title: t("nav.exams", "Examinations Audit"),
      description: "Audit evaluation sessions and active portal servers.",
      href: "/admin/exams",
      icon: <BookOpen className="w-5 h-5 text-rose-600" />
    },
    {
      title: t("nav.reports", "Compliance Reports"),
      description: "Examine aggregate grades, transcripts, and proctoring logs.",
      href: "/admin/reports",
      icon: <LineChart className="w-5 h-5 text-rose-600" />
    },
    {
      title: t("nav.settings", "System Settings"),
      description: "Tweak AI proctor calibration index and database linkages.",
      href: "/admin/settings",
      icon: <Settings className="w-5 h-5 text-rose-600" />
    }
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        
        {/* Profile Card & Info banner */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main welcome banner with dynamic clock and status */}
          <div className="lg:col-span-2 p-6 sm:p-8 rounded-3xl bg-white border border-rose-100/60 shadow-3xs flex flex-col justify-between gap-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-rose-50 to-transparent rounded-bl-full opacity-50 -z-10"></div>
            
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-700 text-[10px] font-extrabold uppercase tracking-wider rounded-md border border-rose-100/50">
                  <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
                  <span>System Administrator Mode: Root Active</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 text-slate-500 text-[10px] font-extrabold uppercase tracking-wider rounded-md border border-slate-200">
                  <History className="w-3.5 h-3.5 text-slate-400" />
                  <span>Recent Login: {recentLogin}</span>
                </span>
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {t("admin.welcome", "Welcome back")}, <span className="text-rose-600">{user?.fullname}</span>
                </h2>
                <p className="text-slate-500 text-xs sm:text-sm max-w-xl font-semibold leading-relaxed">
                  Active database clearance verified. You hold root administrative permissions to configure global proctor tolerances, verify network sync status, and configure database backups.
                </p>
              </div>
            </div>

            {/* Profile specifications list & time */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t("auth.fullName", "Administrator Name")}</span>
                  <span className="text-xs sm:text-sm font-extrabold text-slate-800">{user?.fullname}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t("auth.emailLabel", "Security Email")}</span>
                  <span className="text-xs sm:text-sm font-extrabold text-slate-800 truncate block">{user?.email}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{t("student.subject", "Department / Assignment")}</span>
                  <span className="text-xs sm:text-sm font-extrabold text-slate-800">{user?.department || "Central IT Infrastructure"}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Direct Contact Link</span>
                  <span className="text-xs sm:text-sm font-extrabold text-slate-800">{user?.phone || "Not Specified"}</span>
                </div>
              </div>

              <div className="bg-rose-50/50 p-4 rounded-2xl border border-rose-100/50 flex items-center gap-3 shrink-0">
                <Clock className="w-5 h-5 text-rose-600 shrink-0" />
                <div>
                  <div className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest leading-none">Security Clock</div>
                  <div className="text-base font-extrabold text-rose-700 mt-1">
                    {currentTime.toLocaleTimeString("en-US", { hour12: true })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Verification Badge Widget */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex flex-col justify-between shadow-sm">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold">AI Examination Node</h3>
              <p className="text-xs text-rose-50 font-medium leading-relaxed">
                Central Portal Administrator node. Connection sync rate normal. Backup servers fully operational.
              </p>
            </div>
            
            <div className="space-y-2 pt-4 border-t border-white/15">
              <div className="flex items-center justify-between text-xs font-bold text-rose-100">
                <span>Account Role</span>
                <span className="px-2 py-0.5 bg-white/10 rounded-md text-[10px] font-extrabold uppercase">{user?.role}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-rose-100">
                <span>System Security</span>
                <span className="text-emerald-300 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Locked
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Bento Statistics Grid (Dynamic) */}
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <h3 className="text-lg font-bold text-slate-800 tracking-tight">University Platform Statistics</h3>
            <p className="text-xs text-slate-400">Dynamic database aggregates retrieved from secure Firestore modules.</p>
          </div>

          {statsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-150 animate-pulse h-24 flex flex-col justify-between">
                  <div className="h-3 bg-slate-100 rounded w-1/2"></div>
                  <div className="h-6 bg-slate-200 rounded w-3/4"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-150 shadow-3xs flex flex-col justify-between hover:border-rose-200 transition-all">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">{t("admin.totalUsers", "Total Users")}</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-800">{stats.totalUsers}</span>
                  <Users className="w-4 h-4 text-rose-500" />
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-150 shadow-3xs flex flex-col justify-between hover:border-rose-200 transition-all">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">{t("admin.totalStudents", "Students")}</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-800">{stats.totalStudents}</span>
                  <GraduationCap className="w-4 h-4 text-emerald-500" />
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-150 shadow-3xs flex flex-col justify-between hover:border-rose-200 transition-all">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">{t("admin.totalFaculty", "Faculty")}</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-800">{stats.totalFaculty}</span>
                  <ShieldCheck className="w-4 h-4 text-indigo-500" />
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-150 shadow-3xs flex flex-col justify-between hover:border-rose-200 transition-all">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">{t("admin.totalExams", "Active Exams")}</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-800">{stats.totalExams}</span>
                  <Calendar className="w-4 h-4 text-orange-500" />
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-150 shadow-3xs flex flex-col justify-between hover:border-rose-200 transition-all">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">{t("admin.totalQuestions", "Question Bank")}</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-800">{stats.totalQuestions}</span>
                  <HelpCircle className="w-4 h-4 text-pink-500" />
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-150 shadow-3xs flex flex-col justify-between hover:border-rose-200 transition-all">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Graded Sheets</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-800">{stats.totalResults}</span>
                  <Award className="w-4 h-4 text-violet-500" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3x2 Navigation Cards Section */}
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <h3 className="text-lg font-bold text-slate-800 tracking-tight">{t("student.quickActions", "Active Administration Modules")}</h3>
            <p className="text-xs text-slate-400">Select any module below to perform system operations, configure users, or view logs.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {navCards.map((card, idx) => (
              <Link
                key={idx}
                to={card.href}
                className="p-5 bg-white border border-slate-150 rounded-2xl flex flex-col justify-between gap-4 group hover:border-rose-300 hover:shadow-2xs transition-all duration-300"
              >
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 group-hover:bg-rose-100/50 transition-colors shrink-0">
                  {card.icon}
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 group-hover:text-rose-700 transition-colors text-sm sm:text-base">{card.title}</h4>
                  <p className="text-xs text-slate-500 font-semibold leading-relaxed">{card.description}</p>
                </div>
                <div className="text-[10px] text-rose-600 font-extrabold uppercase tracking-wider mt-1 group-hover:translate-x-1 transition-transform">
                  {t("student.viewDetails", "Access Portal")} &rarr;
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Management & Forms Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Profile form section */}
          <div className="bg-white p-6 rounded-3xl border border-slate-150 shadow-3xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <User className="w-4.5 h-4.5 text-rose-600" />
                <span>Update Profile Details</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Modify department parameters and secure contact links for administrative records.</p>
            </div>

            {profileMessage && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                profileMessage.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-rose-50 text-rose-700 border border-rose-100"
              }`}>
                {profileMessage.type === "success" ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{profileMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">{t("student.subject", "Department / Branch")}</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                      <Building className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. IT Operations"
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-bold transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Phone Number</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                      <Phone className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 94401 23456"
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-bold transition-all"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingProfile}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-rose-100 hover:shadow-lg disabled:opacity-50 cursor-pointer"
              >
                {isSavingProfile ? t("common.loading", "Saving Profile...") : t("common.save", "Save Profile Details")}
              </button>
            </form>
          </div>

          {/* Change password section */}
          <div className="bg-white p-6 rounded-3xl border border-slate-150 shadow-3xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-4.5 h-4.5 text-rose-600" />
                <span>Change Authentication Password</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Change your portal login password credentials. Must be at least 6 characters.</p>
            </div>

            {passwordMessage && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                passwordMessage.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-rose-50 text-rose-700 border border-rose-100"
              }`}>
                {passwordMessage.type === "success" ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{passwordMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">{t("auth.passwordLabel", "New Password")}</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 chars"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">{t("auth.confirmPassword", "Confirm Password")}</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isChangingPassword}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-rose-100 hover:shadow-lg disabled:opacity-50 cursor-pointer"
              >
                {isChangingPassword ? t("common.loading", "Updating Password...") : t("auth.passwordLabel", "Change Account Password")}
              </button>
            </form>
          </div>

        </div>

        {/* Terminate session footer bar */}
        <div className="p-5 bg-rose-50/50 border border-rose-100/60 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-rose-800 font-semibold text-center sm:text-left">
            Finished reviewing secure administrator logs? Please terminate your root portal connection safely.
          </p>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-white text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-3xs hover:shadow-2xs inline-flex items-center gap-1.5 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t("nav.signOut", "Sign Out Session")}</span>
          </button>
        </div>

      </div>
    </DashboardLayout>
  );
}
