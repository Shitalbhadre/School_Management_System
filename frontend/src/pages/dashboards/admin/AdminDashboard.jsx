// src/pages/dashboard/AdminDashboard.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../../components/Navbar';
import StatsCard from '../../../components/StatsCard';
import API from '../../../utils/api';

const COLOR_CLASSES = {
  green: 'bg-green-100 text-green-700',
  blue: 'bg-blue-100 text-blue-700',
  orange: 'bg-orange-100 text-orange-700',
  red: 'bg-red-100 text-red-700'
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [stats, setStats] = useState({
    totalTeachers: 0,
    totalParents: 0,
    pendingParents: 0,
    totalStudents: 0,
    verifiedStudents: 0,
    unverifiedStudents: 0
  });
  const [loading, setLoading] = useState(true);

  const [marksOverview, setMarksOverview] = useState([]);
  const [marksLoading, setMarksLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  // Search runs against the server (so it works across the whole school,
  // not just whatever page of students happened to load). A short debounce
  // avoids firing a request on every single keystroke.
  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchMarksOverview(searchTerm);
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchTerm]);

  const fetchStats = async () => {
    try {
      const response = await API.get('/admin/stats');
      setStats(response.data.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMarksOverview = async (search) => {
    setMarksLoading(true);
    try {
      const query = search && search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await API.get(`/admin/marks-overview${query}`);
      setMarksOverview(res.data.data || []);
    } catch (error) {
      console.error('Failed to fetch marks overview:', error);
    } finally {
      setMarksLoading(false);
    }
  };

  const handleManageContent = () => {
    navigate('/admin/manage-content');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar title="Admin Dashboard" user={user} />

      <div className="max-w-7xl mx-auto p-8">
        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <button
              onClick={() => navigate('/admin/pending-parents')}
              className="bg-yellow-500 hover:bg-yellow-600 text-white p-4 rounded-lg font-semibold transition"
            >
              📋 Pending Approvals ({stats.pendingParents})
            </button>
            <button
              onClick={() => navigate('/admin/create-teacher')}
              className="bg-blue-500 hover:bg-blue-600 text-white p-4 rounded-lg font-semibold transition"
            >
              ➕ Create Teacher
            </button>
            <button
              onClick={() => navigate('/admin/teachers')}
              className="bg-green-500 hover:bg-green-600 text-white p-4 rounded-lg font-semibold transition"
            >
              👨‍🏫 Manage Teachers
            </button>
            <button
              onClick={() => navigate('/admin/students')}
              className="bg-purple-500 hover:bg-purple-600 text-white p-4 rounded-lg font-semibold transition"
            >
              👨‍🎓 View Students
            </button>
            <button
              onClick={handleManageContent}
              className="bg-indigo-500 hover:bg-indigo-600 text-white p-4 rounded-lg font-semibold transition"
            >
              🏠 Manage Homepage
            </button>

            <button
            onClick={() => navigate('/admin/notices')}
            className="bg-pink-500 hover:bg-pink-600 text-white p-4 rounded-lg font-semibold transition"
          >
         📢 Notice Manager
          </button>

          </div>
        </div>

        {/* Statistics */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Statistics</h2>
          {loading ? (
            <p className="text-center text-gray-500">Loading...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatsCard
                title="Total Teachers"
                value={stats.totalTeachers}
                icon="👨‍🏫"
                color="blue"
                onClick={() => navigate('/admin/teachers')}
                clickable={true}
              />
              <StatsCard
                title="Total Parents"
                value={stats.totalParents}
                icon="👨‍👩‍👧"
                color="green"
                onClick={() => navigate('/admin/parents')}
                clickable={true}
              />
              <StatsCard
                title="Pending Approvals"
                value={stats.pendingParents}
                icon="⏳"
                color="yellow"
                onClick={() => navigate('/admin/pending-parents')}
                clickable={true}
              />
              <StatsCard
                title="Total Students"
                value={stats.totalStudents}
                icon="👨‍🎓"
                color="purple"
                onClick={() => navigate('/admin/students')}
                clickable={true}
              />
              <StatsCard
                title="Verified Students"
                value={stats.verifiedStudents}
                icon="✅"
                color="green"
                onClick={() => navigate('/admin/students?filter=verified')}
                clickable={true}
              />
              <StatsCard
                title="Unverified Students"
                value={stats.unverifiedStudents}
                icon="❌"
                color="red"
                onClick={() => navigate('/admin/students?filter=unverified')}
                clickable={true}
              />
            </div>
          )}
        </div>

        {/* Students & Marks — searchable, school-wide */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-1">Students & Marks</h2>
          <p className="text-sm text-gray-400 mb-4">
            Overall % only counts marks a teacher has Submitted — drafts aren't included yet.
          </p>

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by student name..."
            className="w-full sm:w-80 px-4 py-2 border-2 border-gray-200 rounded-lg mb-4 text-sm focus:outline-none focus:border-indigo-400"
          />

          {marksLoading ? (
            <p className="text-gray-500">Loading...</p>
          ) : marksOverview.length === 0 ? (
            <p className="text-gray-500">
              {searchTerm ? `No student matches "${searchTerm}".` : 'No students found.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-200">
                    <th className="py-2 pr-3">Roll</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Class</th>
                    <th className="py-2 pr-3">Overall %</th>
                    <th className="py-2 pr-3">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {marksOverview.map((s) => (
                    <tr key={s.studentId} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-2 pr-3">{s.rollNumber}</td>
                      <td className="py-2 pr-3 font-medium text-gray-800">{s.name}</td>
                      <td className="py-2 pr-3">{s.class}</td>
                      <td className="py-2 pr-3">
                        {s.percentage === null ? (
                          <span className="text-xs text-gray-400">No marks yet</span>
                        ) : (
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${COLOR_CLASSES[s.colorBand]}`}>
                            {s.percentage}%
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3">{s.grade || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;