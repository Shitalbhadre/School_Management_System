// src/components/Navbar.jsx
import { useNavigate } from 'react-router-dom';

const Navbar = ({ title, user }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <nav className="bg-indigo-600 text-white p-4 shadow-lg">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {user && (
            <p className="text-sm text-indigo-200">Welcome, {user.name}</p>
          )}
        </div>
        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-indigo-700 rounded-lg hover:bg-indigo-800 transition"
        >
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;