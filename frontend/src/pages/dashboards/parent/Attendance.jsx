import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import API from '../../../utils/api';

const DOT_COLOR = {
  present: 'bg-green-500',
  absent: 'bg-red-500',
  medical: 'bg-orange-400',
  leave: 'bg-gray-400'
};

const LABEL = {
  present: 'Present',
  absent: 'Absent',
  medical: 'Medical Leave',
  leave: 'Leave'
};

const ParentAttendance = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const studentId = searchParams.get('studentId');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!studentId) {
      setError('No student selected.');
      setLoading(false);
      return;
    }
    fetchAttendance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const fetchAttendance = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get(`/parent/attendance/${studentId}`);
      setData(res.data.data);
    } catch (err) {
      console.error('Failed to load attendance:', err);
      setError(err.response?.data?.message || 'Failed to load attendance.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-purple-600 text-white p-4 shadow-lg">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold">Attendance</h1>
          <button
            onClick={() => navigate('/parent/dashboard')}
            className="px-4 py-2 bg-purple-700 rounded-lg hover:bg-purple-800 transition text-sm font-semibold"
          >
            ← Back to Dashboard
          </button>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto p-8">
        {loading && (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <p className="text-gray-500">Loading...</p>
          </div>
        )}

        {!loading && error && (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {!loading && !error && data && (
          <>
            <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
              <h2 className="text-2xl font-bold text-gray-800">{data.student.name}</h2>
              <p className="text-gray-500 text-sm mb-4">Class {data.student.class}</p>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <p className="text-xs text-gray-500">Present</p>
                  <p className="text-2xl font-bold text-green-600">{data.student.stats?.totalPresent ?? 0}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <p className="text-xs text-gray-500">Absent</p>
                  <p className="text-2xl font-bold text-red-500">{data.student.stats?.totalAbsent ?? 0}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <p className="text-xs text-gray-500">Attendance %</p>
                  <p className="text-2xl font-bold text-indigo-600">{data.student.stats?.attendancePercentage ?? 0}%</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Last 30 Marked Days</h3>
              {data.history.length === 0 ? (
                <p className="text-gray-500 text-sm">No attendance recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {data.history.map((a) => (
                    <div key={a.date} className="flex items-center justify-between text-sm border-b border-gray-100 pb-2">
                      <span className="text-gray-600">{a.date}</span>
                      <span className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${DOT_COLOR[a.status] || 'bg-gray-300'}`} />
                        <span className="text-gray-700">{a.status ? LABEL[a.status] : 'Not marked'}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ParentAttendance;