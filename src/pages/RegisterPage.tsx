import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTranslation } from "react-i18next";
import { 
  UserPlus, 
  Mail, 
  Lock, 
  User, 
  Phone, 
  Building2, 
  Eye, 
  EyeOff, 
  ArrowLeft,
  AlertCircle
} from "lucide-react";
import { 
  validateEmail, 
  validatePassword, 
  validateFullname, 
  validatePhone, 
  validateDepartment 
} from "../utils/validation";
import Toast, { ToastType } from "../components/Toast";
import Navbar from "../components/Navbar";
import { UserRole } from "../types";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();

  // Get initial role from query param, default to Student
  const queryRole = searchParams.get("role");
  const initialRole = (queryRole && ["Student", "Faculty", "Admin"].includes(queryRole) ? queryRole : "Student") as UserRole;

  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);

  // Form State
  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [department, setDepartment] = useState("");
  const [phone, setPhone] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [adminId, setAdminId] = useState("");

  // UI State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<ToastType>("success");

  const departments = [
    "Computer Science",
    "Artificial Intelligence & ML",
    "Information Technology",
    "Electrical & Electronics Engineering",
    "Mechanical Engineering",
    "Business Administration"
  ];

  const handleValidation = (): boolean => {
    const newErrors: Record<string, string> = {};

    const nameErr = validateFullname(fullname);
    if (nameErr) newErrors.fullname = nameErr;

    const emailErr = validateEmail(email);
    if (emailErr) newErrors.email = emailErr;

    const passErr = validatePassword(password);
    if (passErr) newErrors.password = passErr;

    if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    const deptErr = validateDepartment(department);
    if (deptErr) newErrors.department = deptErr;

    const phoneErr = validatePhone(phone);
    if (phoneErr) newErrors.phone = phoneErr;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!handleValidation()) {
      setToastType("error");
      setToastMessage("Please resolve the validation errors.");
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        fullname: fullname.trim(),
        email: email.trim(),
        role: selectedRole,
        department,
        phone: phone.trim() || undefined,
        employeeId: selectedRole === "Faculty" && employeeId.trim() ? employeeId.trim() : undefined,
        adminId: selectedRole === "Admin" && adminId.trim() ? adminId.trim() : undefined,
        password123: password,
      });

      setToastType("success");
      setToastMessage(`${selectedRole} account registered successfully! Redirecting to sign in...`);
      setTimeout(() => {
        if (selectedRole === "Student") {
          navigate("/student/login");
        } else if (selectedRole === "Faculty") {
          navigate("/faculty/login");
        } else if (selectedRole === "Admin") {
          navigate("/admin/login");
        }
      }, 1500);
    } catch (err: any) {
      setToastType("error");
      setToastMessage(err.message || "Registration failed. Please check details.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper values for dynamic content based on selected role
  const getRoleHeader = () => {
    switch (selectedRole) {
      case "Faculty":
        return {
          title: t("auth.createFacultyProfile", "Create Faculty Profile"),
          desc: "Register to manage question banks, schedule examinations, and evaluate student performance."
        };
      case "Admin":
        return {
          title: t("auth.createAdminProfile", "Create Admin Profile"),
          desc: "Register to manage subjects, users, view logs, and configure system-wide platform settings."
        };
      default:
        return {
          title: t("auth.createStudentProfile", "Create Student Profile"),
          desc: "Verify your institutional identity to complete authentication and access your student dashboard."
        };
    }
  };

  const header = getRoleHeader();

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col justify-between font-sans">
      <Navbar />

      <div className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-lg bg-white p-6 sm:p-8 rounded-[32px] shadow-xl shadow-slate-200/40 border border-slate-200/60">
          
          {/* Back Trigger */}
          <Link to="/" className="inline-flex items-center text-xs font-bold text-slate-400 hover:text-rose-600 mb-6 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> {t("auth.backToLanding", "Back to Landing")}
          </Link>

          {/* Cohesive Role Selector Tab Bar */}
          <div className="flex gap-1 p-1 bg-slate-100 rounded-2xl mb-8">
            <button
              type="button"
              onClick={() => {
                setSelectedRole("Student");
                setErrors({});
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                selectedRole === "Student" ? "bg-white text-rose-700 shadow-xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t("auth.student", "Student")}
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRole("Faculty");
                setErrors({});
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                selectedRole === "Faculty" ? "bg-white text-rose-700 shadow-xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t("auth.faculty", "Faculty")}
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRole("Admin");
                setErrors({});
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                selectedRole === "Admin" ? "bg-white text-rose-700 shadow-xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t("auth.admin", "Admin")}
            </button>
          </div>

          <div className="mb-6">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-bold uppercase tracking-wider rounded mb-2">
              {t("auth.registrationTitle", "Create Account")}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">{header.title}</h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-medium">
              {header.desc}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">{t("auth.fullName", "Full Name")}</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Jane Doe"
                  value={fullname}
                  onChange={(e) => setFullname(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 bg-slate-50 border ${
                    errors.fullname ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500" : "border-slate-200 focus:ring-rose-500/20 focus:border-rose-500"
                  } rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:ring-4 focus:outline-none transition-all`}
                />
              </div>
              {errors.fullname && <p className="mt-1 text-xs text-rose-500 flex items-center"><AlertCircle className="w-3 h-3 mr-1 shrink-0" /> {errors.fullname}</p>}
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">{t("auth.emailLabel", "Email Address")}</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  placeholder="jane.doe@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 bg-slate-50 border ${
                    errors.email ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500" : "border-slate-200 focus:ring-rose-500/20 focus:border-rose-500"
                  } rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:ring-4 focus:outline-none transition-all`}
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-rose-500 flex items-center"><AlertCircle className="w-3 h-3 mr-1 shrink-0" /> {errors.email}</p>}
            </div>

            {/* Department Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">{t("student.subject", "Department")}</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Building2 className="w-4 h-4" />
                </div>
                <select
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 bg-slate-50 border ${
                    errors.department ? "border-rose-400 focus:ring-rose-200" : "border-slate-200 focus:ring-rose-500/20 focus:border-rose-500"
                  } rounded-2xl text-slate-900 text-sm font-medium focus:ring-4 focus:outline-none transition-all appearance-none`}
                >
                  <option value="" disabled>Select department</option>
                  {departments.map((dept, i) => (
                    <option key={i} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              {errors.department && <p className="mt-1 text-xs text-rose-500 flex items-center"><AlertCircle className="w-3 h-3 mr-1 shrink-0" /> {errors.department}</p>}
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">Phone Number (Optional)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="tel"
                  placeholder="+15551234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 bg-slate-50 border ${
                    errors.phone ? "border-rose-400 focus:ring-rose-200" : "border-slate-200 focus:ring-rose-500/20 focus:border-rose-500"
                  } rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:ring-4 focus:outline-none transition-all`}
                />
              </div>
              {errors.phone && <p className="mt-1 text-xs text-rose-500 flex items-center"><AlertCircle className="w-3 h-3 mr-1 shrink-0" /> {errors.phone}</p>}
            </div>

            {/* Employee ID (Only Faculty) */}
            {selectedRole === "Faculty" && (
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">Employee ID (Optional)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="EMP12345"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 focus:ring-rose-500/20 focus:border-rose-500 rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:ring-4 focus:outline-none transition-all"
                  />
                </div>
              </div>
            )}

            {/* Admin ID (Only Admin) */}
            {selectedRole === "Admin" && (
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">Admin ID (Optional)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="ADM9876"
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 focus:ring-rose-500/20 focus:border-rose-500 rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:ring-4 focus:outline-none transition-all"
                  />
                </div>
              </div>
            )}

            {/* Password Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">{t("auth.passwordLabel", "Password")}</label>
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
                      errors.password ? "border-rose-400 focus:ring-rose-200" : "border-slate-200 focus:ring-rose-500/20 focus:border-rose-500"
                    } rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:ring-4 focus:outline-none transition-all`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-[11px] text-rose-500">{errors.password}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1 tracking-wide">{t("auth.confirmPassword", "Confirm Password")}</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full pl-10 pr-4 py-3 bg-slate-50 border ${
                      errors.confirmPassword ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500" : "border-slate-200 focus:ring-rose-500/20 focus:border-rose-500"
                    } rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:ring-4 focus:outline-none transition-all`}
                  />
                </div>
                {errors.confirmPassword && <p className="mt-1 text-[11px] text-rose-500">{errors.confirmPassword}</p>}
              </div>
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
                  <span>{t("auth.registering", "Registering...")}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4.5 h-4.5" />
                  <span>{t("auth.registerButton", "Register")}</span>
                </>
              )}
            </button>

            {/* Secondary login prompt */}
            <p className="text-center text-xs sm:text-sm text-slate-500 font-medium">
              {t("auth.alreadyHaveAccount", "Already have an account?")}{" "}
              {selectedRole === "Student" && (
                <Link to="/student/login" className="text-rose-600 font-bold hover:underline">
                  {t("auth.loginHere", "Login here")}
                </Link>
              )}
              {selectedRole === "Faculty" && (
                <Link to="/faculty/login" className="text-rose-600 font-bold hover:underline">
                  {t("auth.loginHere", "Login here")}
                </Link>
              )}
              {selectedRole === "Admin" && (
                <Link to="/admin/login" className="text-rose-600 font-bold hover:underline">
                  {t("auth.loginHere", "Login here")}
                </Link>
              )}
            </p>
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
