import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Award, ClipboardList, ArrowRight, ShieldCheck } from "lucide-react";

export default function StudentExamConfirmation() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <DashboardLayout hideSidebar={true}>
      <div className="max-w-2xl mx-auto my-12 space-y-6 w-full">
        {/* Main Status Card */}
        <div className="bg-white border border-slate-200 rounded-[32px] p-8 sm:p-12 shadow-xs text-center space-y-6 w-full">
          <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 mx-auto relative">
            <CheckCircle2 className="w-10 h-10" />
            <span className="absolute -bottom-1 -right-1 p-1 bg-slate-900 border border-white text-white rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="space-y-4 max-w-md mx-auto">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
              {t("exam.submittedSuccessfully", "Your examination has been submitted successfully.")}
            </h1>
            <p className="text-sm sm:text-base font-bold text-amber-700 bg-amber-50 border border-amber-200/80 px-4 py-3 rounded-2xl">
              {t("student.facultyReviewPending", "Your paper is currently under faculty review.")}
            </p>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              {t("student.resultsPublishedNotice", "Results will be published after verification.")}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center items-center">
            <button
              onClick={() => navigate("/student/results")}
              className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 transition-all cursor-pointer inline-flex items-center gap-2 justify-center"
            >
              <ClipboardList className="w-4 h-4" />
              <span>{t("nav.results", "View Results Status")}</span>
            </button>
            <button
              onClick={() => navigate("/student/home")}
              className="w-full sm:w-auto px-7 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition-all shadow-md shadow-rose-100 cursor-pointer inline-flex items-center gap-2 justify-center"
            >
              <span>{t("common.backToDashboard", "Return to Dashboard")}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
