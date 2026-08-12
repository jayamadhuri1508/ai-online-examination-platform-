import React, { useState, useEffect } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { getAllUsers, deleteUserProfile, updateUserProfile } from "../../firebase/firestore";
import { UserProfile, UserRole } from "../../types";
import { 
  Users, 
  Search, 
  Trash2, 
  X, 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  ShieldCheck, 
  GraduationCap, 
  UserPlus, 
  Plus, 
  AlertCircle 
} from "lucide-react";

export default function AdminUsers() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserRole | "">("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modals state
  const [deletingUid, setDeletingUid] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("Student");
  const [editDept, setEditDept] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await getAllUsers();
      // Sort users by name
      const sorted = [...data].sort((a, b) => a.fullname.localeCompare(b.fullname));
      setUsers(sorted);
    } catch (err: any) {
      console.error("Error fetching users:", err);
      setErrorMessage("Failed to load user records. Check database connections.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (uid: string) => {
    try {
      await deleteUserProfile(uid);
      setUsers(prev => prev.filter(u => u.uid !== uid));
      setDeletingUid(null);
    } catch (err: any) {
      console.error("Error deleting user:", err);
      setErrorMessage("Failed to delete user profile.");
    }
  };

  const openEditModal = (u: UserProfile) => {
    setEditingUser(u);
    setEditName(u.fullname);
    setEditRole(u.role);
    setEditDept(u.department || "");
    setEditPhone(u.phone || "");
    setIsEditModalOpen(true);
    setErrorMessage("");
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editName.trim()) {
      setErrorMessage("Full name is required.");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      const updated: UserProfile = {
        ...editingUser,
        fullname: editName.trim(),
        role: editRole,
        department: editDept.trim() || undefined,
        phone: editPhone.trim() || undefined
      };
      await updateUserProfile(updated);
      await fetchUsers();
      setIsEditModalOpen(false);
    } catch (err: any) {
      console.error("Error editing user profile:", err);
      setErrorMessage("Failed to update user profile details.");
    } finally {
      setIsSaving(false);
    }
  };

  // Filter & Search logic
  const filteredUsers = users.filter(u => {
    const matchesSearch = u.fullname.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          u.uid.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = selectedRole ? u.role === selectedRole : true;
    return matchesSearch && matchesRole;
  });

  // Pagination logic
  const totalItems = filteredUsers.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedRole]);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    } catch {
      return "-";
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case "Admin":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold rounded-full uppercase border border-rose-100">
            <ShieldCheck className="w-3 h-3 text-rose-600" />
            <span>Admin</span>
          </span>
        );
      case "Faculty":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-extrabold rounded-full uppercase border border-indigo-100">
            <Users className="w-3 h-3 text-indigo-600" />
            <span>Faculty</span>
          </span>
        );
      case "Student":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full uppercase border border-emerald-100">
            <GraduationCap className="w-3 h-3 text-emerald-600" />
            <span>Student</span>
          </span>
        );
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
              <span>User Registry</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">Coordinate login accounts, modify core security roles, and manage active profiles in Firestore.</p>
          </div>
        </div>

        {/* Error Notification */}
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
              placeholder="Search by name, email, or UID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl text-xs sm:text-sm font-semibold transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:inline">Role Filter:</span>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as UserRole | "")}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
            >
              <option value="">All Account Roles</option>
              <option value="Student">Student</option>
              <option value="Faculty">Faculty</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
        </div>

        {/* Users List Grid */}
        <div className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-3xs">
          {loading ? (
            <div className="py-24 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-4"></div>
              <p className="text-xs font-semibold text-slate-500">Loading user records from Firestore...</p>
            </div>
          ) : paginatedUsers.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 mx-auto mb-3">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No records found</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                {searchTerm || selectedRole 
                  ? "No registered accounts match your current searching tags."
                  : "No platform user accounts registered in Firestore."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-4 px-6 w-16">No.</th>
                    <th className="py-4 px-6">User details</th>
                    <th className="py-4 px-6">Email Address</th>
                    <th className="py-4 px-6">Department</th>
                    <th className="py-4 px-6 text-center">Account Role</th>
                    <th className="py-4 px-6">Created On</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedUsers.map((u, idx) => (
                    <tr key={u.uid} className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm">
                      <td className="py-4 px-6 font-mono text-slate-400 font-medium">
                        {startIndex + idx + 1}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-extrabold flex items-center justify-center text-xs border border-slate-200">
                            {u.fullname.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-800 leading-none">{u.fullname}</p>
                            <span className="text-[9px] text-slate-400 font-bold font-mono">UID: {u.uid}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-600">
                        {u.email}
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-extrabold rounded">
                          {u.department || "General"}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        {getRoleBadge(u.role)}
                      </td>
                      <td className="py-4 px-6 text-slate-500 font-medium">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(u)}
                            className="px-2 py-1 border border-slate-200 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 text-[11px] font-bold transition-all cursor-pointer"
                          >
                            Edit
                          </button>
                          
                          {deletingUid === u.uid ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDelete(u.uid)}
                                className="px-2 py-1 bg-rose-600 text-white text-[10px] font-extrabold uppercase rounded-md hover:bg-rose-700 cursor-pointer animate-pulse"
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
                              onClick={() => setDeletingUid(u.uid)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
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

          {/* Pagination Footer */}
          {!loading && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-semibold">
                Showing <span className="font-extrabold text-slate-800">{startIndex + 1}</span> to <span className="font-extrabold text-slate-800">{Math.min(startIndex + itemsPerPage, totalItems)}</span> of <span className="font-extrabold text-slate-800">{totalItems}</span> users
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

        {/* Edit User Modal Overlay */}
        {isEditModalOpen && editingUser && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full border border-slate-150 shadow-2xl overflow-hidden relative">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-1.5">
                    <span>Edit User Security Profile</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 font-sans">Modify security role and institutional branch parameters.</p>
                </div>
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Platform Security Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 outline-none focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all text-xs sm:text-sm"
                  >
                    <option value="Student">Student</option>
                    <option value="Faculty">Faculty</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Department / Branch</label>
                  <input
                    type="text"
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value)}
                    placeholder="e.g. Computer Science"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Direct Phone Link</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="e.g. +91 94401 23456"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none rounded-xl font-semibold transition-all"
                  />
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
                  >
                    {isSaving ? "Saving..." : "Save Profile Details"}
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
