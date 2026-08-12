import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useAuth } from "../../contexts/AuthContext";
import { getTranslatedExamName, getTranslatedSubject } from "../../utils/i18nHelper";
import { getAllResults, getExams, getAllUsers, requestReExamResult } from "../../firebase/firestore";
import { Result, Exam, UserProfile } from "../../types";
import { Award, Search, TrendingUp, Filter, ChevronLeft, ChevronRight, BookOpen, RefreshCw } from "lucide-react";

interface GradedResult {
  resultId: string;
  studentId: string;
  examId: string;
  attemptNumber: number;
  rawStatus: string;
  studentName: string;
  studentEmail: string;
  studentDept: string;
  examName: string;
  subject: string;
  score: number;
  percentage: number;
  grade: string;
  status: "Pass" | "Fail";
  date: string;
}

export default function FacultyResults() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const [gradedResults, setGradedResults] = useState<GradedResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [reExamLoading, setReExamLoading] = useState<string | null>(null);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<"Pass" | "Fail" | "">("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    fetchResultsData();
  }, []);

  const handleGrantReExam = async (resultId: string) => {
    if (!window.confirm("Are you sure you want to grant a Re-Exam for this student?")) return;
    setReExamLoading(resultId);
    try {
      await requestReExamResult(resultId, user?.full_name || "Faculty", "Faculty granted re-examination for failed result");
      await fetchResultsData();
    } catch (err) {
      console.error("Error granting re-exam:", err);
    } finally {
      setReExamLoading(null);
    }
  };

  const fetchResultsData = async () => {
    setLoading(true);
    try {
      const [results, exams, users] = await Promise.all([
        getAllResults(),
        getExams(),
        getAllUsers()
      ]);

      // Create lookup maps
      const examMap = new Map<string, Exam>();
      exams.forEach(e => examMap.set(e.exam_id, e));

      const userMap = new Map<string, UserProfile>();
      users.forEach(u => userMap.set(u.uid, u));

      // Map raw results to rich GradedResult list
      const combined: GradedResult[] = results.map(r => {
        const student = userMap.get(r.student_id);
        const exam = examMap.get(r.exam_id);

        return {
          resultId: r.result_id,
          studentId: r.student_id,
          examId: r.exam_id,
          attemptNumber: r.attemptNumber || 1,
          rawStatus: r.status || "Published",
          studentName: student ? student.fullname : "Unknown Student",
          studentEmail: student ? student.email : "N/A",
          studentDept: student ? student.department || "General" : "General",
          examName: exam ? exam.exam_name : "Deleted Examination",
          subject: exam ? exam.subject : "N/A",
          score: r.score,
          percentage: r.percentage,
          grade: r.grade,
          status: r.result_status,
          date: r.generated_at
        };
      });

      // Sort newest results first
      combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setGradedResults(combined);
    } catch (err) {
      console.error("Error fetching results data:", err);
    } finally {
      setLoading(false);
    }
  };

  // Filter & Search logic
  const filteredResults = gradedResults.filter(r => {
    const matchesSearch = r.studentName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          r.examName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          r.studentDept.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          r.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus ? r.status === selectedStatus : true;
    return matchesSearch && matchesStatus;
  });

  // Pagination logic
  const totalItems = filteredResults.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedResults = filteredResults.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedStatus]);

  const formatDate = (dateStr: string) => {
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
              <Award className="w-7 h-7 text-rose-600" />
              <span>Student Grading Books</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">Verify final submission marks, audit grades, and monitor student academic performance reports.</p>
          </div>
        </div>

        {/* Filters Panel */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by student, exam name, or dept..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:inline">Outcome:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as "Pass" | "Fail" | "")}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
            >
              <option value="">All Outcomes</option>
              <option value="Pass">Pass</option>
              <option value="Fail">Fail</option>
            </select>
          </div>
        </div>

        {/* Records Table */}
        <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
          {loading ? (
            <div className="py-24 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
              <p className="text-xs font-semibold text-slate-500">Retrieving evaluation records from Firestore...</p>
            </div>
          ) : paginatedResults.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 mx-auto mb-3">
                <Award className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No grading books found</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                {searchTerm || selectedStatus 
                  ? "No grading records match your current filter preferences."
                  : "No students have completed exam submissions yet."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6 w-16">No.</th>
                    <th className="py-4 px-6">Student details</th>
                    <th className="py-4 px-6">Examination name</th>
                    <th className="py-4 px-6 text-center">Obtained score</th>
                    <th className="py-4 px-6 text-center">Percentage</th>
                    <th className="py-4 px-6 text-center">Grade</th>
                    <th className="py-4 px-6 text-center">Outcome</th>
                    <th className="py-4 px-6 text-right">Submission time</th>
                    <th className="py-4 px-6 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedResults.map((r, idx) => (
                    <tr key={r.resultId} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                      <td className="py-4 px-6 font-mono text-slate-400 font-medium">
                        {startIndex + idx + 1}
                      </td>
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-extrabold text-slate-800">{r.studentName}</p>
                          <p className="text-[10px] font-semibold text-slate-400">{r.studentEmail}</p>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-700">{getTranslatedExamName(r.examName, i18n.language)}</p>
                          <span className="inline-flex items-center px-1.5 py-0.2 bg-rose-50 text-rose-700 text-[9px] font-extrabold rounded border border-rose-100">
                            {getTranslatedSubject(r.subject, i18n.language)}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-center font-extrabold text-slate-800">
                        {r.score} marks
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="font-extrabold text-slate-700">{r.percentage}%</span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-100 border border-slate-200 text-slate-800 text-xs font-black">
                          {r.grade}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        {r.status === "Pass" ? (
                          <span className="inline-flex items-center px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full border border-emerald-100">
                            PASS
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded-full border border-rose-100">
                            FAIL
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right text-slate-500 font-medium text-xs">
                        {formatDate(r.date)}
                      </td>
                      <td className="py-4 px-6 text-center">
                        {(() => {
                          const hasLaterAttempt = gradedResults.some(
                            other => other.studentId === r.studentId && other.examId === r.examId && (other.attemptNumber || 1) > (r.attemptNumber || 1)
                          );
                          const isReExamGranted = r.rawStatus === "Re-Exam Required" || r.rawStatus === "Re-Exam Granted";

                          if (r.status === "Fail" && !hasLaterAttempt && !isReExamGranted) {
                            return (
                              <button
                                onClick={() => handleGrantReExam(r.resultId)}
                                disabled={reExamLoading === r.resultId}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold rounded-lg transition-all shadow-3xs cursor-pointer"
                              >
                                <RefreshCw className={`w-3 h-3 ${reExamLoading === r.resultId ? "animate-spin" : ""}`} />
                                Grant Re-Exam
                              </button>
                            );
                          }
                          if (isReExamGranted && !hasLaterAttempt) {
                            return (
                              <span className="inline-flex items-center px-2 py-0.5 bg-amber-50 text-amber-800 text-[10px] font-extrabold rounded border border-amber-200">
                                Re-Exam Granted
                              </span>
                            );
                          }
                          return <span className="text-[11px] font-medium text-slate-400">—</span>;
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {!loading && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-semibold">
                Showing <span className="font-extrabold text-slate-800">{startIndex + 1}</span> to <span className="font-extrabold text-slate-800">{Math.min(startIndex + itemsPerPage, totalItems)}</span> of <span className="font-extrabold text-slate-800">{totalItems}</span> results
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
