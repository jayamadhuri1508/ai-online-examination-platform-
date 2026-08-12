import React, { useState, useEffect } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { getAllUsers } from "../../firebase/firestore";
import { UserProfile } from "../../types";
import { Users, Search, GraduationCap, Filter, ChevronLeft, ChevronRight } from "lucide-react";

export default function FacultyStudents() {
  const { t } = useTranslation();
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const allUsers = await getAllUsers();
      const filtered = allUsers.filter(u => u.role === "Student");
      setStudents(filtered);
    } catch (err) {
      console.error("Error fetching students:", err);
    } finally {
      setLoading(false);
    }
  };

  // Departments list for filter
  const departments = Array.from(new Set(students.map(s => s.department).filter(Boolean))) as string[];

  // Filter & Search logic
  const filteredStudents = students.filter(s => {
    const matchesSearch = s.fullname.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (s.phone && s.phone.includes(searchTerm));
    const matchesDept = selectedDept ? s.department === selectedDept : true;
    return matchesSearch && matchesDept;
  });

  // Pagination logic
  const totalItems = filteredStudents.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedStudents = filteredStudents.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedDept]);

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
              <Users className="w-7 h-7 text-rose-600" />
              <span>{t("admin.studentsTitle", "Student Roster")}</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">{t("faculty.studentRosterDesc", "Observe student files, track department assignments, and audit active university registration accounts.")}</p>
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
              placeholder={t("common.searchPlaceholder", "Search by student name or email...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:inline">{t("auth.departmentLabel", "Department")}:</span>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
            >
              <option value="">{t("common.allDepartments", "All Departments")}</option>
              {departments.map((dept, idx) => (
                <option key={idx} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Records Table */}
        <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
          {loading ? (
            <div className="py-24 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
              <p className="text-xs font-semibold text-slate-500">Retrieving student directory from Firestore...</p>
            </div>
          ) : paginatedStudents.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 mx-auto mb-3">
                <GraduationCap className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No students registered</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                {searchTerm || selectedDept 
                  ? "No student profiles match your search filters."
                  : "No students are currently registered in the system."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6 w-16">No.</th>
                    <th className="py-4 px-6">Student profile details</th>
                    <th className="py-4 px-6">Email address</th>
                    <th className="py-4 px-6">Department</th>
                    <th className="py-4 px-6">Phone Number</th>
                    <th className="py-4 px-6">Joined Date</th>
                    <th className="py-4 px-6 text-right">Account Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedStudents.map((s, idx) => (
                    <tr key={s.uid} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                      <td className="py-4 px-6 font-mono text-slate-400 font-medium">
                        {startIndex + idx + 1}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-700 font-extrabold flex items-center justify-center text-xs border border-rose-100">
                            {s.fullname.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-800 leading-none">{s.fullname}</p>
                            <span className="text-[10px] text-slate-400 font-bold font-mono uppercase">ID: {s.uid.substring(0, 8)}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-600">
                        {s.email}
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-2 py-0.5 bg-slate-150 text-slate-700 text-[10px] font-extrabold rounded">
                          {s.department || "General"}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-mono text-slate-600 font-medium">
                        {s.phone || "Not provided"}
                      </td>
                      <td className="py-4 px-6 text-slate-500 font-medium">
                        {formatDate(s.createdAt)}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className="inline-flex items-center px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full uppercase border border-emerald-100">
                          Active
                        </span>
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
                Showing <span className="font-extrabold text-slate-800">{startIndex + 1}</span> to <span className="font-extrabold text-slate-800">{Math.min(startIndex + itemsPerPage, totalItems)}</span> of <span className="font-extrabold text-slate-800">{totalItems}</span> students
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
