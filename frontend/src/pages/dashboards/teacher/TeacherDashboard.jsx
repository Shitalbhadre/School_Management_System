import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../../utils/api";

const COLOR_CLASSES = {
  green: 'bg-green-100 text-green-700',
  blue: 'bg-blue-100 text-blue-700',
  orange: 'bg-orange-100 text-orange-700',
  red: 'bg-red-100 text-red-700'
};

const TeacherDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);

  const [marksOverview, setMarksOverview] = useState([]);
  const [marksLoading, setMarksLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchStats();
    fetchMarksOverview();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await API.get("/teacher/dashboard-stats");
      setStats(res.data.data);
    } catch (error) {
      console.log(error);
    }
  };

  const fetchMarksOverview = async () => {
    setMarksLoading(true);
    try {
      const res = await API.get("/teacher/marks/overview");
      setMarksOverview(res.data.data || []);
    } catch (error) {
      console.log(error);
    } finally {
      setMarksLoading(false);
    }
  };

  // Simple client-side search — filters by name (also matches roll number,
  // since typing a roll number to find a student is just as common).
  const filteredStudents = marksOverview.filter((s) => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;
    return (
      s.name.toLowerCase().includes(term) ||
      String(s.rollNumber || '').toLowerCase().includes(term)
    );
  });

  if (!stats) {
    return <h1>Loading...</h1>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-5 mb-8">
        <div className="bg-white p-5 rounded-xl shadow">
          <h2 className="text-gray-500">Students</h2>
          <p className="text-3xl font-bold">{stats.overallStats.totalStudents}</p>
        </div>

        <div className="bg-white p-5 rounded-xl shadow">
          <h2 className="text-gray-500">Present</h2>
          <p className="text-3xl font-bold text-green-600">
            {stats.overallStats.presentToday}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl shadow">
          <h2 className="text-gray-500">Absent</h2>
          <p className="text-3xl font-bold text-red-500">
            {stats.overallStats.absentToday}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl shadow">
          <h2 className="text-gray-500">Attendance %</h2>
          <p className="text-3xl font-bold text-indigo-600">
            {stats.overallStats.attendancePercentage}%
          </p>
        </div>
      </div>

      {/* Classes */}
      <div className="bg-white p-6 rounded-xl shadow mb-8">
        <h2 className="text-xl font-bold mb-1">Assigned Classes</h2>
        <p className="text-sm text-gray-400 mb-4">Tap a class to see its students.</p>

        <div className="flex gap-4 flex-wrap">
          {stats.classWiseData.map((cls) => (
            <button
              key={cls.className}
              onClick={() => navigate(`/teacher/students?class=${cls.className}`)}
              className="bg-indigo-100 text-indigo-700 px-5 py-3 rounded-lg font-semibold text-left hover:bg-indigo-200 hover:scale-[1.02] transition-all cursor-pointer"
            >
              Class {cls.className}
              <div className="text-sm font-normal">{cls.totalStudents} Students</div>
            </button>
          ))}
        </div>
      </div>

      {/* Students & Marks — one searchable table across all assigned classes */}
      <div className="bg-white p-6 rounded-xl shadow">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
          <h2 className="text-xl font-bold">Students & Marks</h2>
          <button
            onClick={() => navigate('/teacher/marks')}
            className="text-sm text-indigo-600 hover:text-indigo-800 font-semibold"
          >
            Go to full Marks entry →
          </button>
        </div>
        <p className="text-sm text-gray-400 mb-4">
          Overall % only counts marks you've Submitted — drafts aren't included yet.
        </p>

        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by student name or roll number..."
          className="w-full sm:w-80 px-4 py-2 border-2 border-gray-200 rounded-lg mb-4 text-sm focus:outline-none focus:border-indigo-400"
        />

        {marksLoading ? (
          <p className="text-gray-500">Loading...</p>
        ) : marksOverview.length === 0 ? (
          <p className="text-gray-500">No students found in your assigned classes.</p>
        ) : filteredStudents.length === 0 ? (
          <p className="text-gray-500">No student matches "{searchTerm}".</p>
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
                {filteredStudents.map((s) => (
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
  );
};

export default TeacherDashboard;