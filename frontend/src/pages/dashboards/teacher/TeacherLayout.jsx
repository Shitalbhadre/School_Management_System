import { Outlet } from "react-router-dom";
import TeacherSidebar from "../../../components/teacher/TeacherSidebar";
import TeacherNavbar from "../../../components/teacher/TeacherNavbar";

const TeacherLayout = () => {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <TeacherSidebar />

      <div className="flex-1 flex flex-col">
        <TeacherNavbar />

        <div className="p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default TeacherLayout;