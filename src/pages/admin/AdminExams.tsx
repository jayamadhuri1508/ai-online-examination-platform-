import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "../../layouts/DashboardLayout";
import { getTranslatedExamName, getTranslatedSubject } from "../../utils/i18nHelper";
import { getExams, getAllExamSessions, getAllResults, getAllUsers, updateExamStatus, deleteExam } from "../../firebase/firestore";
import { deleteDoc, doc } from "firebase/firestore";
import { db as realDb, isSimulated } from "../../firebase/firebaseConfig";
import { mockStore } from "../../firebase/mockStore";
import { Exam, ExamSession, Result, UserProfile } from "../../types";
import { 
  BookOpen, 
  Search, 
  Calendar, 
  Clock, 
  Trash2, 
  X, 
  AlertCircle, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  Award, 
  User, 
  Building, 
  ShieldCheck,
  CheckCircle
} from "lucide-react";

export interface ExamAuditRecord {
  id: string;
  exam_id: string;
  session_id?: string;
  result_id?: string;
  exam_name: string;
  subject: string;
  student_name: string;
  student_id?: string;
  department: string;
  submission_time: string;
  duration: number;
  total_marks: number;
  score: number | null;
  percentage: number | null;
  grade: string | null;
  result_status: string | null;
  status: "Draft" | "Active" | "Completed";
  isSubmissionRecord: boolean;
}

export default function AdminExams() {
  const { i18n } = useTranslation();
  const [auditRecords, setAuditRecords] = useState<ExamAuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");

  // Actions confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchAuditData();

    // Auto-poll every 3 seconds so completed student exams update immediately
    const interval = setInterval(() => {
      fetchAuditData(true);
    }, 3000);

    const handleFocus = () => {
      fetchAuditData(true);
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const fetchAuditData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [exams, sessions, results, users] = await Promise.all([
        getExams(),
        getAllExamSessions(),
        getAllResults(),
        getAllUsers()
      ]);

      const userMap = new Map<string, UserProfile>();
      users.forEach(u => userMap.set(u.uid, u));

      const examMap = new Map<string, Exam>();
      exams.forEach(e => examMap.set(e.exam_id, e));

      const resultBySession = new Map<string, Result>();
      results.forEach(r => {
        if (r.session_id) resultBySession.set(r.session_id, r);
      });

      const records: ExamAuditRecord[] = [];
      const processedSessionIds = new Set<string>();
      const processedStudentExamKeys = new Set<string>();

      // 1. Process Exam Sessions (Completed, Active)
      sessions.forEach((sess) => {
        processedSessionIds.add(sess.session_id);
        processedStudentExamKeys.add(`${sess.student_id}_${sess.exam_id}`);

        const exam = examMap.get(sess.exam_id);
        const user = userMap.get(sess.student_id);
        const res = resultBySession.get(sess.session_id) || results.find(r => r.student_id === sess.student_id && r.exam_id === sess.exam_id);

        const sessStatus = String(sess.status || "").toLowerCase();
        const isCompleted = sessStatus === "completed" || sessStatus === "submitted" || !!res;

        const recordStatus: ExamAuditRecord["status"] = isCompleted
          ? "Completed"
          : "Active";

        const studentName = user?.fullname || (user?.email ? user.email.split("@")[0] : `Student (${sess.student_id.substring(0, 6)})`);
        const department = user?.department || exam?.subject || "General";
        const submissionTime = sess.submit_time || res?.generated_at || sess.start_time || new Date().toISOString();

        records.push({
          id: `sess_${sess.session_id}`,
          exam_id: sess.exam_id,
          session_id: sess.session_id,
          result_id: res?.result_id,
          exam_name: exam?.exam_name || "Examination Paper",
          subject: exam?.subject || "General",
          student_name: studentName,
          student_id: sess.student_id,
          department: department,
          submission_time: submissionTime,
          duration: exam?.duration || 30,
          total_marks: exam?.total_marks || 50,
          score: res ? res.score : null,
          percentage: res ? res.percentage : null,
          grade: res ? res.grade : null,
          result_status: res ? res.result_status : (isCompleted ? "Completed" : "In Progress"),
          status: recordStatus,
          isSubmissionRecord: true
        });
      });

      // 2. Process Results that didn't match a session
      results.forEach((res) => {
        if (res.session_id && processedSessionIds.has(res.session_id)) return;
        if (processedStudentExamKeys.has(`${res.student_id}_${res.exam_id}`)) return;

        const exam = examMap.get(res.exam_id);
        const user = userMap.get(res.student_id);

        const studentName = user?.fullname || (user?.email ? user.email.split("@")[0] : `Student (${res.student_id.substring(0, 6)})`);
        const department = user?.department || exam?.subject || "General";

        records.push({
          id: `res_${res.result_id || Math.random()}`,
          exam_id: res.exam_id,
          session_id: res.session_id,
          result_id: res.result_id,
          exam_name: exam?.exam_name || "Examination Paper",
          subject: exam?.subject || "General",
          student_name: studentName,
          student_id: res.student_id,
          department: department,
          submission_time: res.generated_at || new Date().toISOString(),
          duration: exam?.duration || 30,
          total_marks: exam?.total_marks || 50,
          score: res.score,
          percentage: res.percentage,
          grade: res.grade,
          result_status: res.result_status,
          status: "Completed",
          isSubmissionRecord: true
        });
      });

      // 3. Process Master Exams
      exams.forEach((exam) => {
        const statusRaw = (exam.status || "active").toLowerCase();
        let masterStatus: ExamAuditRecord["status"] = "Active";

        if (statusRaw === "draft") masterStatus = "Draft";
        else if (statusRaw === "completed") masterStatus = "Completed";
        else masterStatus = "Active";

        records.push({
          id: `exam_${exam.exam_id}`,
          exam_id: exam.exam_id,
          exam_name: exam.exam_name,
          subject: exam.subject,
          student_name: "All Students",
          department: exam.subject,
          submission_time: exam.start_time,
          duration: exam.duration,
          total_marks: exam.total_marks,
          score: null,
          percentage: null,
          grade: null,
          result_status: null,
          status: masterStatus,
          isSubmissionRecord: false
        });
      });

      // Sort newest submission / start time first
      records.sort((a, b) => {
        const timeA = new Date(a.submission_time).getTime() || 0;
        const timeB = new Date(b.submission_time).getTime() || 0;
        return timeB - timeA;
      });

      setAuditRecords(records);
    } catch (err) {
      console.error("Error fetching audit data:", err);
      setErrorMessage("Failed to load global examination directory.");
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  };

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchAuditData(false);
  };

  const handleStatusToggle = async (record: ExamAuditRecord) => {
    if (record.isSubmissionRecord) return; // Master exam status cycle only

    let nextStatus: Exam["status"] = "active";
    const current = record.status.toLowerCase();
    if (current === "draft") nextStatus = "active";
    else if (current === "active") nextStatus = "completed";
    else if (current === "completed") nextStatus = "draft";

    try {
      await updateExamStatus(record.exam_id, nextStatus);
      fetchAuditData(true);
    } catch (err) {
      console.error("Error updating exam status:", err);
      setErrorMessage("Failed to adjust exam status.");
    }
  };

  const handleDeleteRecord = async (record: ExamAuditRecord) => {
    try {
      if (!record.isSubmissionRecord) {
        // Delete master exam
        await deleteExam(record.exam_id);
      } else {
        // Delete session or result
        if (record.session_id) {
          if (isSimulated) {
            const list = mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
            const filtered = list.filter(s => s.session_id !== record.session_id);
            mockStore.saveArrayCollection("sim_exam_sessions", filtered);
          } else if (realDb) {
            await deleteDoc(doc(realDb, "examSessions", record.session_id));
          }
        }
        if (record.result_id) {
          if (isSimulated) {
            const list = mockStore.getArrayCollection<Result>("sim_results");
            const filtered = list.filter(r => r.result_id !== record.result_id);
            mockStore.saveArrayCollection("sim_results", filtered);
          } else if (realDb) {
            await deleteDoc(doc(realDb, "results", record.result_id));
          }
        }
      }
      setDeletingId(null);
      fetchAuditData(true);
    } catch (err) {
      console.error("Error deleting record:", err);
      setErrorMessage("Failed to delete audit record.");
    }
  };

  // Search and filter logic
  const filteredRecords = auditRecords.filter((rec) => {
    const searchLower = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !searchLower ||
      rec.exam_name.toLowerCase().includes(searchLower) ||
      rec.subject.toLowerCase().includes(searchLower) ||
      rec.student_name.toLowerCase().includes(searchLower) ||
      rec.department.toLowerCase().includes(searchLower);

    const statusLower = selectedStatus.toLowerCase().trim();
    const matchesStatus =
      !statusLower ||
      statusLower === "all" ||
      rec.status.toLowerCase() === statusLower;

    return matchesSearch && matchesStatus;
  });

  // KPI calculations
  const totalAudited = auditRecords.length;
  const draftCount = auditRecords.filter((r) => r.status === "Draft").length;
  const activeCount = auditRecords.filter((r) => r.status === "Active").length;
  const completedCount = auditRecords.filter((r) => r.status === "Completed").length;

  const getStatusBadge = (status: ExamAuditRecord["status"]) => {
    switch (status) {
      case "Active":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full border border-emerald-200/60 uppercase tracking-wider">
            Active
          </span>
        );
      case "Completed":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-extrabold rounded-full border border-indigo-200 uppercase tracking-wider">
            Completed
          </span>
        );
      case "Draft":
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 bg-amber-50 text-amber-700 text-[10px] font-extrabold rounded-full border border-amber-200/60 uppercase tracking-wider">
            Draft
          </span>
        );
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <BookOpen className="w-7 h-7 text-rose-600" />
              <span>Examinations Audit</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium font-sans">
              Comprehensive real-time audit log of draft, active, and completed examinations across all student departments.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-3xs cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-rose-600 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh Log</span>
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Exams</p>
              <p className="text-2xl font-black text-slate-800 mt-0.5">{totalAudited}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Draft Exams</p>
              <p className="text-2xl font-black text-amber-600 mt-0.5">{draftCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 border border-amber-100">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Exams</p>
              <p className="text-2xl font-black text-emerald-600 mt-0.5">{activeCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Completed Exams</p>
              <p className="text-2xl font-black text-indigo-600 mt-0.5">{completedCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Filters Panel */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-md">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by exam title, subject, student name, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:inline">Status Filter:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all cursor-pointer"
            >
              <option value="All">All</option>
              <option value="Draft">Draft</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        {/* Examinations Audit List Table */}
        <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
          {loading ? (
            <div className="py-24 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
              <p className="text-xs font-semibold text-slate-500">Retrieving global examination audit records from Firestore...</p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 mx-auto mb-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No examination records found</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                {searchTerm || selectedStatus !== "All"
                  ? "No examination records match your selected search query or status filter."
                  : "No examinations or completed student submissions exist in the database yet."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6 w-12">No.</th>
                    <th className="py-4 px-6">Exam Title & Student</th>
                    <th className="py-4 px-6">Subject / Department</th>
                    <th className="py-4 px-6">Submission Time</th>
                    <th className="py-4 px-6 text-center">Duration</th>
                    <th className="py-4 px-6 text-center">Score & %</th>
                    <th className="py-4 px-6 text-center">Grade & Outcome</th>
                    <th className="py-4 px-6 text-center">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                      <td className="py-4 px-6 font-mono text-slate-400 font-medium">{idx + 1}</td>
                      
                      {/* Exam Title & Student Name */}
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-extrabold text-slate-900 leading-tight">{getTranslatedExamName(r.exam_name, i18n.language)}</p>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium mt-1">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-semibold text-slate-700">{r.student_name}</span>
                            {r.isSubmissionRecord && (
                              <span className="px-1.5 py-0.2 bg-indigo-50 text-indigo-700 text-[9px] font-bold rounded border border-indigo-100 uppercase ml-1">
                                Submission
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Subject / Department */}
                      <td className="py-4 px-6">
                        <div className="space-y-1">
                          <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded border border-rose-100 uppercase">
                            {getTranslatedSubject(r.subject, i18n.language)}
                          </span>
                          <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                            <Building className="w-3 h-3 text-slate-400" />
                            <span>{r.department}</span>
                          </div>
                        </div>
                      </td>

                      {/* Submission Time */}
                      <td className="py-4 px-6 font-medium text-slate-600 text-xs">
                        {formatDate(r.submission_time)}
                      </td>

                      {/* Duration */}
                      <td className="py-4 px-6 text-center font-bold text-slate-700">
                        {r.duration} mins
                      </td>

                      {/* Score & Percentage */}
                      <td className="py-4 px-6 text-center">
                        {r.score !== null ? (
                          <div>
                            <span className="font-extrabold text-slate-900">{r.score} / {r.total_marks}</span>
                            <span className="block text-[10px] font-bold text-slate-400">{r.percentage}%</span>
                          </div>
                        ) : (
                          <span className="text-slate-300 font-mono">--</span>
                        )}
                      </td>

                      {/* Grade & Outcome */}
                      <td className="py-4 px-6 text-center">
                        {r.grade ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-100 border border-slate-200 text-slate-800 text-xs font-black">
                              {r.grade}
                            </span>
                            {r.result_status === "Pass" ? (
                              <span className="text-[9px] font-extrabold text-emerald-600 uppercase tracking-wider">PASS</span>
                            ) : r.result_status === "Fail" ? (
                              <span className="text-[9px] font-extrabold text-rose-600 uppercase tracking-wider">FAIL</span>
                            ) : (
                              <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wider">{r.result_status}</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300 font-mono">--</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6 text-center">
                        {getStatusBadge(r.status)}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {!r.isSubmissionRecord && (
                            <button
                              onClick={() => handleStatusToggle(r)}
                              className="px-2.5 py-1 border border-slate-200 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 text-[11px] font-bold transition-all cursor-pointer"
                              title="Cycle State"
                            >
                              Cycle State
                            </button>
                          )}
                          
                          {deletingId === r.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDeleteRecord(r)}
                                className="px-2 py-1 bg-rose-600 text-white text-[10px] font-extrabold uppercase rounded-md hover:bg-rose-700 cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeletingId(r.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-all"
                              title="Delete Record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
