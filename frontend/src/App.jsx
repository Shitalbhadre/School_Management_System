// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';

// Auth Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

// Public Pages
import HomePage from './pages/public/HomePage';

// Dashboard Pages
import AdminDashboard from './pages/dashboards/admin/AdminDashboard';
import TeacherDashboard from './pages/dashboards/teacher/TeacherDashboard';
import TeacherLayout from './pages/dashboards/teacher/TeacherLayout'; // ✅ added
import ParentDashboard from './pages/dashboards/parent/ParentDashboard';

// Admin Pages
import PendingParents from './pages/dashboards/admin/PendingParents';
import CreateTeacher from './pages/dashboards/admin/CreateTeacher';
import ManageTeachers from './pages/dashboards/admin/ManageTeachers';
import ManageStudents from './pages/dashboards/admin/ManageStudents';
import ManageParents from './pages/dashboards/admin/ManageParents';
import ManageContent from './pages/dashboards/admin/ManageContent';
import NoticeManager from './pages/dashboards/admin/NoticeManager';
// Teacher Pages
import Attendance from './pages/dashboards/teacher/Attendance';
import TeacherStudents from './pages/dashboards/teacher/TeacherStudents';
import Homework from './pages/dashboards/teacher/Homework';
import Marks from './pages/dashboards/teacher/Marks';
import Complaints from './pages/dashboards/teacher/Complaints';
import Notices from './pages/dashboards/teacher/Notices';
import StudentProfile from './pages/dashboards/teacher/StudentProfile';

//Parent Pages
import ParentMarks from './pages/dashboards/parent/Marks';
import ParentAttendance from './pages/dashboards/parent/Attendance';
function App() {

  return (
    <BrowserRouter>
      <Routes>

        {/* ================= PUBLIC ROUTES ================= */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route
          path="/reset-password/:resettoken"
          element={<ResetPassword />}
        />

        {/* ================= ADMIN ROUTES ================= */}

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/pending-parents"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <PendingParents />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/create-teacher"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <CreateTeacher />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/teachers"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageTeachers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/students"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageStudents />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/parents"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageParents />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/manage-content"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageContent />
            </ProtectedRoute>
          }
        />

        <Route path="/admin/notices" element={<NoticeManager />} />


        {/* ================= TEACHER ROUTES ================= */}
        {/* ✅ FIXED: TeacherLayout is now the PARENT route, rendering the
            sidebar + navbar once, with each page nested inside it via
            <Outlet />. Before, every teacher page rendered standalone
            with no layout at all — that's why nothing looked different. */}

        <Route
          path="/teacher"
          element={
            <ProtectedRoute allowedRoles={['teacher']}>
              <TeacherLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<TeacherDashboard />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="students" element={<TeacherStudents />} />
          <Route path="homework" element={<Homework />} />
          <Route path="marks" element={<Marks />} />
          <Route path="complaints" element={<Complaints />} />
          <Route path="notices" element={<Notices />} />
          <Route path="/teacher/students/:studentId/profile" element={<StudentProfile />} />
        </Route>

        {/* ================= PARENT ROUTES ================= */}

        <Route
          path="/parent/dashboard"
          element={
            <ProtectedRoute allowedRoles={['parent']}>
              <ParentDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/parent/marks"
          element={
            <ProtectedRoute allowedRoles={['parent']}>
              <ParentMarks />
            </ProtectedRoute>
          }
        />

        <Route
          path="/parent/attendance"
          element={
            <ProtectedRoute allowedRoles={['parent']}>
              <ParentAttendance />
            </ProtectedRoute>
          }
        />


        {/* ================= 404 ROUTE ================= */}

        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;