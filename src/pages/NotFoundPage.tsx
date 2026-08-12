import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { GraduationCap, ArrowLeft, HelpCircle } from "lucide-react";
import Navbar from "../components/Navbar";

export default function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      <Navbar />

      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500 mx-auto animate-pulse">
            <HelpCircle className="w-8 h-8 text-blue-500" />
          </div>

          <div className="space-y-2">
            <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">404</h2>
            <h3 className="text-lg font-bold text-slate-800">{t("common.pageNotFound", "Page Not Found")}</h3>
            <p className="text-slate-500 text-sm">
              {t("common.pageNotFoundDesc", "The page you are looking for does not exist or has been moved.")}
            </p>
          </div>

          <div className="pt-4">
            <Link
              to="/"
              className="w-full inline-flex items-center justify-center px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-blue-100 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              <span>{t("common.backToDashboard", "Return to Main Dashboard")}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
