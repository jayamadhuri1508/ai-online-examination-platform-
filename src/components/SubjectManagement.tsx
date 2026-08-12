import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { getTranslatedSubject } from "../utils/i18nHelper";
import { 
  getSubjects, 
  createSubject, 
  updateSubject, 
  deleteSubject 
} from "../firebase/firestore";
import { Subject } from "../types";
import { 
  Plus, 
  Search, 
  BookMarked, 
  Edit2, 
  Trash2, 
  X, 
  Check, 
  ChevronLeft, 
  ChevronRight,
  AlertCircle,
  Sparkles,
  Info
} from "lucide-react";

export default function SubjectManagement() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Search state
  const [searchTerm, setSearchTerm] = useState("");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  // Form State
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirmation State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const data = await getSubjects();
      // Sort subjects alphabetically or by newest
      const sorted = [...data].sort((a, b) => a.name.localeCompare(b.name));
      setSubjects(sorted);
    } catch (err: any) {
      console.error("Error fetching subjects:", err);
      setErrorMessage("Failed to fetch subjects. Please check your network.");
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (type: "success" | "error", message: string) => {
    if (type === "success") {
      setSuccessMessage(message);
      setErrorMessage("");
      setTimeout(() => setSuccessMessage(""), 4000);
    } else {
      setErrorMessage(message);
      setSuccessMessage("");
      setTimeout(() => setErrorMessage(""), 5000);
    }
  };

  const openCreateModal = () => {
    setEditingSubject(null);
    setFormName("");
    setFormCode("");
    setIsModalOpen(true);
  };

  const openEditModal = (sub: Subject) => {
    setEditingSubject(sub);
    setFormName(sub.name);
    setFormCode(sub.code || "");
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    const cleanName = formName.trim();
    const cleanCode = formCode.trim().toUpperCase();

    if (!cleanName) {
      showNotification("error", "Subject name is required.");
      return;
    }

    // Check for duplicate subjects (same name, case-insensitive, excluding the editing one)
    const isDuplicate = subjects.some(s => 
      s.name.toLowerCase() === cleanName.toLowerCase() && 
      (!editingSubject || s.subject_id !== editingSubject.subject_id)
    );

    if (isDuplicate) {
      showNotification("error", `A subject with the name "${cleanName}" already exists.`);
      return;
    }

    setIsSubmitting(true);

    try {
      if (editingSubject) {
        // Update mode
        const updated: Subject = {
          ...editingSubject,
          name: cleanName,
          code: cleanCode || undefined
        };
        await updateSubject(updated);
        showNotification("success", `Subject "${cleanName}" updated successfully.`);
      } else {
        // Create mode
        const newSub: Omit<Subject, "subject_id"> = {
          name: cleanName,
          code: cleanCode || undefined,
          created_by: user.uid,
          created_at: new Date().toISOString()
        };
        await createSubject(newSub);
        showNotification("success", `Subject "${cleanName}" created successfully.`);
      }
      await fetchSubjects();
      setIsModalOpen(false);
    } catch (err: any) {
      console.error("Error saving subject:", err);
      showNotification("error", err.message || "Failed to save subject. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteSubject(id);
      setSubjects(prev => prev.filter(s => s.subject_id !== id));
      setDeletingId(null);
      showNotification("success", `Subject "${name}" deleted successfully.`);
    } catch (err: any) {
      console.error("Error deleting subject:", err);
      showNotification("error", "Failed to delete subject. Try again.");
    }
  };

  // Filter & Search logic
  const filteredSubjects = subjects.filter(s => {
    const term = searchTerm.toLowerCase();
    return s.name.toLowerCase().includes(term) || (s.code && s.code.toLowerCase().includes(term));
  });

  // Pagination logic
  const totalItems = filteredSubjects.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedSubjects = filteredSubjects.slice(startIndex, startIndex + itemsPerPage);

  // Reset page on search
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <BookMarked className="w-7 h-7 text-rose-600" />
            <span>{t("faculty.subjectsTitle", "Subject Management")}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">{t("faculty.subjectDesc", "Create, edit, and organize subjects that will dynamically link to exams and questions.")}</p>
        </div>
        <div>
          <button
            onClick={openCreateModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold transition-all shadow-md shadow-rose-100 hover:shadow-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t("faculty.addSubject", "Add New Subject")}</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-150 rounded-2xl text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2.5 shadow-sm">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-150 rounded-2xl text-xs sm:text-sm font-semibold text-rose-800 flex items-center gap-2.5 shadow-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Info Notice */}
      <div className="bg-rose-50/40 p-4 rounded-2xl border border-rose-100/60 flex gap-3 text-rose-800">
        <Info className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-extrabold">Dynamic Subjects Binding</p>
          <p className="font-medium text-slate-500 leading-normal">
            Adding a subject here will immediately make it available in the "Subject" dropdown menu when Faculty or Admin create/edit exams and questions in the system.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs">
        <div className="relative w-full max-w-sm">
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder={t("common.searchPlaceholder", "Search by subject name or code...")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
          />
        </div>
      </div>

      {/* Subjects Table */}
      <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
        {loading ? (
          <div className="py-24 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
            <p className="text-xs font-semibold text-slate-500">{t("common.loading", "Loading subjects...")}</p>
          </div>
        ) : paginatedSubjects.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 mx-auto mb-3">
              <BookMarked className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">{t("common.noData", "No subjects found")}</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
              {searchTerm 
                ? t("messages.noSearchMatches", "No matches for your current search. Try adjusting keywords.")
                : t("messages.noSubjectsRegistered", "No subjects registered in the system yet.")}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-4 px-6 w-16">{t("results.no", "No.")}</th>
                  <th className="py-4 px-6">{t("student.subject", "Subject Name")}</th>
                  <th className="py-4 px-6 w-44">{t("faculty.subjectCode", "Subject Code")}</th>
                  <th className="py-4 px-6 w-52">{t("faculty.createdOn", "Created On")}</th>
                  <th className="py-4 px-6 w-28 text-right">{t("common.actions", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedSubjects.map((sub, idx) => (
                  <tr key={sub.subject_id} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                    <td className="py-4 px-6 font-mono text-slate-400 font-medium">
                      {startIndex + idx + 1}
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-800">
                      {getTranslatedSubject(sub.name, i18n.language)}
                    </td>
                    <td className="py-4 px-6">
                      {sub.code ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded-md border border-rose-100">
                          {sub.code}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">No code</span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-slate-500 font-medium">
                      {new Date(sub.created_at).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(sub)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                          title="Edit Subject"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        
                        {deletingId === sub.subject_id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(sub.subject_id, sub.name)}
                              className="px-2.5 py-1 bg-rose-600 text-white text-[10px] font-extrabold uppercase rounded-md hover:bg-rose-700 cursor-pointer"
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
                            onClick={() => setDeletingId(sub.subject_id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                            title="Delete Subject"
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
              Showing <span className="font-extrabold text-slate-800">{startIndex + 1}</span> to <span className="font-extrabold text-slate-800">{Math.min(startIndex + itemsPerPage, totalItems)}</span> of <span className="font-extrabold text-slate-800">{totalItems}</span> subjects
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

      {/* Create/Edit Modal overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-150 shadow-2xl overflow-hidden relative">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-5 h-5 text-rose-500" />
                  <span>{editingSubject ? "Edit Subject" : "Create New Subject"}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Manage subject directories dynamically in Firestore.</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Subject Name</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g., Artificial Intelligence"
                  required
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Subject Code (Optional)</label>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  placeholder="e.g., AI201"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold uppercase transition-all"
                />
              </div>

              {/* Action Buttons */}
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
                      <span>{editingSubject ? "Update Subject" : "Save Subject"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
