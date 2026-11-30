// src/pages/dashboards/teacher/Attendance.jsx
import { useState, useEffect } from 'react';
import API from '../../../utils/api';

const Attendance = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const assignedClasses = user.teacherDetails?.classSubjects?.map((cs) => cs.className) || [];

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState('mark');
  const [attendanceHistory, setAttendanceHistory] = useState([]);

  useEffect(() => {
    if (assignedClasses.length > 0) {
      setSelectedClass(assignedClasses[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedClass) {
      if (viewMode === 'mark') {
        fetchStudents();
      } else {
        fetchAttendanceHistory();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClass, selectedDate, viewMode]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const response = await API.get(`/teacher/students/${selectedClass}`);
      setStudents(response.data.data);

      const attendanceRes = await API.get(`/teacher/attendance/${selectedClass}/${selectedDate}`);
      if (attendanceRes.data.data) {
        const existingAttendance = {};
        attendanceRes.data.data.records.forEach((record) => {
          existingAttendance[record.studentId] = record.status;
        });
        setAttendance(existingAttendance);
      } else {
        const initialAttendance = {};
        response.data.data.forEach((student) => {
          initialAttendance[student._id] = 'present';
        });
        setAttendance(initialAttendance);
      }
    } catch (error) {
      console.error('Failed to fetch students:', error);
      alert(error.response?.data?.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceHistory = async () => {
    setLoading(true);
    try {
      const response = await API.get(`/teacher/attendance-history/${selectedClass}`);
      setAttendanceHistory(response.data.data);
    } catch (error) {
      console.error('Failed to fetch attendance history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAttendanceChange = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleMarkAll = (status) => {
    const newAttendance = {};
    students.forEach((student) => {
      newAttendance[student._id] = status;
    });
    setAttendance(newAttendance);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const attendanceRecords = students.map((student) => ({
        studentId: student._id,
        status: attendance[student._id] || 'present'
      }));

      await API.post('/teacher/attendance', {
        classId: selectedClass,
        date: selectedDate,
        records: attendanceRecords
      });

      alert('Attendance saved successfully!');
    } catch (error) {
      console.error('Failed to save attendance:', error);
      alert(error.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const calculateStats = () => {
    const total = students.length;
    const present = Object.values(attendance).filter((status) => status === 'present').length;
    const absent = total - present;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;
    return { total, present, absent, percentage };
  };

  const stats = calculateStats();

  return (
    <div>
      {/* View Mode Toggle */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <div className="flex gap-4">
          <button
            onClick={() => setViewMode('mark')}
            className={`flex-1 py-3 px-6 rounded-lg font-semibold transition ${
              viewMode === 'mark' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            📝 Mark Attendance
          </button>
          <button
            onClick={() => setViewMode('view')}
            className={`flex-1 py-3 px-6 rounded-lg font-semibold transition ${
              viewMode === 'view' ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            📊 View History
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Select Class</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full p-3 border rounded-lg"
            >
              <option value="">-- Select Class --</option>
              {assignedClasses.map((cls) => (
                <option key={cls} value={cls}>
                  Class {cls}
                </option>
              ))}
            </select>
          </div>

          {viewMode === 'mark' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Select Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full p-3 border rounded-lg"
              />
            </div>
          )}

          {viewMode === 'mark' && students.length > 0 && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Quick Actions</label>
              <div className="flex gap-2">
                <button
                  onClick={() => handleMarkAll('present')}
                  className="flex-1 px-4 py-3 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 font-semibold"
                >
                  ✓ All Present
                </button>
                <button
                  onClick={() => handleMarkAll('absent')}
                  className="flex-1 px-4 py-3 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 font-semibold"
                >
                  ✗ All Absent
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="text-xl text-gray-600">Loading...</div>
        </div>
      ) : (
        <>
          {viewMode === 'mark' ? (
            <>
              {students.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-blue-50 rounded-lg p-4 border-l-4 border-blue-500">
                    <p className="text-sm text-gray-600">Total Students</p>
                    <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4 border-l-4 border-green-500">
                    <p className="text-sm text-gray-600">Present</p>
                    <p className="text-2xl font-bold text-green-600">{stats.present}</p>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4 border-l-4 border-red-500">
                    <p className="text-sm text-gray-600">Absent</p>
                    <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4 border-l-4 border-purple-500">
                    <p className="text-sm text-gray-600">Attendance %</p>
                    <p className="text-2xl font-bold text-purple-600">{stats.percentage}%</p>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="p-6 border-b">
                  <h3 className="text-xl font-bold text-gray-800">Students - Class {selectedClass}</h3>
                  <p className="text-sm text-gray-600">
                    Date:{' '}
                    {new Date(selectedDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>

                {students.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                            Roll No
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                            Student Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                            Parent
                          </th>
                          <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                            Attendance
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {students.map((student) => (
                          <tr key={student._id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 text-sm text-gray-800">{student.rollNumber}</td>
                            <td className="px-6 py-4 text-sm font-medium text-gray-800">{student.name}</td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {student.parents?.[0]?.name || '—'}
                              {student.parents?.[0]?.phone && (
                                <div className="text-xs text-gray-400">{student.parents[0].phone}</div>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex justify-center gap-2">
                                <button
                                  onClick={() => handleAttendanceChange(student._id, 'present')}
                                  className={`px-6 py-2 rounded-lg font-semibold transition ${
                                    attendance[student._id] === 'present'
                                      ? 'bg-green-600 text-white'
                                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                  }`}
                                >
                                  ✓ Present
                                </button>
                                <button
                                  onClick={() => handleAttendanceChange(student._id, 'absent')}
                                  className={`px-6 py-2 rounded-lg font-semibold transition ${
                                    attendance[student._id] === 'absent'
                                      ? 'bg-red-600 text-white'
                                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                  }`}
                                >
                                  ✗ Absent
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-12 text-center">
                    <p className="text-gray-500">No students found in this class</p>
                  </div>
                )}

                {students.length > 0 && (
                  <div className="p-6 border-t bg-gray-50">
                    <button
                      onClick={handleSubmit}
                      disabled={saving}
                      className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold transition disabled:bg-gray-400"
                    >
                      {saving ? 'Saving...' : 'Save Attendance'}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="p-6 border-b">
                <h3 className="text-xl font-bold text-gray-800">Attendance History - Class {selectedClass}</h3>
              </div>

              {attendanceHistory.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                        <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                          Total Students
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                          Present
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                          Absent
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                          Attendance %
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {attendanceHistory.map((record) => {
                        const present = record.records.filter((r) => r.status === 'present').length;
                        const total = record.records.length;
                        const percentage = ((present / total) * 100).toFixed(1);

                        return (
                          <tr key={record._id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 text-sm text-gray-800">
                              {new Date(record.date).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 text-sm text-center text-gray-800">{total}</td>
                            <td className="px-6 py-4 text-sm text-center">
                              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-semibold">
                                {present}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-center">
                              <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full font-semibold">
                                {total - present}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-center">
                              <span
                                className={`px-3 py-1 rounded-full font-semibold ${
                                  percentage >= 75 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                }`}
                              >
                                {percentage}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-12 text-center">
                  <p className="text-gray-500">No attendance history found</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Attendance;