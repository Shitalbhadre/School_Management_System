import { useState, useEffect } from 'react';
import API from '../../../utils/api';

const STATUS_CLASSES = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700'
};

const PRIORITY_CLASSES = {
  low: 'bg-blue-100 text-blue-700',
  medium: 'bg-orange-100 text-orange-700',
  high: 'bg-red-100 text-red-700'
};

const Notices = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const assignedClasses = user?.teacherDetails?.classSubjects?.map((cs) => cs.className) || [];

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({ classId: '', title: '', content: '', priority: 'medium' });

  useEffect(() => {
    fetchNotices();
  }, []);

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const res = await API.get('/teacher/notices');
      setNotices(res.data.data || []);
    } catch (err) {
      console.error('Failed to load notices:', err);
      setError('Failed to load notices.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.classId || !form.title.trim() || !form.content.trim()) {
      setError('Please select a class and fill in title and content.');
      return;
    }

    setSubmitting(true);
    try {
      await API.post('/teacher/notices', {
        title: form.title.trim(),
        content: form.content.trim(),
        classId: form.classId,
        priority: form.priority
      });
      setSuccess('Notice submitted — it will appear to parents once Admin approves it.');
      setForm({ classId: '', title: '', content: '', priority: 'medium' });
      fetchNotices();
    } catch (err) {
      console.error('Failed to create notice:', err);
      setError(err.response?.data?.message || 'Failed to create notice.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Notices</h1>

      <div className="bg-white rounded-xl shadow p-6 mb-8">
        <h2 className="text-lg font-bold mb-4">Create a Notice</h2>
        <p className="text-xs text-gray-400 mb-4">
          Notices need Admin approval before parents can see them.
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
          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-1">Class</label>
            <select
              value={form.classId}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
              className="w-full sm:w-64 px-3 py-2 border-2 border-gray-200 rounded-lg text-sm"
            >
              <option value="">Select class</option>
              {assignedClasses.map((c) => (
                <option key={c} value={c}>Class {c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-1">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Unit Test Schedule"
              className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-1">Content</label>
            <textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={4}
              placeholder="Write the notice details..."
              className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-600 mb-1">Priority</label>
            <div className="flex gap-2">
              {['low', 'medium', 'high'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setForm({ ...form, priority: p })}
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize border-2 ${
                    form.priority === p
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                      : 'bg-white border-gray-200 text-gray-600'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit for Approval'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-bold mb-4">Your Notices</h2>
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : notices.length === 0 ? (
          <p className="text-gray-500">No notices yet.</p>
        ) : (
          <div className="space-y-3">
            {notices.map((n) => (
              <div key={n._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <p className="font-semibold text-gray-800">{n.title} <span className="text-xs text-gray-400">(Class {n.classId})</span></p>
                  <div className="flex gap-2">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${PRIORITY_CLASSES[n.priority]}`}>
                      {n.priority}
                    </span>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${STATUS_CLASSES[n.status]}`}>
                      {n.status}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-gray-500">{n.content}</p>
                {n.status === 'rejected' && n.adminNote && (
                  <p className="text-xs text-red-600 mt-1">Admin note: {n.adminNote}</p>
                )}
                <p className="text-xs text-gray-400 mt-2">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notices;