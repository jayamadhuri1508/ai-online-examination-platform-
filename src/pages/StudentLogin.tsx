import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTranslation } from "react-i18next";
import { 
  LogIn, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowLeft,
  AlertCircle,
  Database
} from "lucide-react";
import { validateEmail, validatePassword } from "../utils/validation";
import Toast, { ToastType } from "../components/Toast";
import Navbar from "../components/Navbar";

export default function StudentLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  // Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // UI State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<ToastType>("success");

  const handleValidation = (): boolean => {
    const newErrors: Record<string, string> = {};
    const emailErr = validateEmail(email);
    if (emailErr) newErrors.email = emailErr;
    const passErr = validatePassword(password);
    if (passErr) newErrors.password = passErr;
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!handleValidation()) {
      setToastType("error");
      setToastMessage("Please enter valid credentials.");
      return;
    }

    setIsSubmitting(true);
    try {
      const profile = await login(email, password);
      
      // Ensure the logged-in user is actually a Student
      if (profile.role !== "Student") {
        setToastType("error");
        setToastMessage(`Unauthorized: This account has a '${profile.role}' role. Please log in at the correct portal.`);
        return;
      }

      setToastType("success");
      setToastMessage("Signed in successfully! Redirecting...");
      setTimeout(() => {
        navigate("/student/home");
      }, 1000);
    } catch (err: any) {
      setToastType("error");
      setToastMessage(err.message || "Failed to log in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutofill = () => {
    setEmail("student@exam.com");
    setPassword("password123");
    setToastType("success");
    setToastMessage("Autofilled student test credentials!");
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col justify-between font-sans">
      <Navbar />

      <div className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md bg-white p-6 sm:p-8 rounded-[32px] shadow-xl shadow-slate-200/40 border border-slate-200/60">
          
          {/* Back Trigger */}
          <Link to="/" className="inline-flex items-center text-xs font-bold text-slate-400 hover:text-rose-600 mb-6 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> {t("auth.backToLanding", "Back to Landing")}
          </Link>

          {/* Cohesive Tab Bar */}
          <div className="flex gap-1 p-1 bg-slate-100 rounded-2xl mb-8">
            <button
              onClick={() => navigate("/student/login")}
              className="flex-1 py-2 text-xs sm:text-sm font-bold bg-white text-rose-700 shadow-xs rounded-xl transition-all"
            >
              {t("auth.student", "Student")}
            </button>
            <button
              onClick={() => navigate("/faculty/login")}
              className="flex-1 py-2 text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-800 transition-all"
            >
              {t("auth.faculty", "Faculty")}
            </button>
            <button
              onClick={() => navigate("/admin/login")}
              className="flex-1 py-2 text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-800 transition-all"
            >
              {t("auth.admin", "Admin")}
            </button>
          </div>

          <div className="mb-6">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-bold uppercase tracking-wider rounded mb-2">
              {t("auth.studentAssessmentDesk", "Student Assessment Desk")}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">{t("auth.signInButton", "Sign In")}</h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-medium">
              {t("auth.enterInstitutionalCredentials", "Please enter your institutional credentials to access your examinations.")}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">
                {t("auth.emailLabel", "Email Address")}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  placeholder="student@exam.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 bg-slate-50 border ${
                    errors.email ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500" : "border-slate-200 focus:ring-rose-500/20 focus:border-rose-500"
                  } rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:ring-4 focus:outline-none transition-all`}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-rose-500 flex items-center">
                  <AlertCircle className="w-3 h-3 mr-1 shrink-0" /> {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">
                {t("auth.passwordLabel", "Password")}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full pl-10 pr-10 py-3 bg-slate-50 border ${
                    errors.password ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500" : "border-slate-200 focus:ring-rose-500/20 focus:border-rose-500"
                  } rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:ring-4 focus:outline-none transition-all`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-650 focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-rose-500">{errors.password}</p>}
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between text-xs font-semibold px-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-500 hover:text-slate-700">
                <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500" />
                <span>{t("auth.rememberMe", "Remember me")}</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-400 text-white font-bold rounded-2xl shadow-lg shadow-rose-100 hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>{t("auth.verifyingIdentity", "Verifying identity...")}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4.5 h-4.5" />
                  <span>{t("auth.signInToStudentHall", "Sign In to Student Hall")}</span>
                </>
              )}
            </button>

            {/* Demo Sandbox Credentials */}
            <button
              type="button"
              onClick={handleAutofill}
              className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-2xl border border-rose-200/50 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-rose-600" />
              <span>{t("auth.autofillCredentials", "Autofill Verification Account")}</span>
            </button>

            {/* Registration Prompt */}
            <div className="mt-6 text-center text-xs sm:text-sm text-slate-500">
              {t("auth.newStudentPrompt", "New student to the platform?")}{" "}
              <Link to="/register?role=Student" className="text-rose-600 font-bold hover:underline">
                {t("auth.createStudentProfile", "Create your student profile")}
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Slide-In Toast Notification */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() => setToastMessage(null)}
        />
      )}
    </div>
  );
}
