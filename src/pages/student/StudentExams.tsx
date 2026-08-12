import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { 
  getExams, 
  createExamSession, 
  getStudentExamSessions,
  getAllResults
} from "../../firebase/firestore";
import { Exam, ExamSession, Result } from "../../types";
import { useAuth } from "../../contexts/AuthContext";
import { useTranslation } from "react-i18next";
import { 
  BookOpen, 
  Calendar, 
  Clock, 
  Search, 
  CheckCircle2, 
  Award, 
  Timer,
  Eye,
  CheckCircle,
  XCircle,
  FileCheck
} from "lucide-react";

interface CompletedExamItem {
  session: ExamSession;
  exam: Exam;
  result?: Result;
}

export default function StudentExams() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [activeTab, setActiveTab] = useState<"active" | "completed">("active");
  const [exams, setExams] = useState<Exam[]>([]);
  const [sessions, setSessions] = useState<ExamSession[]>([]);
  const [completedExamsList, setCompletedExamsList] = useState<CompletedExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [startingExamId, setStartingExamId] = useState<string | null>(null);

  useEffect(() => {
    fetchExamsAndSessions();
  }, [user]);

  const fetchExamsAndSessions = async () => {
    setLoading(true);
    try {
      const [allExams, allResults] = await Promise.all([
        getExams(),
        getAllResults()
      ]);

      let studentSessions: ExamSession[] = [];
      if (user) {
        studentSessions = await getStudentExamSessions(user.uid);
        setSessions(studentSessions);
      }

      const examMap = new Map<string, Exam>();
      allExams.forEach(e => examMap.set(e.exam_id, e));

      const resultMap = new Map<string, Result>();
      allResults.filter(r => r.student_id === user?.uid).forEach(r => resultMap.set(r.session_id, r));

      const now = new Date();

      // Filter active exams (Exclude draft exams!)
      const active = allExams.filter(e => {
        const isStatusActive = e.status?.toLowerCase() === "active";
        if (!isStatusActive) return false;

        const start = new Date(e.start_time);
        const end = new Date(e.end_time);
        return now >= start && now <= end;
      });
      setExams(active);

      // Build completed exams list
      const completedSessions = studentSessions.filter(s => 
        s.submit_time || 
        s.status === "Completed" || 
        s.status === "submitted" || 
        s.status === "Pending Faculty Review" || 
        s.status === "Published" || 
        s.status === "Cancelled Due to Violations" || 
        s.status === "Re-Exam Required" || 
        s.status === "abandoned"
      );

      const completedItems: CompletedExamItem[] = completedSessions.map(s => {
        const exam = examMap.get(s.exam_id) || {
          exam_id: s.exam_id,
          exam_name: "Examination",
          subject: "General",
          duration: 30,
          total_marks: 100,
          passing_marks: 50,
          start_time: s.start_time,
          end_time: s.submit_time || s.start_time,
          status: "completed",
          created_by: "system"
        };

        const result = resultMap.get(s.session_id);
        return {
          session: s,
          exam,
          result
        };
      });

      completedItems.sort((a, b) => new Date(b.session.submit_time || b.session.start_time).getTime() - new Date(a.session.submit_time || a.session.start_time).getTime());
      setCompletedExamsList(completedItems);

    } catch (err) {
      console.error("Error loading student exams:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartExam = async (exam: Exam) => {
    if (!user) {
      alert("You must be authenticated to start an exam.");
      return;
    }

    if (user.role !== "Student") {
      alert("Access Restricted: Only student accounts are permitted to take exams.");
      return;
    }

    setStartingExamId(exam.exam_id);
    try {
      if (exam.status?.toLowerCase() !== "active") {
        alert("This exam is no longer active.");
        return;
      }

      const now = new Date();
      const start = new Date(exam.start_time);
      const end = new Date(exam.end_time);
      if (now < start || now > end) {
        alert("The examination window has closed or is not open yet.");
        return;
      }

      const examSessions = sessions.filter(s => s.exam_id === exam.exam_id);
      
      // Rule: Check for an unsubmitted active session (Started but not submitted)
      const unsubmittedSession = examSessions.find(s => 
        (s.status === "Active" || s.status === "started") && !s.submit_time
      );

      if (unsubmittedSession) {
        navigate(`/student/exam/${unsubmittedSession.session_id}`);
        return;
      }

      // Rule: If exam was submitted / pending / completed / cancelled, never allow resume unless re-exam requested
      const submittedSession = examSessions.find(s => 
        s.submit_time || 
        s.status === "Completed" || 
        s.status === "submitted" || 
        s.status === "Pending Faculty Review" || 
        s.status === "Published" || 
        s.status === "Cancelled Due to Violations"
      );

      const reExamSession = [...examSessions]
        .filter(s => s.status === "Re-Exam Required")
        .sort((a, b) => (b.attemptNumber || 1) - (a.attemptNumber || 1))[0];
      const maxAttemptNum = examSessions.length > 0 ? Math.max(...examSessions.map(s => s.attemptNumber || 1)) : 0;
      const hasReExam = !!reExamSession && (reExamSession.attemptNumber || 1) === maxAttemptNum;

      if (submittedSession && !hasReExam) {
        alert("You have already submitted this examination. Re-opening a submitted exam is not permitted.");
        return;
      }

      // Create a new attempt
      const nextAttemptNum = examSessions.length + 1;
      const sessionData: Omit<ExamSession, "session_id"> = {
        exam_id: exam.exam_id,
        student_id: user.uid,
        start_time: now.toISOString(),
        status: "Active",
        attemptNumber: nextAttemptNum
      };

      const newSession = await createExamSession(sessionData);
      navigate(`/student/exam/${newSession.session_id}`);
    } catch (err: any) {
      console.error("Error launching exam session:", err);
      alert(err.message || "Failed to start examination. Please try again.");
    } finally {
      setStartingExamId(null);
    }
  };

  const filteredActiveExams = exams.filter(e => 
    e.exam_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCompletedExams = completedExamsList.filter(item =>
    item.exam.exam_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.exam.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <BookOpen className="w-7 h-7 text-rose-600" />
              <span>{t("student.myExamsTitle", "Student Examinations")}</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">Access active assessments or view transcript details for previously completed examinations.</p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex bg-slate-150 p-1 rounded-xl w-fit">
            <button
              onClick={() => setActiveTab("active")}
              className={`px-4 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${
                activeTab === "active" 
                  ? "bg-white text-slate-900 shadow-sm" 
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t("student.activeExams", "Active Exams")} ({filteredActiveExams.length})
            </button>
            <button
              onClick={() => setActiveTab("completed")}
              className={`px-4 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${
                activeTab === "completed" 
                  ? "bg-white text-slate-900 shadow-sm" 
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t("student.completedExams", "Completed Exams")} ({completedExamsList.length})
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder={t("common.searchExamsPlaceholder", "Search by exam title or subject...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>
        </div>

        {/* ACTIVE EXAMS TAB */}
        {activeTab === "active" && (
          <>
            {loading ? (
              <div className="py-24 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
                <p className="text-xs font-semibold text-slate-500">{t("common.loading", "Checking active assessments...")}</p>
              </div>
            ) : filteredActiveExams.length === 0 ? (
              <div className="bg-white border border-slate-150 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-4 shadow-3xs">
                <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 border border-rose-100">
                  <BookOpen className="w-8 h-8" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h3 className="text-lg font-bold text-slate-900">{t("student.noActiveExams", "No active assessments")}</h3>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                    There are currently no active examinations for your department within this time window.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredActiveExams.map((e) => {
                  const examSessions = sessions.filter(s => s.exam_id === e.exam_id);

                  // Map session IDs to Results
                  const sessionResultMap = new Map<string, Result | undefined>();
                  examSessions.forEach(s => {
                    const item = completedExamsList.find(c => c.session.session_id === s.session_id);
                    sessionResultMap.set(s.session_id, item?.result);
                  });

                  const getEffectiveStatus = (s: ExamSession) => {
                    const res = sessionResultMap.get(s.session_id);
                    return res?.status || s.status || "";
                  };

                  const sortedSessions = [...examSessions].sort((a, b) => (b.attemptNumber || 1) - (a.attemptNumber || 1));

                  // 1. Approved / Published attempt
                  const approvedSession = sortedSessions.find(s => getEffectiveStatus(s) === "Published");

                  // 2. Pending Review attempt
                  const pendingSession = sortedSessions.find(s => {
                    const st = getEffectiveStatus(s);
                    return (s.submit_time || ["Completed", "submitted", "Pending Faculty Review"].includes(st)) &&
                           !["Published", "Re-Exam Required", "Re-Exam Granted", "Cancelled Due to Violations"].includes(st);
                  });

                  // 3. Re-Exam Granted / Available
                  const latestSession = sortedSessions[0];
                  const isLatestReExam = latestSession && ["Re-Exam Required", "Re-Exam Granted"].includes(getEffectiveStatus(latestSession));

                  // 4. Cancelled session
                  const cancelledSession = sortedSessions.find(s => getEffectiveStatus(s) === "Cancelled Due to Violations");

                  // 5. Unsubmitted active session
                  const unsubmittedSession = examSessions.find(s => (s.status === "Active" || s.status === "started") && !s.submit_time);

                  // State computation
                  let currentAttemptNum = 1;
                  let badgeText = "ACTIVE & OPEN";
                  let badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-100 animate-pulse";
                  let isActionDisabled = false;

                  if (approvedSession) {
                    currentAttemptNum = approvedSession.attemptNumber || 1;
                    badgeText = "APPROVED & PUBLISHED";
                    badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-200";
                    isActionDisabled = true;
                  } else if (pendingSession) {
                    currentAttemptNum = pendingSession.attemptNumber || 1;
                    badgeText = "PENDING REVIEW";
                    badgeStyle = "bg-amber-50 text-amber-800 border-amber-200";
                    isActionDisabled = true;
                  } else if (isLatestReExam && !unsubmittedSession) {
                    currentAttemptNum = (latestSession.attemptNumber || 1) + 1;
                    badgeText = "RE-EXAM GRANTED";
                    badgeStyle = "bg-amber-50 text-amber-800 border-amber-200 animate-pulse";
                    isActionDisabled = false;
                  } else if (cancelledSession) {
                    currentAttemptNum = cancelledSession.attemptNumber || 1;
                    badgeText = "CANCELLED";
                    badgeStyle = "bg-rose-50 text-rose-800 border-rose-200";
                    isActionDisabled = true;
                  } else if (unsubmittedSession) {
                    currentAttemptNum = unsubmittedSession.attemptNumber || 1;
                    badgeText = "IN PROGRESS";
                    badgeStyle = "bg-amber-50 text-amber-800 border-amber-200";
                    isActionDisabled = false;
                  } else {
                    currentAttemptNum = examSessions.length > 0 ? examSessions.length + 1 : 1;
                    badgeText = "ACTIVE & OPEN";
                    badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-100 animate-pulse";
                    isActionDisabled = false;
                  }

                  const isPending = startingExamId === e.exam_id;
                  const approvedResult = approvedSession ? sessionResultMap.get(approvedSession.session_id) : undefined;

                  return (
                    <div key={e.exam_id} className="bg-white border border-slate-150 rounded-2xl p-6 shadow-3xs flex flex-col justify-between gap-4 hover:border-rose-300 transition-all">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded border border-rose-100 uppercase">
                            {e.subject}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {examSessions.length > 0 && (
                              <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-extrabold rounded border border-slate-200">
                                {t("student.attempt", "Attempt")} #{currentAttemptNum}
                              </span>
                            )}
                            <span className={`inline-flex items-center px-2.5 py-0.5 text-[10px] font-extrabold rounded-full border ${badgeStyle}`}>
                              {badgeText}
                            </span>
                          </div>
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">{e.exam_name}</h3>
                      </div>

                      <div className="py-3 border-t border-b border-slate-100 grid grid-cols-3 gap-2 text-center">
                        <div>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">{t("student.duration", "Duration")}</span>
                          <span className="text-xs sm:text-sm font-extrabold text-slate-700 flex items-center justify-center gap-1">
                            <Timer className="w-3.5 h-3.5 text-slate-400" />
                            <span>{e.duration} {t("student.mins", "mins")}</span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">{t("student.passingMarks", "Passing Marks")}</span>
                          <span className="text-xs sm:text-sm font-extrabold text-rose-600 flex items-center justify-center gap-1">
                            <Award className="w-3.5 h-3.5 text-rose-500" />
                            <span>{e.passing_marks} / {e.total_marks}</span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">{t("student.totalMarks", "Total Marks")}</span>
                          <span className="text-xs sm:text-sm font-extrabold text-slate-700">{e.total_marks} {t("student.marks", "marks")}</span>
                        </div>
                      </div>

                      <div className="space-y-1 text-[11px] text-slate-500 font-medium font-sans">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>Starts: {new Date(e.start_time).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>Ends: {new Date(e.end_time).toLocaleString()}</span>
                        </div>
                      </div>

                      {isActionDisabled ? (
                        <div className="space-y-2">
                          <button
                            disabled
                            className="w-full py-2.5 bg-slate-100 text-slate-500 border border-slate-200 rounded-xl text-xs font-bold transition-all cursor-not-allowed uppercase tracking-wider flex items-center justify-center gap-1.5"
                          >
                            {approvedSession ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                <span>Published & Approved (Attempt #{currentAttemptNum})</span>
                              </>
                            ) : pendingSession ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-amber-500" />
                                <span>Submitted (Attempt #{currentAttemptNum})</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4 text-rose-500" />
                                <span>Exam Cancelled (Attempt #{currentAttemptNum})</span>
                              </>
                            )}
                          </button>
                          <p className="text-[10px] text-center text-slate-400 font-medium">
                            {approvedSession
                              ? `Score: ${approvedResult ? `${approvedResult.score} / ${e.total_marks} (${approvedResult.result_status})` : "Published"}`
                              : pendingSession
                              ? `Attempt #${currentAttemptNum} submitted. Pending faculty review.`
                              : "Examination terminated due to security violations."}
                          </p>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleStartExam(e)}
                          disabled={isPending}
                          className={`w-full py-2.5 rounded-xl text-xs font-extrabold transition-all shadow-md cursor-pointer uppercase tracking-wider text-center ${
                            isLatestReExam
                              ? "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-100"
                              : "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-100 hover:shadow-lg"
                          }`}
                        >
                          {isPending 
                            ? t("common.loading", "Initialising...") 
                            : unsubmittedSession 
                              ? `${t("student.resumeExam", "Resume Examination")} (${t("student.attempt", "Attempt")} #${unsubmittedSession.attemptNumber || 1})` 
                              : isLatestReExam
                              ? `Take Re-Exam (${t("student.attempt", "Attempt")} #${currentAttemptNum})`
                              : `${t("student.startExam", "Start Examination")} (${t("student.attempt", "Attempt")} #${currentAttemptNum})`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* COMPLETED EXAMS TAB */}
        {activeTab === "completed" && (
          <>
            {loading ? (
              <div className="py-24 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
                <p className="text-xs font-semibold text-slate-500">{t("common.loading", "Loading completed sessions...")}</p>
              </div>
            ) : filteredCompletedExams.length === 0 ? (
              <div className="bg-white border border-slate-150 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-4 shadow-3xs">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200">
                  <FileCheck className="w-8 h-8" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h3 className="text-lg font-bold text-slate-900">{t("student.noCompletedExams", "No completed exams found")}</h3>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                    You have not completed any online examinations yet.
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                        <th className="py-4 px-6">{t("student.subject", "Exam Name")}</th>
                        <th className="py-4 px-6">{t("student.subject", "Subject")}</th>
                        <th className="py-4 px-6 text-center">{t("student.attempt", "Attempt")}</th>
                        <th className="py-4 px-6 text-center">{t("student.duration", "Duration")}</th>
                        <th className="py-4 px-6 text-center">{t("student.status", "Faculty Review Status")}</th>
                        <th className="py-4 px-6 text-center">{t("student.score", "Score")}</th>
                        <th className="py-4 px-6 text-center">{t("student.result", "Result")}</th>
                        <th className="py-4 px-6 text-right">{t("student.action", "Action")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCompletedExams.map(({ session, exam, result }) => {
                        const score = result ? `${result.score} / ${exam.total_marks}` : t("student.underReview", "Under Review");
                        const isPass = result?.result_status === "Pass";
                        const statusText = result?.status || session.status || t("student.underReview", "Pending Faculty Review");

                        return (
                          <tr key={session.session_id} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                            <td className="py-4 px-6 font-extrabold text-slate-800">
                              {exam.exam_name}
                            </td>
                            <td className="py-4 px-6">
                              <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded border border-rose-100 uppercase">
                                {exam.subject}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-center">
                              <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-800 text-xs font-bold rounded border border-slate-200">
                                {t("student.attempt", "Attempt")} #{session.attemptNumber || result?.attemptNumber || 1}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-center font-medium text-slate-600">
                              {exam.duration} {t("student.mins", "mins")}
                            </td>
                            <td className="py-4 px-6 text-center">
                              <span className={`inline-flex items-center px-2.5 py-0.5 text-[10px] font-extrabold rounded-full border ${
                                statusText === "Published" 
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : statusText === "Re-Exam Required"
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : statusText === "Cancelled Due to Violations"
                                  ? "bg-rose-50 text-rose-800 border-rose-200"
                                  : "bg-amber-50 text-amber-800 border-amber-200"
                              }`}>
                                {statusText}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-center font-black text-slate-800">
                              {score}
                            </td>
                            <td className="py-4 px-6 text-center">
                              {result ? (
                                isPass ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full border border-emerald-200">
                                    <CheckCircle className="w-3 h-3 text-emerald-600" />
                                    {t("student.pass", "PASS")}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded-full border border-rose-200">
                                    <XCircle className="w-3 h-3 text-rose-600" />
                                    {t("student.fail", "FAIL")}
                                  </span>
                                )
                              ) : (
                                <span className="text-slate-400 font-medium italic">{t("student.underReview", "Under Review")}</span>
                              )}
                            </td>
                            <td className="py-4 px-6 text-right">
                              <button
                                onClick={() => navigate("/student/results", { state: { selectedSessionId: session.session_id } })}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold border border-slate-200 transition-all cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-rose-600" />
                                <span>{t("student.viewDetails", "View Result")}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
