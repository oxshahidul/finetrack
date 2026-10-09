import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import LandingPage from "./pages/auth/LandingPage";
import LoginPage from "./pages/auth/LoginPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";

import TeacherLayout from "./layouts/TeacherLayout";
import StudentLayout from "./layouts/StudentLayout";

import TeacherDashboard from "./pages/teacher/Dashboard";
import StudentsPage from "./pages/teacher/Students";
import StudentDetailPage from "./pages/teacher/StudentDetail";
import AttendancePage from "./pages/teacher/Attendance";
import PenaltiesPage from "./pages/teacher/Penalties";
import PaymentsPage from "./pages/teacher/Payments";
import ReportsPage from "./pages/teacher/Reports";
import LeaderboardPage from "./pages/teacher/Leaderboard";
import AnalyticsPage from "./pages/teacher/Analytics";
import NoticesPage from "./pages/teacher/Notices";
import AuditLogPage from "./pages/teacher/AuditLog";
import SettingsPage from "./pages/teacher/Settings";
import TeacherProfile from "./pages/teacher/Profile";

import StudentDashboard from "./pages/student/Dashboard";
import StudentPenalties from "./pages/student/Penalties";
import StudentPayments from "./pages/student/Payments";
import StudentNotices from "./pages/student/Notices";
import StudentProfile from "./pages/student/Profile";

function Protected({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (role && !role.includes(user.role)) return <Navigate to={user.role === "student" ? "/student" : "/dashboard"} replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Teacher routes */}
      <Route
        path="/"
        element={
          <Protected role={["teacher", "admin"]}>
            <TeacherLayout />
          </Protected>
        }
      >
        <Route path="dashboard" element={<TeacherDashboard />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:id" element={<StudentDetailPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="penalties" element={<PenaltiesPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="notices" element={<NoticesPage />} />
        <Route path="audit" element={<AuditLogPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="profile" element={<TeacherProfile />} />
      </Route>

      {/* Student routes */}
      <Route
        path="/student"
        element={
          <Protected role={["student"]}>
            <StudentLayout />
          </Protected>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="penalties" element={<StudentPenalties />} />
        <Route path="payments" element={<StudentPayments />} />
        <Route path="notices" element={<StudentNotices />} />
        <Route path="profile" element={<StudentProfile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
