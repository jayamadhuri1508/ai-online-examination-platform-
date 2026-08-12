import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getTranslatedExamName, getTranslatedSubject } from "../../utils/i18nHelper";
import { getAllResults, getExams, getAllUsers, getProctorLogs } from "../../firebase/firestore";
import { Result, Exam, UserProfile, ProctorLog, ViolationSummary } from "../../types";
import { 
  Award, 
  Search, 
  TrendingUp, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  BarChart, 
  Percent, 
  CheckCircle, 
  AlertCircle,
  ShieldAlert,
  RotateCcw,
  Ban,
  Check,
  ClipboardList
} from "lucide-react";

interface ExtendedReportItem {
  resultId: string;
  studentName: string;
  studentEmail: string;
  studentDept: string;
  examName: string;
  subject: string;
  score: number;
  percentage: number;
  grade: string;
  resultStatus: "Pass" | "Fail";
  status: string; // "Published" | "Pending Faculty Review" | "Re-Exam Required" | "Cancelled Due to Violations"
  decision?: string;
  approvedBy?: string;
  approvedAt?: string;
  cancelledBy?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  reExamReason?: string;
  date: string;
  violationSummary?: ViolationSummary;
}

export default function AdminReports() {
  const { i18n } = useTranslation();
  const [reports, setReports] = useState<ExtendedReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"transcripts" | "decisions" | "proctoring">("decisions");

  // Stats aggregate
  const [totalSubmissions, setTotalSubmissions] = useState(0);
  const [approvedCount, setApprovedCount] = useState(0);
  const [reExamCount, setReExamCount] = useState(0);
  const [cancelledCount, setCancelledCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    fetchReports();
  }, []);

  const calculateViolationSummary = (logs: ProctorLog[]): ViolationSummary => {
    let fullscreenExit = 0;
    let tabSwitching = 0;
    let cameraDisabled = 0;
    let multipleFace = 0;
    let copyPaste = 0;

    logs.forEach(l => {
      const vType = (l.violationType || l.eventType || "").toLowerCase();
      if (vType.includes("fullscreen") || vType.includes("fullscreen_exit")) {
        fullscreenExit++;
      } else if (vType.includes("tab") || vType.includes("window") || vType.includes("blur")) {
        tabSwitching++;
      } else if (vType.includes("camera") || vType.includes("disabled")) {
        cameraDisabled++;
      } else if (vType.includes("multiple") || vType.includes("face")) {
        multipleFace++;
      } else if (vType.includes("copy") || vType.includes("paste")) {
        copyPaste++;
      } else {
        tabSwitching++;
      }
    });

    const totalViolations = fullscreenExit + tabSwitching + cameraDisabled + multipleFace + copyPaste;
    let riskLevel: "Low" | "Medium" | "High" = "Low";
    if (totalViolations >= 3 || cameraDisabled > 0 || multipleFace > 0) {
      riskLevel = "High";
    } else if (totalViolations >= 1) {
      riskLevel = "Medium";
    }

    return {
      fullscreenExit,
      tabSwitching,
      cameraDisabled,
      multipleFace,
      copyPaste,
      totalViolations,
      riskLevel
    };
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const [results, exams, users, logs] = await Promise.all([
        getAllResults(),
        getExams(),
        getAllUsers(),
        getProctorLogs()
      ]);

      const examMap = new Map<string, Exam>();
      exams.forEach(e => examMap.set(e.exam_id, e));

      const userMap = new Map<string, UserProfile>();
      users.forEach(u => userMap.set(u.uid, u));

      const logsMap = new Map<string, ProctorLog[]>();
      logs.forEach(l => {
        if (!l.sessionId) return;
        const list = logsMap.get(l.sessionId) || [];
        list.push(l);
        logsMap.set(l.sessionId, list);
      });

      const mapped: ExtendedReportItem[] = results.map(r => {
        const student = userMap.get(r.student_id);
        const exam = examMap.get(r.exam_id);
        const sessLogs = logsMap.get(r.session_id) || [];
        const summary = r.violationSummary || calculateViolationSummary(sessLogs);

        return {
          resultId: r.result_id,
          studentName: student ? student.fullname : "Unknown Student",
          studentEmail: student ? student.email : "N/A",
          studentDept: student ? student.department || "General" : "General",
          examName: exam ? exam.exam_name : "Deleted Examination",
          subject: exam ? exam.subject : "N/A",
          score: r.score,
          percentage: r.percentage,
          grade: r.grade,
          resultStatus: r.result_status || "Pass",
          status: r.status || "Pending Faculty Review",
          decision: r.decision,
          approvedBy: r.approvedBy,
          approvedAt: r.approvedAt,
          cancelledBy: r.cancelledBy,
          cancelledAt: r.cancelledAt,
          cancellationReason: r.cancellationReason,
          reExamReason: r.reExamReason,
          date: r.generated_at,
          violationSummary: summary
        };
      });

      mapped.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setReports(mapped);

      // Aggregates
      setTotalSubmissions(mapped.length);
      setApprovedCount(mapped.filter(r => r.status === "Published").length);
      setReExamCount(mapped.filter(r => r.status === "Re-Exam Required").length);
      setCancelledCount(mapped.filter(r => r.status === "Cancelled Due to Violations").length);
      setPendingCount(mapped.filter(r => r.status === "Pending Faculty Review" || !r.status).length);

    } catch (err) {
      console.error("Error loading admin reports:", err);
    } finally {
      setLoading(false);
    }
  };

  // Filter & Search logic
  const filteredReports = reports.filter(r => {
    const matchesSearch = r.studentName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          r.examName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          r.studentDept.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          r.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus ? r.status === selectedStatus : true;
    return matchesSearch && matchesStatus;
  });

  // Pagination logic
  const totalItems = filteredReports.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedReports = filteredReports.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedStatus, activeTab]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", { 
        month: "short", 
        day: "numeric", 
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return "-";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <BarChart className="w-7 h-7 text-rose-600" />
              <span>Admin Faculty Decisions & Violation Audit</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium font-sans">Monitor faculty review decisions, approved published scores, re-exam assignments, and cancelled exams.</p>
          </div>
        </div>

        {/* Executive Decision Overview KPI Cards */}
        {!loading && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">Approved Results</span>
                <span className="text-2xl font-black text-emerald-700">{approvedCount}</span>
              </div>
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 border border-emerald-100">
                <Check className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">Re-Exam Requests</span>
                <span className="text-2xl font-black text-amber-700">{reExamCount}</span>
              </div>
              <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600 border border-amber-100">
                <RotateCcw className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">Cancelled Exams</span>
                <span className="text-2xl font-black text-rose-700">{cancelledCount}</span>
              </div>
              <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600 border border-rose-100">
                <Ban className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-3xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">Pending Reviews</span>
                <span className="text-2xl font-black text-slate-700">{pendingCount}</span>
              </div>
              <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600 border border-slate-200">
                <ClipboardList className="w-5 h-5" />
              </div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="border-b border-slate-200 flex items-center gap-6 text-xs sm:text-sm font-bold">
          <button
            onClick={() => { setActiveTab("decisions"); setSelectedStatus(""); }}
            className={`pb-3 border-b-2 transition-all cursor-pointer ${
              activeTab === "decisions" 
                ? "border-rose-600 text-rose-600 font-extrabold" 
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Faculty Decisions Audit
          </button>
          <button
            onClick={() => { setActiveTab("proctoring"); setSelectedStatus(""); }}
            className={`pb-3 border-b-2 transition-all cursor-pointer ${
              activeTab === "proctoring" 
                ? "border-rose-600 text-rose-600 font-extrabold" 
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Violation Risk Audit
          </button>
          <button
            onClick={() => { setActiveTab("transcripts"); setSelectedStatus("Published"); }}
            className={`pb-3 border-b-2 transition-all cursor-pointer ${
              activeTab === "transcripts" 
                ? "border-rose-600 text-rose-600 font-extrabold" 
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Published Transcripts
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search student, exam, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:inline">Decision Filter:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
            >
              <option value="">All Decisions</option>
              <option value="Published">Approved (Published)</option>
              <option value="Re-Exam Required">Re-Exam Required</option>
              <option value="Cancelled Due to Violations">Cancelled Due to Violations</option>
              <option value="Pending Faculty Review">Pending Faculty Review</option>
            </select>
          </div>
        </div>

        {/* Main Data Table */}
        <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
          {loading ? (
            <div className="py-24 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
              <p className="text-xs font-semibold text-slate-500">Retrieving evaluation records from Firestore...</p>
            </div>
          ) : paginatedReports.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 mx-auto mb-3">
                <BarChart className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No records found</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                No evaluation records match your current filter parameters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6 w-12">No.</th>
                    <th className="py-4 px-6">Candidate Details</th>
                    <th className="py-4 px-6">Exam Paper</th>
                    <th className="py-4 px-6 text-center">Decision Status</th>
                    <th className="py-4 px-6 text-center">Proctor Risk</th>
                    <th className="py-4 px-6">Faculty Reviewer & Remarks</th>
                    <th className="py-4 px-6 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedReports.map((r, idx) => {
                    const isPublished = r.status === "Published";
                    const isReExam = r.status === "Re-Exam Required";
                    const isCancelled = r.status === "Cancelled Due to Violations";

                    return (
                      <tr key={r.resultId} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                        <td className="py-4 px-6 font-mono text-slate-400 font-medium">
                          {startIndex + idx + 1}
                        </td>
                        <td className="py-4 px-6">
                          <div>
                            <p className="font-extrabold text-slate-800">{r.studentName}</p>
                            <p className="text-[10px] font-bold text-slate-400 font-mono mt-0.5">{r.studentEmail}</p>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div>
                            <p className="font-bold text-slate-700 leading-tight">{getTranslatedExamName(r.examName, i18n.language)}</p>
                            <span className="inline-flex items-center px-1.5 py-0.2 bg-rose-50 text-rose-700 text-[9px] font-extrabold rounded border border-rose-100 mt-1 uppercase">
                              {getTranslatedSubject(r.subject, i18n.language)}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-center">
                          {isPublished ? (
                            <span className="inline-flex items-center px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full border border-emerald-200">
                              Approved ({r.score}/{r.percentage}%)
                            </span>
                          ) : isReExam ? (
                            <span className="inline-flex items-center px-2.5 py-1 bg-amber-50 text-amber-800 text-[10px] font-extrabold rounded-full border border-amber-200">
                              Re-Exam Required
                            </span>
                          ) : isCancelled ? (
                            <span className="inline-flex items-center px-2.5 py-1 bg-rose-50 text-rose-800 text-[10px] font-extrabold rounded-full border border-rose-200">
                              Cancelled
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-extrabold rounded-full border border-slate-200">
                              Pending Review
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-center">
                          {r.violationSummary ? (
                            <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-extrabold rounded-full border ${
                              r.violationSummary.riskLevel === "High"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : r.violationSummary.riskLevel === "Medium"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}>
                              {r.violationSummary.riskLevel} Risk ({r.violationSummary.totalViolations} v)
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <div className="space-y-0.5">
                            <p className="text-xs font-bold text-slate-800">
                              {r.approvedBy || r.cancelledBy || "Faculty Reviewer"}
                            </p>
                            <p className="text-[11px] text-slate-500 italic max-w-xs truncate">
                              {r.cancellationReason || r.reExamReason || "Standard evaluation."}
                            </p>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right text-slate-500 font-medium">
                          {formatDate(r.approvedAt || r.cancelledAt || r.date)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {!loading && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-semibold">
                Showing <span className="font-extrabold text-slate-800">{startIndex + 1}</span> to <span className="font-extrabold text-slate-800">{Math.min(startIndex + itemsPerPage, totalItems)}</span> of <span className="font-extrabold text-slate-800">{totalItems}</span> records
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-3 text-xs font-extrabold text-slate-700">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
