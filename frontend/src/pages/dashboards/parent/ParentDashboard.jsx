// src/pages/dashboards/parent/ParentDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../../utils/api';

const API_ORIGIN = (API.defaults.baseURL || '').replace(/\/api\/?$/, '');

const ParentDashboard = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingKey, setUploadingKey] = useState(null);

  const [complaints, setComplaints] = useState([]);
  const [notices, setNotices] = useState([]);

  useEffect(() => {
    fetchDashboard();
    fetchComplaints();
    fetchNotices();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await API.get('/parent/dashboard');
      setChildren(res.data.data.children || []);
    } catch (error) {
      console.error('Failed to fetch parent dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchComplaints = async () => {
    try {
      const res = await API.get('/parent/complaints');
      setComplaints(res.data.data || []);
    } catch (error) {
      console.error('Failed to fetch complaints:', error);
    }
  };

  const fetchNotices = async () => {
    try {
      const res = await API.get('/parent/notices');
      setNotices(res.data.data || []);
    } catch (error) {
      console.error('Failed to fetch notices:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const attendanceColor = (pct) => {
    if (pct >= 75) return 'text-green-700 bg-green-50 border-green-200';
    if (pct >= 50) return 'text-yellow-700 bg-yellow-50 border-yellow-200';
    return 'text-red-700 bg-red-50 border-red-200';
  };

  const isOverdue = (dueDate) => new Date(dueDate) < new Date(new Date().toDateString());

  const submissionBadge = (status) => {
    if (status === 'approved') return 'bg-green-100 text-green-700';
    if (status === 'rejected') return 'bg-red-100 text-red-700';
    return 'bg-yellow-100 text-yellow-700';
  };

  const severityBadge = (severity) => {
    if (severity === 'high') return 'bg-red-100 text-red-700';
    if (severity === 'medium') return 'bg-orange-100 text-orange-700';
    return 'bg-blue-100 text-blue-700';
  };

  const priorityBadge = (priority) => {
    if (priority === 'high') return 'bg-red-100 text-red-700';
    if (priority === 'medium') return 'bg-orange-100 text-orange-700';
    return 'bg-blue-100 text-blue-700';
  };

  const handleFileSelect = async (studentId, homeworkId, file) => {
    if (!file) return;
    const key = `${studentId}_${homeworkId}`;
    setUploadingKey(key);

    const formData = new FormData();
    formData.append('photo', file);
    formData.append('studentId', studentId);

    try {
      await API.post(`/parent/homework/${homeworkId}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      fetchDashboard();
    } catch (error) {
      console.error('Failed to submit homework:', error);
      alert(error.response?.data?.message || 'Failed to upload. Please try again.');
    } finally {
      setUploadingKey(null);
    }
  };

  const initials = (name = '') =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join('');

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-purple-600 text-white p-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold">Parent Dashboard</h1>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-purple-700 rounded-lg hover:bg-purple-800 transition"
          >
            Logout
          </button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto p-8">
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <h2 className="text-3xl font-bold text-gray-800 mb-1">
            Welcome, {user.name || 'Parent'}!
          </h2>
          <p className="text-gray-600">
            Role: <span className="font-semibold text-purple-600">Parent</span>
          </p>
        </div>

        {loading && (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <p className="text-gray-500">Loading...</p>
          </div>
        )}

        {!loading && children.length === 0 && (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <p className="text-gray-500">No students linked to your account yet.</p>
          </div>
        )}

        {!loading && children.length > 0 && children.map((student) => {
          const pct = student.stats?.attendancePercentage ?? 0;
          const pendingCount = (student.homework || []).filter((hw) => !hw.submission).length;
          const childComplaints = complaints.filter((c) => c.studentId?._id === student._id);

          return (
            <section key={student._id} className="mb-8 bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center text-white font-bold text-xl shrink-0">
                    {initials(student.name) || '?'}
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-xl leading-tight">
                      {student.name}
                    </h3>
                    <p className="text-purple-100 text-sm">
                      Class {student.class}
                      {student.rollNumber ? ` • Roll No. ${student.rollNumber}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1.5 rounded-lg text-sm font-semibold border ${attendanceColor(pct)}`}>
                    {pct}% attendance
                  </span>
                  {pendingCount > 0 && (
                    <span className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-white/20 text-white border border-white/30">
                      {pendingCount} homework pending
                    </span>
                  )}
                  {childComplaints.length > 0 && (
                    <span className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-red-500/80 text-white border border-red-300/50">
                      {childComplaints.length} complaint{childComplaints.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6">
                <p className="text-xs text-gray-500 mb-4">
                  Present: {student.stats?.totalPresent ?? 0} • Absent: {student.stats?.totalAbsent ?? 0}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <button
                    onClick={() => navigate(`/parent/marks?studentId=${student._id}`)}
                    className="bg-orange-50 p-5 rounded-lg text-left hover:bg-orange-100 transition"
                  >
                    <h4 className="font-semibold text-orange-900 mb-1">Marks</h4>
                    <p className="text-orange-700 text-sm">View {student.name.split(' ')[0]}'s results →</p>
                  </button>
                  <button
                    onClick={() => navigate(`/parent/attendance?studentId=${student._id}`)}
                    className="bg-blue-50 p-5 rounded-lg text-left hover:bg-blue-100 transition"
                  >
                    <h4 className="font-semibold text-blue-900 mb-1">Attendance</h4>
                    <p className="text-blue-700 text-sm">View day-by-day history →</p>
                  </button>
                  <div className="bg-green-50 p-5 rounded-lg">
                    <h4 className="font-semibold text-green-900 mb-1">Homework</h4>
                    <p className="text-green-700 text-sm">Upload photos below</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <h5 className="font-semibold text-gray-700 text-sm mb-3">
                    Homework ({student.homework?.length || 0})
                  </h5>

                  {(!student.homework || student.homework.length === 0) && (
                    <p className="text-xs text-gray-500">No homework assigned yet</p>
                  )}

                  {student.homework && student.homework.length > 0 && (
                    <div className="space-y-2">
                      {student.homework.map((hw) => {
                        const key = `${student._id}_${hw._id}`;
                        const submission = hw.submission;
                        return (
                          <div key={hw._id} className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <p className="text-xs font-semibold text-indigo-600 uppercase">{hw.subject}</p>
                                <p className="text-sm font-medium text-gray-800">{hw.title}</p>
                                <p className="text-xs text-gray-500 mt-0.5">{hw.description}</p>
                              </div>
                              <span className={`text-xs font-semibold px-2 py-1 rounded-full shrink-0 ml-2 ${
                                isOverdue(hw.dueDate) ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                              }`}>
                                Due {new Date(hw.dueDate).toLocaleDateString()}
                              </span>
                            </div>

                            <div className="mt-2 pt-2 border-t border-gray-200 flex items-center justify-between gap-3">
                              {submission && (
                                <div className="flex items-center gap-2">
                                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${submissionBadge(submission.status)}`}>
                                    {submission.status === 'pending' ? 'Pending Review' : submission.status === 'approved' ? 'Approved ✓' : 'Rejected ✗'}
                                  </span>
                                  <a
                                    href={`${API_ORIGIN}${submission.photoUrl}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-indigo-600 underline"
                                  >
                                    View photo
                                  </a>
                                </div>
                              )}
                              {!submission && (
                                <span className="text-xs text-gray-400">Not submitted yet</span>
                              )}

                              <label className="text-xs font-semibold text-indigo-600 cursor-pointer hover:text-indigo-800">
                                {uploadingKey === key ? 'Uploading...' : submission ? 'Re-upload' : 'Upload Photo'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  disabled={uploadingKey === key}
                                  onChange={(e) => handleFileSelect(student._id, hw._id, e.target.files[0])}
                                />
                              </label>
                            </div>

                            {submission?.status === 'rejected' && submission?.teacherRemark && (
                              <p className="text-xs text-red-600 mt-1">
                                Teacher note: {submission.teacherRemark}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-gray-200">
                  <h5 className="font-semibold text-gray-700 text-sm mb-3">
                    Complaints ({childComplaints.length})
                  </h5>

                  {childComplaints.length === 0 && (
                    <p className="text-xs text-gray-500">No complaints</p>
                  )}

                  {childComplaints.length > 0 && (
                    <div className="space-y-2">
                      {childComplaints.map((c) => (
                        <div key={c._id} className="bg-red-50 rounded-lg p-3 border border-red-100">
                          <div className="flex justify-between items-start mb-1">
                            <p className="text-sm font-medium text-gray-800">{c.subject}</p>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize shrink-0 ml-2 ${severityBadge(c.severity)}`}>
                              {c.severity}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600">{c.description}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            From {c.teacherId?.name || 'Teacher'} • {new Date(c.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}

        {notices.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mt-8">
            <h3 className="font-bold text-gray-800 text-lg mb-4">📢 Notices</h3>
            <div className="space-y-3">
              {notices.map((n) => (
                <div key={n._id} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                  <div className="flex justify-between items-start mb-1">
                    <p className="font-semibold text-gray-800">{n.title}</p>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize shrink-0 ml-2 ${priorityBadge(n.priority)}`}>
                      {n.priority}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{n.content}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Class {n.classId} • {new Date(n.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ParentDashboard;