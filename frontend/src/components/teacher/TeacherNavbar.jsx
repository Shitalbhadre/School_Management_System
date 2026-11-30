import { useNavigate } from "react-router-dom";

const TeacherNavbar = () => {

  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem("user")
  );

  const logout = () => {

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  };

  return (
    <div className="bg-white shadow px-6 py-4 flex justify-between items-center">

      <div>
        <h2 className="text-xl font-bold">
          Welcome, {user?.name}
        </h2>

        <p className="text-sm text-gray-500">
          {user?.teacherDetails?.subject}
        </p>
      </div>

      <button
        onClick={logout}
        className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
      >
        Logout
      </button>

    </div>
  );
};

export default TeacherNavbar;