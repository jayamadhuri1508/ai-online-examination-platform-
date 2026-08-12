import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useAuth } from "../../contexts/AuthContext";
import { getTranslatedExamName, getTranslatedSubject } from "../../utils/i18nHelper";
import { 
  getExams, 
  createExam, 
  updateExam, 
  deleteExam,
  getSubjects
} from "../../firebase/firestore";
import { Exam, Subject } from "../../types";
import { 
  Plus, 
  Search, 
  Calendar, 
  Filter, 
  Edit2, 
  Trash2, 
  X, 
  Check, 
  ChevronLeft, 
  ChevronRight,
  AlertCircle,
  Sparkles,
  Clock,
  BookOpen,
  Award
} from "lucide-react";

const DEFAULT_SUBJECTS = [
  "Computer Science",
  "Artificial Intelligence",
  "Mathematics",
  "Electrical Engineering",
  "Data Science",
  "Cyber Security"
];

export default function FacultyExams() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [subjectsList, setSubjectsList] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<Exam["status"] | "">("");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);

  // Form State
  const [formExamName, setFormExamName] = useState("");
  const [formSubject, setFormSubject] = useState("");
  const [formDuration, setFormDuration] = useState<number>(90);
  const [formTotalMarks, setFormTotalMarks] = useState<number>(100);
  const [formPassingMarks, setFormPassingMarks] = useState<number>(50);
  const [formStartTime, setFormStartTime] = useState("");
  const [formEndTime, setFormEndTime] = useState("");
  const [formStatus, setFormStatus] = useState<Exam["status"]>("draft");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirmation State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchExams();
    fetchSubjectsList();
  }, []);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const data = await getExams();
      // Sort exams newest first
      const sorted = [...data].sort((a, b) => b.exam_name.localeCompare(a.exam_name));
      setExams(sorted);
    } catch (err: any) {
      console.error("Error fetching exams:", err);
      setErrorMessage("Failed to load examinations. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjectsList = async () => {
    try {
      const data = await getSubjects();
      setSubjectsList(data);
    } catch (err) {
      console.error("Error fetching subjects:", err);
    }
  };

  const getSubjectNames = () => {
    let all = subjectsList.length > 0 ? subjectsList.map(s => s.name) : DEFAULT_SUBJECTS;
    if (user?.role === "Faculty" && user.assignedSubjects && user.assignedSubjects.length > 0) {
      all = all.filter(s => user.assignedSubjects?.includes(s));
    }
    return all;
  };

  const openCreateModal = () => {
    const subjects = getSubjectNames();
    setEditingExam(null);
    setFormExamName("");
    setFormSubject(subjects[0] || "");
    setFormDuration(90);
    setFormTotalMarks(100);
    setFormPassingMarks(50);
    
    // Set standard default dates (tomorrow)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    const tomorrowEnd = new Date(tomorrow);
    tomorrowEnd.setHours(10, 30, 0, 0);
    
    // Convert to timezone-local ISO strings suitable for datetime-local value format
    const formatToLocalISO = (date: Date) => {
      const tzo = -date.getTimezoneOffset(),
          dif = tzo >= 0 ? '+' : '-',
          pad = (num: number) => {
              const norm = Math.floor(Math.abs(num));
              return (norm < 10 ? '0' : '') + norm;
          };
      return date.getFullYear() +
          '-' + pad(date.getMonth() + 1) +
          '-' + pad(date.getDate()) +
          'T' + pad(date.getHours()) +
          ':' + pad(date.getMinutes());
    };

    setFormStartTime(formatToLocalISO(tomorrow));
    setFormEndTime(formatToLocalISO(tomorrowEnd));
    setFormStatus("draft");
    setIsModalOpen(true);
    setErrorMessage("");
  };

  const openEditModal = (exam: Exam) => {
    setEditingExam(exam);
    setFormExamName(exam.exam_name);
    setFormSubject(exam.subject);
    setFormDuration(exam.duration);
    setFormTotalMarks(exam.total_marks);
    setFormPassingMarks(exam.passing_marks);
    
    // Parse times to local ISO strings
    const toLocalISO = (isoString: string) => {
      if (!isoString) return "";
      try {
        const date = new Date(isoString);
        const pad = (num: number) => (num < 10 ? '0' : '') + num;
        return date.getFullYear() +
          '-' + pad(date.getMonth() + 1) +
          '-' + pad(date.getDate()) +
          'T' + pad(date.getHours()) +
          ':' + pad(date.getMinutes());
      } catch {
        return "";
      }
    };

    setFormStartTime(toLocalISO(exam.start_time));
    setFormEndTime(toLocalISO(exam.end_time));
    setFormStatus(exam.status);
    setIsModalOpen(true);
    setErrorMessage("");
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    if (!formExamName.trim() || !formStartTime || !formEndTime) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    const start = new Date(formStartTime);
    const end = new Date(formEndTime);
    if (end <= start) {
      setErrorMessage("End time must be after start time.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      if (editingExam) {
        const updated: Exam = {
          ...editingExam,
          exam_name: formExamName.trim(),
          subject: formSubject,
          duration: Number(formDuration),
          total_marks: Number(formTotalMarks),
          passing_marks: Number(formPassingMarks),
          start_time: start.toISOString(),
          end_time: end.toISOString(),
          status: formStatus
        };
        await updateExam(updated);
      } else {
        const newExam: Omit<Exam, "exam_id"> = {
          exam_name: formExamName.trim(),
          subject: formSubject,
          duration: Number(formDuration),
          total_marks: Number(formTotalMarks),
          passing_marks: Number(formPassingMarks),
          start_time: start.toISOString(),
          end_time: end.toISOString(),
          status: formStatus,
          created_by: user.uid
        };
        await createExam(newExam);
      }
      await fetchExams();
      setIsModalOpen(false);
    } catch (err: any) {
      console.error("Error saving exam:", err);
      setErrorMessage(err.message || "Failed to schedule exam. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteExam(id);
      setExams(prev => prev.filter(e => e.exam_id !== id));
      setDeletingId(null);
    } catch (err: any) {
      console.error("Error deleting exam:", err);
      setErrorMessage("Failed to delete exam. Try again.");
    }
  };

  // Filter & Search logic
  const filteredExams = exams.filter(e => {
    const matchesSearch = e.exam_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          e.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus ? e.status === selectedStatus : true;

    // Faculty access restriction
    let isAssigned = true;
    if (user?.role === "Faculty" && user.assignedSubjects && user.assignedSubjects.length > 0) {
      isAssigned = user.assignedSubjects.includes(e.subject);
    }

    return matchesSearch && matchesStatus && isAssigned;
  });

  // Pagination logic
  const totalItems = filteredExams.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedExams = filteredExams.slice(startIndex, startIndex + itemsPerPage);

  // Reset page on search or filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedStatus]);

  // Status styling badges
  const getStatusBadge = (status: Exam["status"]) => {
    switch (status) {
      case "active":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full uppercase border border-emerald-100">
            Active
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-extrabold rounded-full uppercase border border-slate-200">
            Completed
          </span>
        );
      case "draft":
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded-full uppercase border border-rose-100">
            Draft
          </span>
        );
    }
  };

  const formatDateTime = (isoStr: string) => {
    if (!isoStr) return "-";
    const date = new Date(isoStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Calendar className="w-7 h-7 text-rose-600" />
              <span>Exam Management</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium font-sans">Design, schedule, and configure formal examinations for academic evaluation.</p>
          </div>
          <div>
            <button
              onClick={openCreateModal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold transition-all shadow-md shadow-rose-100 hover:shadow-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Exam</span>
            </button>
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
              placeholder="Search by exam title or subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:inline">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as Exam["status"] | "")}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
            >
              <option value="">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
            
            {selectedStatus && (
              <button 
                onClick={() => setSelectedStatus("")}
                className="px-2.5 py-2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-all"
              >
                Clear Filter
              </button>
            )}
          </div>
        </div>

        {/* Exams List Table */}
        <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
          {loading ? (
            <div className="py-24 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
              <p className="text-xs font-semibold text-slate-500">Loading examinations from Firestore...</p>
            </div>
          ) : paginatedExams.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 mx-auto mb-3">
                <Calendar className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No examinations found</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                {searchTerm || selectedStatus 
                  ? "No matches for your current filter parameters. Try adjusting filters or title searches."
                  : "You have not registered any examination events yet. Click 'Create New Exam' to construct one."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6 w-16">No.</th>
                    <th className="py-4 px-6">Examination Details</th>
                    <th className="py-4 px-6">Schedule Window</th>
                    <th className="py-4 px-6 text-center">Duration</th>
                    <th className="py-4 px-6 text-center">Marks Scheme</th>
                    <th className="py-4 px-6 text-center">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedExams.map((e, idx) => (
                    <tr key={e.exam_id} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                      <td className="py-4 px-6 font-mono text-slate-400 font-medium">
                        {startIndex + idx + 1}
                      </td>
                      <td className="py-4 px-6">
                        <div className="space-y-1">
                          <p className="font-extrabold text-slate-800 leading-snug">{getTranslatedExamName(e.exam_name, i18n.language)}</p>
                          <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded border border-rose-100">
                            {getTranslatedSubject(e.subject, i18n.language)}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-600 font-medium text-xs space-y-0.5">
                        <p><span className="text-slate-400 font-bold uppercase text-[9px] mr-1">Start:</span>{formatDateTime(e.start_time)}</p>
                        <p><span className="text-slate-400 font-bold uppercase text-[9px] mr-1">End:</span>{formatDateTime(e.end_time)}</p>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="inline-flex items-center gap-1 text-slate-700 font-bold">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{e.duration} mins</span>
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center text-xs space-y-0.5">
                        <p className="font-extrabold text-slate-700">{e.total_marks} Total</p>
                        <p className="text-[10px] text-emerald-600 font-bold bg-emerald-50 border border-emerald-100/50 rounded px-1">{e.passing_marks} to Pass</p>
                      </td>
                      <td className="py-4 px-6 text-center">
                        {getStatusBadge(e.status)}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(e)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                            title="Edit Exam"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          
                          {deletingId === e.exam_id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDelete(e.exam_id)}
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
                              onClick={() => setDeletingId(e.exam_id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                              title="Delete Exam"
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

          {/* Pagination Footer */}
          {!loading && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-semibold">
                Showing <span className="font-extrabold text-slate-800">{startIndex + 1}</span> to <span className="font-extrabold text-slate-800">{Math.min(startIndex + itemsPerPage, totalItems)}</span> of <span className="font-extrabold text-slate-800">{totalItems}</span> examinations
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

        {/* Create/Edit Exam Modal overlay */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto animate-fade-in">
            <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-150 shadow-2xl overflow-hidden relative max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-5 h-5 text-rose-500" />
                    <span>{editingExam ? "Edit Exam" : "Create New Exam"}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 font-sans">Set examination details, timestamps, and parameters in Firestore.</p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
                {errorMessage && (
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Examination Title</label>
                  <input
                    type="text"
                    value={formExamName}
                    onChange={(e) => setFormExamName(e.target.value)}
                    placeholder="e.g. Advanced Data Structures - Mid Term"
                    required
                    className="w-full px-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Academic Subject</label>
                    <select
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 outline-none focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all text-xs sm:text-sm"
                    >
                      {getSubjectNames().map((sub, idx) => (
                        <option key={idx} value={sub}>{getTranslatedSubject(sub, i18n.language)}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Duration (Minutes)</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                        <Clock className="w-4 h-4" />
                      </span>
                      <input
                        type="number"
                        min={5}
                        max={300}
                        value={formDuration}
                        onChange={(e) => setFormDuration(Number(e.target.value))}
                        required
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-bold transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Total Marks</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                        <Award className="w-4 h-4" />
                      </span>
                      <input
                        type="number"
                        min={10}
                        max={500}
                        value={formTotalMarks}
                        onChange={(e) => setFormTotalMarks(Number(e.target.value))}
                        required
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-bold transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Passing Threshold Marks</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                        <Check className="w-4 h-4" />
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={formTotalMarks}
                        value={formPassingMarks}
                        onChange={(e) => setFormPassingMarks(Number(e.target.value))}
                        required
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-bold transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Start Date & Time</label>
                    <input
                      type="datetime-local"
                      value={formStartTime}
                      onChange={(e) => setFormStartTime(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all text-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">End Date & Time</label>
                    <input
                      type="datetime-local"
                      value={formEndTime}
                      onChange={(e) => setFormEndTime(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all text-slate-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Lifecycle Status</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["draft", "active", "completed"] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setFormStatus(status)}
                        className={`py-2 text-xs font-extrabold uppercase rounded-xl border transition-all cursor-pointer ${
                          formStatus === status 
                            ? "bg-rose-50 border-rose-300 text-rose-700 font-black shadow-3xs" 
                            : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-500"
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Footer buttons */}
                <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 cursor-pointer transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-rose-100 hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{editingExam ? "Update Exam Details" : "Schedule Exam"}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
