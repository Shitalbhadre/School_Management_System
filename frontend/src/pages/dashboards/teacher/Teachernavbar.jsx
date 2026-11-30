// src/components/teacher/TeacherNavbar.jsx
import { useLocation, useNavigate } from "react-router-dom";

const pageTitles = {
  "/teacher/dashboard": "Dashboard",
  "/teacher/students": "My Students",
  "/teacher/attendance": "Attendance",
  "/teacher/homework": "Homework",
  "/teacher/marks": "Marks",
  "/teacher/complaints": "Complaints",
  "/teacher/notices": "Notices",
};

const TeacherNavbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const title = pageTitles[location.pathname] || "Teacher Portal";

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <header className="bg-indigo-600 text-white px-8 py-5 shadow-sm flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <p className="text-sm text-indigo-100">Welcome, {user.name || "Teacher"}</p>
      </div>

      <button
        onClick={handleLogout}
        className="px-5 py-2.5 bg-indigo-700 hover:bg-indigo-800 rounded-lg font-semibold text-sm transition"
      >
        Logout
      </button>
    </header>
  );
};

export default TeacherNavbar;