import { NavLink } from "react-router-dom";

const TeacherSidebar = () => {

  const menus = [
    {
      name: "Dashboard",
      path: "/teacher/dashboard",
      icon: "🏠"
    },
    {
      name: "Students",
      path: "/teacher/students",
      icon: "👨‍🎓"
    },
    {
      name: "Attendance",
      path: "/teacher/attendance",
      icon: "📊"
    },
    {
      name: "Homework",
      path: "/teacher/homework",
      icon: "📘"
    },
    {
      name: "Marks",
      path: "/teacher/marks",
      icon: "📝"
    },
    {
      name: "Complaints",
      path: "/teacher/complaints",
      icon: "⚠️"
    },
    {
      name: "Notices",
      path: "/teacher/notices",
      icon: "📢"
    }
  ];

  return (
    <div className="w-64 bg-indigo-700 text-white p-5">

      <h1 className="text-2xl font-bold mb-8">
        Teacher Panel
      </h1>

      <div className="space-y-2">

        {menus.map(menu => (

          <NavLink
            key={menu.path}
            to={menu.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                isActive
                  ? "bg-white text-indigo-700"
                  : "hover:bg-indigo-600"
              }`
            }
          >
            <span>{menu.icon}</span>
            <span>{menu.name}</span>
          </NavLink>

        ))}

      </div>

    </div>
  );
};

export default TeacherSidebar;