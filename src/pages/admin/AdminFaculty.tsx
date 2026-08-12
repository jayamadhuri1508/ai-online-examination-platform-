import React, { useState, useEffect } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { getAllUsers, updateUserProfile, deleteUserProfile, getSubjects, assignFacultyToSubject } from "../../firebase/firestore";
import { UserProfile, Subject } from "../../types";
import { ShieldCheck, Search, Building, Phone, Calendar, Mail, Edit2, Trash2, X, Check, AlertCircle, BookOpen } from "lucide-react";

export default function AdminFaculty() {
  const { t } = useTranslation();
  const [facultyList, setFacultyList] = useState<UserProfile[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState("");

  // Modals state
  const [editingFaculty, setEditingFaculty] = useState<UserProfile | null>(null);
  const [editDept, setEditDept] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAssignedSubjects, setEditAssignedSubjects] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingUid, setDeletingUid] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [users, subjs] = await Promise.all([
        getAllUsers(),
        getSubjects()
      ]);
      const fac = users.filter(u => u.role === "Faculty");
      setFacultyList(fac);
      setAvailableSubjects(subjs);
    } catch (err) {
      console.error("Error loading faculty list:", err);
      setErrorMessage("Failed to load faculty directory records.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubjectToggle = (subjName: string) => {
    setEditAssignedSubjects(prev => 
      prev.includes(subjName) ? prev.filter(s => s !== subjName) : [...prev, subjName]
    );
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaculty) return;

    setIsSaving(true);
    setErrorMessage("");

    try {
      const updated: UserProfile = {
        ...editingFaculty,
        department: editDept.trim() || undefined,
        phone: editPhone.trim() || undefined,
        assignedSubjects: editAssignedSubjects
      };
      await updateUserProfile(updated);
      await assignFacultyToSubject(editingFaculty.uid, editAssignedSubjects);
      await fetchData();
      setEditingFaculty(null);
    } catch (err) {
      console.error("Error updating faculty:", err);
      setErrorMessage("Failed to update faculty profile details.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (uid: string) => {
    try {
      await deleteUserProfile(uid);
      setFacultyList(prev => prev.filter(u => u.uid !== uid));
      setDeletingUid(null);
    } catch (err) {
      console.error("Error deleting faculty:", err);
      setErrorMessage("Failed to delete faculty account.");
    }
  };

  // Departments for filters
  const departments = Array.from(new Set(facultyList.map(f => f.department).filter(Boolean))) as string[];

  // Search and Filter logic
  const filteredFaculty = facultyList.filter(f => {
    const matchesSearch = f.fullname.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          f.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDept ? f.department === selectedDept : true;
    return matchesSearch && matchesDept;
  });

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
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
              <ShieldCheck className="w-7 h-7 text-rose-600" />
              <span>Faculty Directory</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium font-sans">Supervise registered academic teaching profiles, department structures, and instructional keys.</p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Filters Panel */}
        <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-3xs flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by faculty name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:inline">Department:</span>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
            >
              <option value="">All Departments</option>
              {departments.map((dept, idx) => (
                <option key={idx} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Faculty Grid Table */}
        <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
          {loading ? (
            <div className="py-24 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
              <p className="text-xs font-semibold text-slate-500">Retrieving faculty roster from database...</p>
            </div>
          ) : filteredFaculty.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 mx-auto mb-3">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No professors found</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                {searchTerm || selectedDept 
                  ? "No faculty profiles match your current search constraints."
                  : "No registered faculty profiles exist in the system yet."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6 w-16">No.</th>
                    <th className="py-4 px-6">Professor profile</th>
                    <th className="py-4 px-6">Email Address</th>
                    <th className="py-4 px-6">Department</th>
                    <th className="py-4 px-6">Assigned Subjects</th>
                    <th className="py-4 px-6">Contact Phone</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredFaculty.map((f, idx) => (
                    <tr key={f.uid} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                      <td className="py-4 px-6 font-mono text-slate-400 font-medium">{idx + 1}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 font-extrabold flex items-center justify-center text-xs border border-indigo-100">
                            {f.fullname.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-800 leading-none">{f.fullname}</p>
                            <span className="text-[10px] text-slate-400 font-bold font-mono">UID: {f.uid.substring(0, 8)}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-600">{f.email}</td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-2 py-0.5 bg-slate-150 text-slate-700 text-[10px] font-extrabold rounded">
                          {f.department || "General"}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {f.assignedSubjects && f.assignedSubjects.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {f.assignedSubjects.map((s, i) => (
                              <span key={i} className="inline-flex items-center px-2 py-0.5 bg-rose-50 border border-rose-100 text-rose-700 text-[10px] font-bold rounded-md">
                                {s}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No subjects assigned</span>
                        )}
                      </td>
                      <td className="py-4 px-6 font-mono text-slate-600 font-medium">{f.phone || "N/A"}</td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setEditingFaculty(f);
                              setEditDept(f.department || "");
                              setEditPhone(f.phone || "");
                              setEditAssignedSubjects(f.assignedSubjects || []);
                            }}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-all"
                            title="Edit Profile & Assign Subjects"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          
                          {deletingUid === f.uid ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDelete(f.uid)}
                                className="px-2 py-1 bg-rose-600 text-white text-[10px] font-extrabold uppercase rounded-md hover:bg-rose-700 cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setDeletingUid(null)}
                                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeletingUid(f.uid)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-all"
                              title="Delete Account"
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

        {/* Edit Faculty Modal Overlay */}
        {editingFaculty && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full border border-slate-150 shadow-2xl overflow-hidden relative">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-1.5">
                    <span>Configure Professor Profile</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 font-sans">Modify department and direct communication lines for {editingFaculty.fullname}.</p>
                </div>
                <button
                  onClick={() => setEditingFaculty(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Department Assignment</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                      <Building className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      value={editDept}
                      onChange={(e) => setEditDept(e.target.value)}
                      placeholder="e.g. Computer Science"
                      required
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Professor Direct Contact</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
                      <Phone className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="e.g. +91 94401 23456"
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Assign Teaching Subjects</label>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-40 overflow-y-auto space-y-2">
                    {availableSubjects.map((s) => {
                      const isChecked = editAssignedSubjects.includes(s.name);
                      return (
                        <label key={s.subject_id} className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer hover:text-slate-900">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleSubjectToggle(s.name)}
                            className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                          />
                          <span>{s.name} ({s.code || "GEN"})</span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium mt-1">
                    Faculty will only be permitted to manage question banks, subjects, and exams for assigned subjects.
                  </p>
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 mt-6">
                  <button
                    type="button"
                    onClick={() => setEditingFaculty(null)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
                  >
                    {isSaving ? "Saving..." : "Save Roster Parameters"}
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
