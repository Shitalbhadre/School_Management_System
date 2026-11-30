// src/components/teacher/TeacherSidebar.jsx
import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/teacher/dashboard", label: "Dashboard", icon: "🏠" },
  { to: "/teacher/students", label: "My Students", icon: "👨‍🎓" },
  { to: "/teacher/attendance", label: "Attendance", icon: "📊" },
  { to: "/teacher/homework", label: "Homework", icon: "📘" },
  { to: "/teacher/marks", label: "Marks", icon: "📝" },
  { to: "/teacher/complaints", label: "Complaints", icon: "⚠️" },
  { to: "/teacher/notices", label: "Notices", icon: "📢" },
];

const TeacherSidebar = () => {
  return (
    <aside className="w-64 min-h-screen bg-white border-r border-gray-200 flex flex-col">
      {/* Brand */}
      <div className="px-6 py-6 border-b border-gray-100">
        <div className="text-2xl">💡</div>
        <h2 className="text-lg font-extrabold text-gray-800 mt-1 leading-tight">
          Godamgaon Vidya Vahini
        </h2>
        <p className="text-xs text-gray-400 mt-0.5">Teacher Portal</p>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition ${
                isActive
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-gray-600 hover:bg-indigo-50 hover:text-indigo-700"
              }`
            }
          >
            <span className="text-lg">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="px-6 py-4 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">Godamgaon Vidya Vahini 💡</p>
      </div>
    </aside>
  );
};

export default TeacherSidebar;