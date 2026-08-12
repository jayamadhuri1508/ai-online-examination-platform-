import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { getTranslatedQuestion, getTranslatedExamName, getTranslatedSubject } from "../../utils/i18nHelper";
import { 
  getAllResults, 
  getExams, 
  getQuestions, 
  getSessionAnswers,
  getStudentNotifications 
} from "../../firebase/firestore";
import { Result, Exam, Question, Answer, AppNotification } from "../../types";
import { useAuth } from "../../contexts/AuthContext";
import { 
  Award, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  X, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  Clock, 
  ShieldCheck,
  CheckCircle,
  HelpCircle,
  AlertCircle,
  RotateCcw,
  Ban,
  Bell
} from "lucide-react";

interface RichResult {
  resultId: string;
  sessionId: string;
  examId: string;
  examName: string;
  subject: string;
  score: number;
  totalMarks: number;
  percentage: number;
  grade: string;
  resultStatus: "Pass" | "Fail";
  status: string; // "Published" | "Pending Faculty Review" | "Re-Exam Required" | "Cancelled Due to Violations"
  date: string;
  submittedAt?: string;
  attemptNumber: number;
  totalAttempts: number;
  reExamReason?: string;
  cancellationReason?: string;
}

interface DetailedResultModalData {
  result: RichResult;
  exam?: Exam;
  questions: Question[];
  answers: Answer[];
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
}

export default function StudentResults() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const [resultsList, setResultsList] = useState<RichResult[]>([]);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [examsMap, setExamsMap] = useState<Map<string, Exam>>(new Map());
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Detailed Modal State
  const [selectedResultData, setSelectedResultData] = useState<DetailedResultModalData | null>(null);
  const [loadingModal, setLoadingModal] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    fetchStudentResults();
  }, [user]);

  // Check if navigate passed location state to auto open a specific session modal
  useEffect(() => {
    const navState = location.state as { selectedSessionId?: string } | null;
    if (navState?.selectedSessionId && resultsList.length > 0) {
      const match = resultsList.find(r => r.sessionId === navState.selectedSessionId);
      if (match && match.status === "Published") {
        handleViewDetailedResult(match);
      }
    }
  }, [location.state, resultsList]);

  const fetchStudentResults = async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const [allResults, allExams, studentNotifs] = await Promise.all([
        getAllResults(),
        getExams(),
        getStudentNotifications(user.uid)
      ]);

      setNotifications(studentNotifs);

      const mine = allResults.filter(r => r.student_id === user.uid);

      const map = new Map<string, Exam>();
      allExams.forEach(e => map.set(e.exam_id, e));
      setExamsMap(map);

      // Count attempts per exam for this student
      const attemptCountsByExam = new Map<string, number>();
      mine.forEach(r => {
        attemptCountsByExam.set(r.exam_id, (attemptCountsByExam.get(r.exam_id) || 0) + 1);
      });

      const mapped: RichResult[] = mine.map(r => {
        const exam = map.get(r.exam_id) || allExams.find(e => e.exam_id.toLowerCase() === r.exam_id.toLowerCase() || e.exam_name.toLowerCase() === r.exam_id.toLowerCase());
        const totalAtt = r.totalAttempts || attemptCountsByExam.get(r.exam_id) || 1;
        const attNum = r.attemptNumber || 1;

        const rawExamName = (r as any).exam_name || (r as any).examName || (r as any).title || exam?.exam_name || "Examination Assessment";
        const rawSubject = (r as any).subject || exam?.subject || "General";

        return {
          resultId: r.result_id,
          sessionId: r.session_id,
          examId: r.exam_id,
          examName: rawExamName,
          subject: rawSubject,
          score: r.score,
          totalMarks: exam ? exam.total_marks : 100,
          percentage: r.percentage,
          grade: r.grade,
          resultStatus: r.result_status || "Pass",
          status: r.status || "Pending Faculty Review",
          date: r.generated_at,
          submittedAt: r.submittedAt || r.generated_at,
          attemptNumber: attNum,
          totalAttempts: totalAtt,
          reExamReason: r.reExamReason,
          cancellationReason: r.cancellationReason
        };
      });

      mapped.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setResultsList(mapped);
    } catch (err) {
      console.error("Error loading student results:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetailedResult = async (res: RichResult) => {
    if (res.status !== "Published") {
      alert(t("results.pendingReviewMsg", "Your examination is currently under faculty review. The detailed result will be available after faculty approval."));
      return;
    }

    setLoadingModal(true);
    try {
      const exam = examsMap.get(res.examId);
      const [questions, answers] = await Promise.all([
        getQuestions(res.subject, res.examId),
        getSessionAnswers(res.sessionId)
      ]);

      let correctCount = 0;
      let wrongCount = 0;

      const answerMap = new Map<string, Answer>();
      answers.forEach(a => answerMap.set(a.question_id, a));

      questions.forEach(q => {
        const ans = answerMap.get(q.question_id);
        const selectedOptKey = (ans?.selected_option || "").toLowerCase().trim();
        const correctOptKey = (q.correct_answer || "").toLowerCase().trim();
        const isCorrect = (selectedOptKey === correctOptKey && selectedOptKey !== "") || (ans?.is_correct === true);

        if (isCorrect) {
          correctCount++;
        } else {
          wrongCount++;
        }
      });

      setSelectedResultData({
        result: res,
        exam,
        questions,
        answers,
        correctCount,
        wrongCount,
        totalQuestions: questions.length
      });
    } catch (err) {
      console.error("Error fetching detailed result answers:", err);
    } finally {
      setLoadingModal(false);
    }
  };

  const filteredResults = resultsList.filter(r => {
    const translatedTitle = getTranslatedExamName(r.examName, i18n.language);
    const translatedSub = getTranslatedSubject(r.subject, i18n.language);
    const search = searchTerm.toLowerCase();
    return r.examName.toLowerCase().includes(search) ||
      translatedTitle.toLowerCase().includes(search) ||
      r.subject.toLowerCase().includes(search) ||
      translatedSub.toLowerCase().includes(search);
  });

  const totalItems = filteredResults.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedResults = filteredResults.slice(startIndex, startIndex + itemsPerPage);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(i18n.language || "en-US", { 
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
              <span>{t("results.pageTitle", "Student Examination Results & Status")}</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              {t("results.pageSubtitle", "Track your exam review status, published transcripts, re-examination assignments, and official updates.")}
            </p>
          </div>
        </div>

        {/* Filter Section */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder={t("results.searchPlaceholder", "Search results by exam name or subject...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>
        </div>

        {/* Results Body */}
        {loading ? (
          <div className="py-24 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
            <p className="text-xs font-semibold text-slate-500">{t("results.retrievingRecords", "Retrieving examination records from Firestore...")}</p>
          </div>
        ) : paginatedResults.length === 0 ? (
          <div className="bg-white border border-slate-150 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-4 shadow-3xs">
            <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 border border-rose-100">
              <Award className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-lg font-bold text-slate-900">{t("results.noRecordsFound", "No examination records found")}</h3>
              <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                {t("results.noRecordsDesc", "There are currently no examination submissions or grade sheets recorded for your account.")}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6 w-16">{t("results.no", "No.")}</th>
                    <th className="py-4 px-6">{t("results.examTitle", "Examination Title")}</th>
                    <th className="py-4 px-6 text-center">{t("student.attempt", "Attempt")}</th>
                    <th className="py-4 px-6 text-center">{t("results.obtainedScore", "Obtained Score")}</th>
                    <th className="py-4 px-6 text-center">{t("results.percentage", "Percentage")}</th>
                    <th className="py-4 px-6 text-center">{t("results.grade", "Grade")}</th>
                    <th className="py-4 px-6 text-center">{t("results.reviewStatus", "Review & Result Status")}</th>
                    <th className="py-4 px-6 text-center">{t("results.submissionTime", "Submission Time")}</th>
                    <th className="py-4 px-6 text-right">{t("results.action", "Action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedResults.map((r, idx) => {
                    const isPublished = r.status === "Published";
                    const isReExam = r.status === "Re-Exam Required";
                    const isCancelled = r.status === "Cancelled Due to Violations";
                    const hasHigherAttempt = resultsList.some(other => other.examId === r.examId && (other.attemptNumber || 1) > (r.attemptNumber || 1));
                    const isReExamActive = isReExam && !hasHigherAttempt;

                    const translatedExamName = getTranslatedExamName(r.examName, i18n.language);
                    const translatedSubject = getTranslatedSubject(r.subject, i18n.language);

                    return (
                      <tr key={r.resultId} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                        <td className="py-4 px-6 font-mono text-slate-400 font-medium">
                          {startIndex + idx + 1}
                        </td>
                        <td className="py-4 px-6">
                          <div>
                            <p className="font-extrabold text-slate-800 leading-tight">{translatedExamName}</p>
                            <span className="inline-flex items-center px-1.5 py-0.2 bg-rose-50 text-rose-700 text-[9px] font-extrabold rounded border border-rose-100 mt-1 uppercase">
                              {translatedSubject}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-800 text-xs font-bold rounded border border-slate-200">
                            {t("student.attempt", "Attempt")} #{r.attemptNumber}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center font-extrabold text-slate-800">
                          {isPublished ? `${r.score} / ${r.totalMarks}` : "-"}
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className="font-extrabold text-slate-700">{isPublished ? `${r.percentage}%` : "-"}</span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          {isPublished ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-100 border border-slate-200 text-slate-800 text-xs font-black">
                              {r.grade}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-center max-w-xs">
                          {isPublished ? (
                            r.resultStatus === "Pass" ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full border border-emerald-100">
                                {t("student.pass", "PASS")}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded-full border border-rose-100">
                                {t("student.fail", "FAIL")}
                              </span>
                            )
                          ) : isReExam ? (
                            <div className="space-y-1">
                              <span className={`inline-flex items-center px-2.5 py-0.5 text-[10px] font-extrabold rounded-full border ${
                                isReExamActive 
                                  ? "bg-amber-50 text-amber-800 border-amber-200" 
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                              }`}>
                                {isReExamActive ? t("results.reExamRequired", "Re-Exam Required") : t("results.reExamCompleted", "Re-Exam Completed")}
                              </span>
                              <p className="text-[11px] font-semibold text-slate-600 leading-tight">
                                {isReExamActive 
                                  ? t("results.reExamActiveMsg", "Your examination requires re-evaluation. Please contact your faculty. A re-examination has been assigned.")
                                  : t("results.reExamCompletedMsg", "Re-examination has been completed. See latest attempt above.")}
                              </p>
                            </div>
                          ) : isCancelled ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center px-2.5 py-0.5 bg-rose-50 text-rose-800 text-[10px] font-extrabold rounded-full border border-rose-200">
                                {t("results.cancelledTitle", "Cancelled Due to Violations")}
                              </span>
                              <p className="text-[11px] font-semibold text-rose-900 leading-tight">
                                {t("results.cancelledMsg", "Your examination has been cancelled due to confirmed examination policy violations. Please contact your faculty.")}
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <span className="inline-flex items-center px-2.5 py-0.5 bg-amber-50 text-amber-800 text-[10px] font-extrabold rounded-full border border-amber-200">
                                {t("results.pendingReviewTitle", "Pending Faculty Review")}
                              </span>
                              <p className="text-[11px] font-semibold text-amber-900 leading-tight">
                                {t("results.pendingReviewMsg", "Your examination is currently under faculty review. The detailed result will be available after faculty approval.")}
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 text-center text-slate-500 font-medium">
                          {formatDate(r.date)}
                        </td>
                        <td className="py-4 px-6 text-right">
                          {isPublished ? (
                            <button
                              onClick={() => handleViewDetailedResult(r)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-black transition-all cursor-pointer shadow-xs"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{t("results.viewResult", "View Result")}</span>
                            </button>
                          ) : isReExamActive ? (
                            <button
                              onClick={() => navigate("/student/exams")}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-black transition-all cursor-pointer shadow-xs"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{t("results.takeReExam", "Take Re-Exam")}</span>
                            </button>
                          ) : isReExam ? (
                            <span className="text-xs text-slate-400 font-bold italic">{t("results.reExamTaken", "Re-Exam Taken")}</span>
                          ) : isCancelled ? (
                            <span className="text-xs text-rose-600 font-bold">{t("results.cancelled", "Cancelled")}</span>
                          ) : (
                            <span className="text-xs text-slate-400 italic">{t("results.underReview", "Under Review")}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-semibold">
                  {t("results.showingRecords", { start: startIndex + 1, end: Math.min(startIndex + itemsPerPage, totalItems), total: totalItems, defaultValue: `Showing ${startIndex + 1} to ${Math.min(startIndex + itemsPerPage, totalItems)} of ${totalItems} records` })}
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
                    {t("results.pageOf", { current: currentPage, total: totalPages, defaultValue: `Page ${currentPage} of ${totalPages}` })}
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
        )}
      </div>

      {/* DETAILED RESULT BREAKDOWN MODAL */}
      {selectedResultData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-150 max-w-3xl w-full shadow-2xl overflow-hidden my-8 space-y-0">
            {/* Modal Header */}
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-500 text-white text-[9px] font-extrabold uppercase rounded">
                    {t("results.modal.transcriptReport", "Official Transcript Report")}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 bg-slate-800 text-slate-200 text-[9px] font-black uppercase rounded border border-slate-700">
                    {t("student.attempt", "Attempt")} #{selectedResultData.result.attemptNumber}
                  </span>
                </div>
                <h2 className="text-lg font-black">{getTranslatedExamName(selectedResultData.result.examName, i18n.language)}</h2>
                <p className="text-xs text-slate-400 font-mono">
                  {t("student.subject", "SUBJECT")}: {getTranslatedSubject(selectedResultData.result.subject, i18n.language).toUpperCase()}
                </p>
              </div>
              <button
                onClick={() => setSelectedResultData(null)}
                className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              
              {/* Summary Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">{t("student.score", "Score")}</span>
                  <span className="text-lg font-black text-slate-900">{selectedResultData.result.score} / {selectedResultData.result.totalMarks}</span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">{t("results.percentage", "Percentage")}</span>
                  <span className="text-lg font-black text-slate-900">{selectedResultData.result.percentage}%</span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">{t("results.grade", "Grade")}</span>
                  <span className="text-lg font-black text-rose-600">{selectedResultData.result.grade}</span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">{t("results.resultStatus", "Result Status")}</span>
                  <span className={`inline-block mt-1 text-xs font-black px-2.5 py-0.5 rounded-full border ${
                    selectedResultData.result.resultStatus === "Pass"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}>
                    {selectedResultData.result.resultStatus === "Pass" ? t("student.pass", "PASS") : t("student.fail", "FAIL")}
                  </span>
                </div>
              </div>

              {/* Stats Breakdown Bar */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex flex-wrap justify-between items-center gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-400" />
                  <span className="font-bold text-slate-700">{t("results.modal.totalQuestions", "Total Questions")}: {selectedResultData.totalQuestions}</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-700 font-extrabold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t("exam.correct", "Correct")}: {selectedResultData.correctCount}</span>
                </div>
                <div className="flex items-center gap-2 text-rose-600 font-extrabold">
                  <XCircle className="w-4 h-4" />
                  <span>{t("results.modal.wrongUnanswered", "Wrong / Unanswered")}: {selectedResultData.wrongCount}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{t("results.modal.submitted", "Submitted")}: {formatDate(selectedResultData.result.date)}</span>
                </div>
              </div>

              {/* Detailed Questions & Submitted Answers */}
              <div className="space-y-6 pt-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">{t("exam.questionWiseReview", "Question-Wise Review Report")}</h3>
                  <span className="text-[10px] font-bold text-slate-400">{t("results.modal.dynamicAssessmentEngine", "Dynamic Assessment Engine")}</span>
                </div>
                
                {selectedResultData.questions.map((q, idx) => {
                  const translatedQ = getTranslatedQuestion(q, i18n.language);
                  const ans = selectedResultData.answers.find(a => a.question_id === q.question_id);
                  const selectedOptKey = (ans?.selected_option || "").toLowerCase().trim();
                  const correctOptKey = (q.correct_answer || "").toLowerCase().trim();

                  const getOptionFullText = (key: string) => {
                    const k = key.toLowerCase().trim();
                    if (k === "a") return `A. ${translatedQ.option_a}`;
                    if (k === "b") return `B. ${translatedQ.option_b}`;
                    if (k === "c") return `C. ${translatedQ.option_c}`;
                    if (k === "d") return `D. ${translatedQ.option_d}`;
                    return t("exam.notAnswered", "Not Answered");
                  };

                  const studentSelectedText = getOptionFullText(selectedOptKey);
                  const correctAnswerText = getOptionFullText(correctOptKey);

                  const isCorrect = (selectedOptKey === correctOptKey && selectedOptKey !== "") || (ans?.is_correct === true);
                  const marksObtained = isCorrect ? q.marks : 0;

                  return (
                    <div key={q.question_id} className="p-5 border border-slate-200 rounded-2xl bg-white space-y-4 shadow-3xs hover:border-slate-300 transition-all">
                      {/* Question Header & Result Badge */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">
                            {t("exam.question", "Question")} {idx + 1}
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black ${
                            isCorrect 
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200" 
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}>
                            {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <XCircle className="w-3.5 h-3.5 text-rose-600" />}
                            <span>{t("exam.result", "Result")}: {isCorrect ? t("exam.correct", "Correct") : t("exam.incorrect", "Incorrect")}</span>
                          </span>
                        </div>
                        <div className="text-xs font-black text-slate-700 bg-slate-100 px-3 py-1 rounded-xl border border-slate-200">
                          {t("exam.marks", "Marks")}: <span className={isCorrect ? "text-emerald-700 font-black" : "text-rose-600 font-black"}>{marksObtained} / {q.marks}</span>
                        </div>
                      </div>

                      {/* Question Statement */}
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                          {translatedQ.question}
                        </p>
                      </div>

                      {/* Options List A, B, C, D */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                        {[
                          { key: "a", label: t("results.modal.optionA", "Option A"), text: translatedQ.option_a },
                          { key: "b", label: t("results.modal.optionB", "Option B"), text: translatedQ.option_b },
                          { key: "c", label: t("results.modal.optionC", "Option C"), text: translatedQ.option_c },
                          { key: "d", label: t("results.modal.optionD", "Option D"), text: translatedQ.option_d }
                        ].map(opt => {
                          const isUserChoice = selectedOptKey === opt.key;
                          const isCorrectAns = correctOptKey === opt.key;

                          return (
                            <div 
                              key={opt.key}
                              className={`p-3 rounded-xl border text-xs flex flex-col gap-1 transition-all ${
                                isCorrectAns 
                                  ? "bg-emerald-50/90 border-emerald-300 text-emerald-950 font-bold" 
                                  : isUserChoice 
                                    ? "bg-rose-50/90 border-rose-300 text-rose-950 font-bold" 
                                    : "bg-slate-50/60 border-slate-200 text-slate-700"
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] uppercase font-black tracking-wider text-slate-400">
                                <span>{opt.label}</span>
                                {isCorrectAns && <span className="text-[9px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-black uppercase">{t("exam.correctAnswer", "Correct Answer")}</span>}
                                {isUserChoice && !isCorrectAns && <span className="text-[9px] bg-rose-600 text-white px-1.5 py-0.2 rounded font-black uppercase">{t("exam.studentSelectedAnswer", "Your Pick")}</span>}
                              </div>
                              <span className="text-xs font-medium text-slate-900">{opt.key.toUpperCase()}. {opt.text}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Student Selected vs Correct Answer Summary */}
                      <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="space-y-0.5">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                            {t("exam.studentSelectedAnswer", "Student Selected Answer")}:
                          </span>
                          <p className={`font-black text-xs sm:text-sm ${isCorrect ? "text-emerald-700" : "text-rose-700"}`}>
                            {studentSelectedText}
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                            {t("exam.correctAnswer", "Correct Answer")}:
                          </span>
                          <p className="font-black text-xs sm:text-sm text-emerald-700">
                            {correctAnswerText}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}

              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-150 flex justify-end">
              <button
                onClick={() => setSelectedResultData(null)}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition-all cursor-pointer"
              >
                {t("results.modal.closeReport", "Close Report")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Loading Overlay */}
      {loadingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white p-6 rounded-2xl shadow-2xl flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-rose-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs font-extrabold text-slate-800">{t("results.modal.retrievingAnswerKey", "Retrieving answer key data...")}</span>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

