import { useState, useEffect } from 'react';
import API from '../../../utils/api';

const SEVERITY_CLASSES = {
  low: 'bg-blue-100 text-blue-700',
  medium: 'bg-orange-100 text-orange-700',
  high: 'bg-red-100 text-red-700'
};

const STATUS_CLASSES = {
  pending: 'bg-yellow-100 text-yellow-700',
  resolved: 'bg-green-100 text-green-700',
  dismissed: 'bg-gray-100 text-gray-600'
};

const Complaints = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const assignedClasses = user?.teacherDetails?.classSubjects?.map((cs) => cs.className) || [];

  const [students, setStudents] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({ classId: '', studentId: '', subject: '', description: '', severity: 'medium' });

  useEffect(() => {
    fetchStudents();
    fetchComplaints();
  }, []);

  const fetchStudents = async () => {
    try {
      const res = await API.get('/teacher/students');
      setStudents(res.data.data || []);
    } catch (err) {
      console.error('Failed to load students:', err);
    }
  };

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await API.get('/teacher/complaints');
      setComplaints(res.data.data || []);
    } catch (err) {
      console.error('Failed to load complaints:', err);
      setError('Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  };

  const studentsInClass = students.filter((s) => s.class === form.classId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.studentId || !form.subject.trim() || !form.description.trim()) {
      setError('Please select a student and fill in subject and description.');
      return;
    }

    setSubmitting(true);
    try {
      await API.post('/teacher/complaints', {
        studentId: form.studentId,
        subject: form.subject.trim(),
        description: form.description.trim(),
        severity: form.severity
      });
      setSuccess('Complaint raised — visible only to this student\'s parent.');
      setForm({ classId: form.classId, studentId: '', subject: '', description: '', severity: 'medium' });
      fetchComplaints();
    } catch (err) {
      console.error('Failed to raise complaint:', err);
      setError(err.response?.data?.message || 'Failed to raise complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Complaints</h1>

      <div className="bg-white rounded-xl shadow p-6 mb-8">
        <h2 className="text-lg font-bold mb-4">Raise a Complaint</h2>
        <p className="text-xs text-gray-400 mb-4">
          Only the concerned student's parent will be able to see this — no one else.
        </p>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg text-sm">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Class</label>
              <select
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value, studentId: '' })}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm"
              >
                <option value="">Select class</option>
                {assignedClasses.map((c) => (
                  <option key={c} value={c}>Class {c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Student</label>
              <select
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                disabled={!form.classId}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm disabled:bg-gray-100"
              >
                <option value="">Select student</option>
                {studentsInClass.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} (Roll {s.rollNumber})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-1">Subject</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g. Repeated late homework submission"
              className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              placeholder="Describe the issue in detail..."
              className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-1">Severity</label>
            <div className="flex gap-2">
              {['low', 'medium', 'high'].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setForm({ ...form, severity: sev })}
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize border-2 ${
                    form.severity === sev
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                      : 'bg-white border-gray-200 text-gray-600'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Raise Complaint'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-bold mb-4">Your Complaints</h2>
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : complaints.length === 0 ? (
          <p className="text-gray-500">No complaints raised yet.</p>
        ) : (
          <div className="space-y-3">
            {complaints.map((c) => (
              <div key={c._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <p className="font-semibold text-gray-800">
                    {c.studentId?.name} <span className="text-xs text-gray-400">(Class {c.studentId?.class}, Roll {c.studentId?.rollNumber})</span>
                  </p>
                  <div className="flex gap-2">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${SEVERITY_CLASSES[c.severity]}`}>
                      {c.severity}
                    </span>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${STATUS_CLASSES[c.status]}`}>
                      {c.status}
                    </span>
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-700">{c.subject}</p>
                <p className="text-sm text-gray-500 mt-1">{c.description}</p>
                <p className="text-xs text-gray-400 mt-2">{new Date(c.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Complaints;