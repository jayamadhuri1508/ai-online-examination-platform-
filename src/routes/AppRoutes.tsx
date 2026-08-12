import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "../pages/LandingPage";
import StudentLogin from "../pages/StudentLogin";
import FacultyLogin from "../pages/FacultyLogin";
import AdminLogin from "../pages/AdminLogin";
import RegisterPage from "../pages/RegisterPage";
import UnauthorizedPage from "../pages/UnauthorizedPage";
import StudentHome from "../pages/StudentHome";
import FacultyHome from "../pages/FacultyHome";
import AdminHome from "../pages/AdminHome";
import NotFoundPage from "../pages/NotFoundPage";

// Student pages
import StudentExams from "../pages/student/StudentExams";
import StudentResults from "../pages/student/StudentResults";
import StudentQuestions from "../pages/student/StudentQuestions";
import StudentProctoring from "../pages/student/StudentProctoring";
import StudentTakeExam from "../pages/student/StudentTakeExam";
import StudentExamConfirmation from "../pages/student/StudentExamConfirmation";

// Faculty pages
import FacultySubjects from "../pages/faculty/FacultySubjects";
import FacultyQuestions from "../pages/faculty/FacultyQuestions";
import FacultyExams from "../pages/faculty/FacultyExams";
import FacultyStudents from "../pages/faculty/FacultyStudents";
import FacultyResults from "../pages/faculty/FacultyResults";
import PendingReviews from "../pages/faculty/PendingReviews";

// Admin pages
import AdminSubjects from "../pages/admin/AdminSubjects";
import AdminUsers from "../pages/admin/AdminUsers";
import AdminFaculty from "../pages/admin/AdminFaculty";
import AdminStudents from "../pages/admin/AdminStudents";
import AdminExams from "../pages/admin/AdminExams";
import AdminReports from "../pages/admin/AdminReports";
import AdminSettings from "../pages/admin/AdminSettings";

import ProtectedRoute from "./ProtectedRoute";
import RoleRoute from "./RoleRoute";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/student/login" element={<StudentLogin />} />
      <Route path="/faculty/login" element={<FacultyLogin />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Protected Student Routes */}
      <Route
        path="/student/home"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Student"]}>
              <StudentHome />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/exams"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Student"]}>
              <StudentExams />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/results"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Student"]}>
              <StudentResults />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/questions"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Student"]}>
              <StudentQuestions />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/proctoring"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Student"]}>
              <StudentProctoring />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/exam/:sessionId"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Student"]}>
              <StudentTakeExam />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/exam/confirmation"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Student"]}>
              <StudentExamConfirmation />
            </RoleRoute>
          </ProtectedRoute>
        }
      />

      {/* Protected Faculty Routes */}
      <Route
        path="/faculty/home"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Faculty"]}>
              <FacultyHome />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/subjects"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Faculty"]}>
              <FacultySubjects />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/questions"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Faculty"]}>
              <FacultyQuestions />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/exams"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Faculty"]}>
              <FacultyExams />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/students"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Faculty"]}>
              <FacultyStudents />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/results"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Faculty"]}>
              <FacultyResults />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/reviews"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Faculty"]}>
              <PendingReviews />
            </RoleRoute>
          </ProtectedRoute>
        }
      />

      {/* Protected Admin Routes */}
      <Route
        path="/admin/home"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Admin"]}>
              <AdminHome />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Admin"]}>
              <AdminUsers />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/faculty"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Admin"]}>
              <AdminFaculty />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Admin"]}>
              <AdminStudents />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/subjects"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Admin"]}>
              <AdminSubjects />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exams"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Admin"]}>
              <AdminExams />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Admin"]}>
              <AdminReports />
            </RoleRoute>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={["Admin"]}>
              <AdminSettings />
            </RoleRoute>
          </ProtectedRoute>
        }
      />

      {/* Fallback routes */}
      <Route path="/student/*" element={<Navigate to="/student/login" replace />} />
      <Route path="/faculty/*" element={<Navigate to="/faculty/login" replace />} />
      <Route path="/admin/*" element={<Navigate to="/admin/login" replace />} />
      
      {/* 404 Route */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
