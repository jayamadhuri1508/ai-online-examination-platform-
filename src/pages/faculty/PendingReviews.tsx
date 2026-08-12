import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getTranslatedExamName, getTranslatedSubject } from "../../utils/i18nHelper";
import { useAuth } from "../../contexts/AuthContext";
import { 
  getAllResults, 
  getExams, 
  getAllUsers, 
  getSessionAnswers, 
  getQuestions, 
  getProctorLogs, 
  approveResult, 
  requestReExamResult,
  cancelExamResult,
  getAssignedSubjects,
  getAllExamSessions
} from "../../firebase/firestore";
import { Result, Exam, UserProfile, Question, Answer, ProctorLog, ViolationSummary } from "../../types";
import { 
  ClipboardCheck, 
  Search, 
  FileText, 
  ShieldAlert, 
  X, 
  Check, 
  Filter,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Ban,
  ShieldCheck,
  AlertCircle
} from "lucide-react";

interface PendingReviewItem {
  resultId: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  examId: string;
  examName: string;
  subject: string;
  duration: number;
  totalQuestions: number;
  submissionTime: string;
  violationCount: number;
  status: string;
  rawResult: Result;
  violationSummary: ViolationSummary;
  totalMarks: number;
}

interface ModalAnswersData {
  questions: Question[];
  answersMap: Map<string, Answer>;
  studentName: string;
  examName: string;
}

interface ModalProctorReportData {
  logs: ProctorLog[];
  studentName: string;
  examName: string;
  violationSummary: ViolationSummary;
  item: PendingReviewItem;
}

export default function PendingReviews() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const [items, setItems] = useState<PendingReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [facultySubjects, setFacultySubjects] = useState<string[]>([]);

  // Modals state
  const [answersModalData, setAnswersModalData] = useState<ModalAnswersData | null>(null);
  const [proctorReportData, setProctorReportData] = useState<ModalProctorReportData | null>(null);
  const [reExamPromptItem, setReExamPromptItem] = useState<PendingReviewItem | null>(null);
  const [reExamReasonInput, setReExamReasonInput] = useState("");
  const [cancelPromptItem, setCancelPromptItem] = useState<PendingReviewItem | null>(null);
  const [cancelReasonInput, setCancelReasonInput] = useState("");

  const [actionSuccessMsg, setActionSuccessMsg] = useState("");

  useEffect(() => {
    fetchData();
  }, [user]);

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
      } else if (vType.includes("camera") || vType.includes("disabled") || vType.includes("disconnected")) {
        cameraDisabled++;
      } else if (vType.includes("multiple") || vType.includes("face") || vType.includes("person")) {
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

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Get Faculty assigned subjects
      const assigned = await getAssignedSubjects(user.uid);
      setFacultySubjects(assigned);

      // 2. Fetch all required collections
      const [allResults, allExams, allUsers, allLogs] = await Promise.all([
        getAllResults(),
        getExams(),
        getAllUsers(),
        getProctorLogs()
      ]);

      const examMap = new Map<string, Exam>();
      allExams.forEach(e => examMap.set(e.exam_id, e));

      const userMap = new Map<string, UserProfile>();
      allUsers.forEach(u => userMap.set(u.uid, u));

      // Group logs by sessionId
      const logsMap = new Map<string, ProctorLog[]>();
      allLogs.forEach(log => {
        if (!log.sessionId) return;
        const existing = logsMap.get(log.sessionId) || [];
        existing.push(log);
        logsMap.set(log.sessionId, existing);
      });

      // Filter Pending Results
      const pending: PendingReviewItem[] = [];

      for (const res of allResults) {
        // Only items that are pending faculty review (exclude published, cancelled, or re-exam requested/granted)
        const currentStatus = res.status || "Pending Faculty Review";
        if (currentStatus !== "Pending Faculty Review" && currentStatus !== "submitted" && currentStatus !== "Submitted") continue;

        const exam = examMap.get(res.exam_id);
        const student = userMap.get(res.student_id);

        const examSubject = exam ? exam.subject : "N/A";

        // Subject restriction check for faculty
        if (assigned.length > 0) {
          const isAssigned = assigned.some(
            subj => subj.trim().toLowerCase() === examSubject.trim().toLowerCase()
          );
          if (!isAssigned) continue;
        }

        const sessionLogs = logsMap.get(res.session_id) || [];
        const summary = calculateViolationSummary(sessionLogs);
        const questionsList = exam ? await getQuestions(examSubject, exam.exam_id) : [];

        pending.push({
          resultId: res.result_id,
          sessionId: res.session_id,
          studentId: res.student_id,
          studentName: student ? student.fullname : "Unknown Student",
          studentEmail: student ? student.email : res.student_id.substring(0, 8),
          examId: res.exam_id,
          examName: exam ? exam.exam_name : "Examination Assessment",
          subject: examSubject,
          duration: exam ? exam.duration : 60,
          totalQuestions: questionsList.length || 10,
          submissionTime: res.generated_at,
          violationCount: summary.totalViolations,
          status: res.status || "Pending Faculty Review",
          rawResult: res,
          violationSummary: summary,
          totalMarks: exam ? (exam.total_marks || 100) : 100
        });
      }

      // Sort newest submission first
      pending.sort((a, b) => new Date(b.submissionTime).getTime() - new Date(a.submissionTime).getTime());
      setItems(pending);
    } catch (err) {
      console.error("Error fetching pending reviews:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewAnswers = async (item: PendingReviewItem) => {
    try {
      const [questions, answers] = await Promise.all([
        getQuestions(item.subject, item.examId),
        getSessionAnswers(item.sessionId)
      ]);

      const answersMap = new Map<string, Answer>();
      answers.forEach(a => answersMap.set(a.question_id, a));

      setAnswersModalData({
        questions,
        answersMap,
        studentName: item.studentName,
        examName: item.examName
      });
    } catch (err) {
      console.error("Error fetching student answers:", err);
    }
  };

  const handleViewProctoringReport = async (item: PendingReviewItem) => {
    try {
      const logs = await getProctorLogs(item.sessionId);
      setProctorReportData({
        logs,
        studentName: item.studentName,
        examName: item.examName,
        violationSummary: item.violationSummary,
        item
      });
    } catch (err) {
      console.error("Error fetching proctor logs:", err);
    }
  };

  // Option 1: Approve Result
  const handleApproveResult = async (item: PendingReviewItem) => {
    try {
      await approveResult(item.resultId, user?.fullname || "Faculty Reviewer", item.violationSummary);
      setActionSuccessMsg(`Result for ${item.studentName} has been approved and published successfully!`);
      if (proctorReportData) setProctorReportData(null);
      setTimeout(() => setActionSuccessMsg(""), 4000);
      fetchData();
    } catch (err) {
      console.error("Error approving result:", err);
    }
  };

  // Option 2: Request Re-Examination
  const handleRequestReExamSubmit = async () => {
    if (!reExamPromptItem) return;
    try {
      await requestReExamResult(
        reExamPromptItem.resultId, 
        user?.fullname || "Faculty Reviewer", 
        reExamReasonInput || "Suspicious proctoring record requiring re-evaluation.",
        reExamPromptItem.violationSummary
      );
      setActionSuccessMsg(`Re-examination request initiated for ${reExamPromptItem.studentName}. Student notified.`);
      setReExamPromptItem(null);
      setReExamReasonInput("");
      if (proctorReportData) setProctorReportData(null);
      setTimeout(() => setActionSuccessMsg(""), 4000);
      fetchData();
    } catch (err) {
      console.error("Error requesting re-exam:", err);
    }
  };

  // Option 3: Cancel Examination
  const handleCancelExamSubmit = async () => {
    if (!cancelPromptItem) return;
    try {
      await cancelExamResult(
        cancelPromptItem.resultId,
        user?.fullname || "Faculty Reviewer",
        cancelReasonInput || "Confirmed severe examination policy violations.",
        cancelPromptItem.violationSummary
      );
      setActionSuccessMsg(`Examination for ${cancelPromptItem.studentName} has been cancelled.`);
      setCancelPromptItem(null);
      setCancelReasonInput("");
      if (proctorReportData) setProctorReportData(null);
      setTimeout(() => setActionSuccessMsg(""), 4000);
      fetchData();
    } catch (err) {
      console.error("Error cancelling exam:", err);
    }
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = item.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.examName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.studentEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.studentId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = subjectFilter ? item.subject.toLowerCase() === subjectFilter.toLowerCase() : true;
    return matchesSearch && matchesSubject;
  });

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      return new Date(dateStr).toLocaleString("en-US", {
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
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <ClipboardCheck className="w-7 h-7 text-rose-600" />
              <span>Faculty Violation Review & Decision System</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Review examination papers for your assigned subjects, audit AI proctoring reports, and issue final academic decisions.
            </p>
          </div>
        </div>

        {/* Success Alert */}
        {actionSuccessMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-5 py-4 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-3 shadow-2xs animate-in fade-in slide-in-from-top-2">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by student name, ID, or exam..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 transition-all"
            >
              <option value="">All Assigned Subjects</option>
              {Array.from(new Set(items.map(i => i.subject))).map(subj => (
                <option key={subj} value={subj}>{subj}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Reviews Table */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-3xs">
          {loading ? (
            <div className="py-24 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
              <p className="text-xs font-semibold text-slate-500">Retrieving pending examination submissions...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <ClipboardCheck className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No Pending Reviews Found</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                {items.length === 0 
                  ? "All student examination papers have been reviewed and decided upon."
                  : "No submissions match your active filter criteria."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6">Student Info</th>
                    <th className="py-4 px-6">Exam Name</th>
                    <th className="py-4 px-6">Subject</th>
                    <th className="py-4 px-6 text-center">Score & Result</th>
                    <th className="py-4 px-6 text-center">Submission Time</th>
                    <th className="py-4 px-6 text-center">Duration</th>
                    <th className="py-4 px-6 text-center">Violation Count</th>
                    <th className="py-4 px-6 text-center">Proctoring Status</th>
                    <th className="py-4 px-6 text-center">Decision Panel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => {
                    const isHighRisk = item.violationSummary.riskLevel === "High";
                    const isMedRisk = item.violationSummary.riskLevel === "Medium";

                    return (
                      <tr key={item.resultId} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                        <td className="py-4 px-6">
                          <div className="font-extrabold text-slate-900">{item.studentName}</div>
                          <div className="text-[11px] font-mono font-medium text-slate-400">ID: {item.studentId.substring(0, 10)}</div>
                        </td>
                        <td className="py-4 px-6 font-bold text-slate-800">
                          {getTranslatedExamName(item.examName, i18n.language)}
                        </td>
                        <td className="py-4 px-6">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200">
                            {getTranslatedSubject(item.subject, i18n.language)}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <div className="font-extrabold text-slate-900 text-xs sm:text-sm">
                            {item.rawResult.score} / {item.totalMarks}
                          </div>
                          <div className="flex items-center justify-center gap-1.5 mt-0.5">
                            <span className="font-extrabold text-[11px] text-slate-600">{item.rawResult.percentage}%</span>
                            {item.rawResult.result_status === "Pass" ? (
                              <span className="px-1.5 py-0.2 bg-emerald-50 text-emerald-700 text-[9px] font-black rounded border border-emerald-200 uppercase">PASS</span>
                            ) : (
                              <span className="px-1.5 py-0.2 bg-rose-50 text-rose-700 text-[9px] font-black rounded border border-rose-200 uppercase">FAIL</span>
                            )}
                            <span className="px-1.5 py-0.2 bg-slate-100 text-slate-700 text-[9px] font-black rounded border border-slate-200">
                              Att #{item.rawResult.attemptNumber || 1}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-center text-xs font-semibold text-slate-600">
                          {formatDate(item.submissionTime)}
                        </td>
                        <td className="py-4 px-6 text-center font-mono text-xs text-slate-600">
                          {item.duration} mins
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black border ${
                            isHighRisk
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : isMedRisk
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}>
                            {item.violationCount} Violations
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <button
                            onClick={() => handleViewProctoringReport(item)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-extrabold rounded-xl border transition-all cursor-pointer ${
                              isHighRisk
                                ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                                : isMedRisk
                                ? "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200"
                                : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>View Proctoring Report ({item.violationSummary.riskLevel} Risk)</span>
                          </button>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleApproveResult(item)}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1"
                              title="Approve Result"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              onClick={() => {
                                setReExamPromptItem(item);
                                setReExamReasonInput("");
                              }}
                              className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1"
                              title="Request Re-Examination"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Re-Exam</span>
                            </button>
                            <button
                              onClick={() => {
                                setCancelPromptItem(item);
                                setCancelReasonInput("");
                              }}
                              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1"
                              title="Cancel Examination"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Cancel</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* View Proctoring Report Modal */}
        {proctorReportData && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
              <div className="p-6 border-b border-slate-150 flex items-center justify-between bg-slate-50">
                <div>
                  <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-rose-600" />
                    <span>Proctoring Security Report</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">Candidate: <span className="font-bold text-slate-800">{proctorReportData.studentName}</span> | Exam: <span className="font-bold text-slate-800">{proctorReportData.examName}</span></p>
                </div>
                <button
                  onClick={() => setProctorReportData(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/50 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {/* Calculated Result & Score Summary */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Calculated Score</span>
                    <span className="text-base font-black text-slate-900">{proctorReportData.item.rawResult.score} / {proctorReportData.item.totalMarks}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Percentage</span>
                    <span className="text-base font-black text-slate-900">{proctorReportData.item.rawResult.percentage}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Attempt</span>
                    <span className="text-base font-black text-slate-900">Attempt #{proctorReportData.item.rawResult.attemptNumber || 1}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Calculated Outcome</span>
                    <span className={`inline-block mt-0.5 px-2.5 py-0.5 rounded text-xs font-black uppercase ${
                      proctorReportData.item.rawResult.result_status === "Pass"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}>
                      {proctorReportData.item.rawResult.result_status}
                    </span>
                  </div>
                </div>

                {/* Overall Risk Level Banner */}
                <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                  proctorReportData.violationSummary.riskLevel === "High"
                    ? "bg-rose-50 border-rose-200 text-rose-900"
                    : proctorReportData.violationSummary.riskLevel === "Medium"
                    ? "bg-amber-50 border-amber-200 text-amber-900"
                    : "bg-emerald-50 border-emerald-200 text-emerald-900"
                }`}>
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-6 h-6 shrink-0" />
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider">Overall Risk Level</h4>
                      <p className="text-lg font-black">{proctorReportData.violationSummary.riskLevel} Risk Assessment</p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-white/80 border">
                    Total Violations: {proctorReportData.violationSummary.totalViolations}
                  </span>
                </div>

                {/* Violation Breakdown Grid */}
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Itemized Violation Breakdown</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                      <span className="font-bold text-slate-700">Fullscreen Exit</span>
                      <span className="font-black text-slate-900 px-2 py-0.5 bg-white border rounded">{proctorReportData.violationSummary.fullscreenExit}</span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                      <span className="font-bold text-slate-700">Tab Switching</span>
                      <span className="font-black text-slate-900 px-2 py-0.5 bg-white border rounded">{proctorReportData.violationSummary.tabSwitching}</span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                      <span className="font-bold text-slate-700">Camera Disabled</span>
                      <span className="font-black text-slate-900 px-2 py-0.5 bg-white border rounded">{proctorReportData.violationSummary.cameraDisabled}</span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                      <span className="font-bold text-slate-700">Multiple Face Detection</span>
                      <span className="font-black text-slate-900 px-2 py-0.5 bg-white border rounded">{proctorReportData.violationSummary.multipleFace}</span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center sm:col-span-2">
                      <span className="font-bold text-slate-700">Copy/Paste Shortcut</span>
                      <span className="font-black text-slate-900 px-2 py-0.5 bg-white border rounded">{proctorReportData.violationSummary.copyPaste}</span>
                    </div>
                  </div>
                </div>

                {/* Event Logs Timeline */}
                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Recorded Log Timeline</h4>
                  {proctorReportData.logs.length === 0 ? (
                    <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-2xl text-slate-400 text-xs font-semibold">
                      No proctoring violation logs recorded during this session. Clean assessment record.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {proctorReportData.logs.map((log, idx) => (
                        <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-3 text-xs">
                          <div className="space-y-1">
                            <span className="font-black text-rose-700 block">
                              {log.violationType || log.eventType || "Security Violation"}
                            </span>
                            <p className="text-slate-600 font-medium">
                              {log.details || log.remarks || "Automated violation trigger recorded."}
                            </p>
                          </div>
                          <span className="text-[10px] font-mono font-bold text-slate-400 shrink-0">
                            {formatDate(log.timestamp)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Decision Panel inside modal */}
                <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">Faculty Decision Panel</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      onClick={() => handleApproveResult(proctorReportData.item)}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve Result</span>
                    </button>

                    <button
                      onClick={() => {
                        setReExamPromptItem(proctorReportData.item);
                        setReExamReasonInput("");
                      }}
                      className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Request Re-Exam</span>
                    </button>

                    <button
                      onClick={() => {
                        setCancelPromptItem(proctorReportData.item);
                        setCancelReasonInput("");
                      }}
                      className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Ban className="w-4 h-4" />
                      <span>Cancel Examination</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-slate-150 bg-slate-50 text-right">
                <button
                  onClick={() => setProctorReportData(null)}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Close Report
                </button>
              </div>
            </div>
          </div>
        )}

        {/* View Answers Modal */}
        {answersModalData && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
              <div className="p-6 border-b border-slate-150 flex items-center justify-between bg-slate-50">
                <div>
                  <h3 className="text-lg font-black text-slate-900">{answersModalData.examName}</h3>
                  <p className="text-xs text-slate-500 font-medium">Submitted Answers for: <span className="font-bold text-slate-800">{answersModalData.studentName}</span></p>
                </div>
                <button
                  onClick={() => setAnswersModalData(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/50 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {answersModalData.questions.map((q, idx) => {
                  const ans = answersModalData.answersMap.get(q.question_id);
                  const selectedOpt = ans ? ans.selected_option : "";
                  const isCorrect = ans ? ans.is_correct : false;

                  return (
                    <div key={q.question_id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-bold text-xs text-slate-900">
                          Q{idx + 1}. {q.question}
                        </span>
                        <span className={`shrink-0 px-2.5 py-0.5 text-[10px] font-black rounded-md border uppercase ${
                          isCorrect 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}>
                          {isCorrect ? `Correct (+${q.marks})` : `Incorrect (0/${q.marks})`}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {(["a", "b", "c", "d"] as const).map(optKey => {
                          const optText = q[`option_${optKey}` as keyof Question];
                          const isSelected = selectedOpt.toLowerCase() === optKey;
                          const isRightAnswer = q.correct_answer.toLowerCase() === optKey;

                          let badgeClass = "bg-white border-slate-200 text-slate-700";
                          if (isRightAnswer) {
                            badgeClass = "bg-emerald-50 border-emerald-300 text-emerald-800 font-bold";
                          } else if (isSelected && !isRightAnswer) {
                            badgeClass = "bg-rose-50 border-rose-300 text-rose-800 font-bold";
                          }

                          return (
                            <div key={optKey} className={`p-2.5 rounded-xl border flex items-center gap-2 ${badgeClass}`}>
                              <span className="uppercase font-black text-[10px] shrink-0 w-5 h-5 rounded bg-slate-100 flex items-center justify-center">
                                {optKey}
                              </span>
                              <span className="flex-1">{optText}</span>
                              {isSelected && <span className="text-[10px] text-slate-500 font-bold">(Student Answer)</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 border-t border-slate-150 bg-slate-50 text-right">
                <button
                  onClick={() => setAnswersModalData(null)}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Close Review
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Request Re-Exam Modal */}
        {reExamPromptItem && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
              <div className="flex items-center gap-3 text-amber-600">
                <RotateCcw className="w-6 h-6 shrink-0" />
                <h3 className="text-lg font-black text-slate-900">Request Re-Examination</h3>
              </div>

              <p className="text-xs text-slate-600 font-medium">
                Initiate a re-examination requirement for <span className="font-bold text-slate-900">{reExamPromptItem.studentName}</span>.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Remarks / Reason for Student:</label>
                <textarea
                  value={reExamReasonInput}
                  onChange={(e) => setReExamReasonInput(e.target.value)}
                  placeholder="e.g. Minor proctoring anomalies observed. Re-evaluation required."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:border-amber-500 min-h-[90px]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setReExamPromptItem(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRequestReExamSubmit}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
                >
                  Confirm Re-Exam
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cancel Examination Modal */}
        {cancelPromptItem && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
              <div className="flex items-center gap-3 text-rose-600">
                <Ban className="w-6 h-6 shrink-0" />
                <h3 className="text-lg font-black text-slate-900">Cancel Examination</h3>
              </div>

              <p className="text-xs font-bold text-slate-800 bg-rose-50 border border-rose-200 p-3 rounded-xl">
                Are you sure you want to cancel this examination for {cancelPromptItem.studentName}?
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Cancellation Policy Reason:</label>
                <textarea
                  value={cancelReasonInput}
                  onChange={(e) => setCancelReasonInput(e.target.value)}
                  placeholder="e.g. Confirmed repeated tab switching and camera disconnection violations."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:border-rose-500 min-h-[90px]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setCancelPromptItem(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200 transition-all cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  onClick={handleCancelExamSubmit}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
                >
                  Confirm Cancellation
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
