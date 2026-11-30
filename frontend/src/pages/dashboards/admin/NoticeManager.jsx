import { useState, useEffect } from 'react';
import API from '../../../utils/api';
import { useNavigate } from 'react-router-dom';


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

const FILTERS = ['all', 'pending', 'approved', 'rejected'];


const NoticeManager = () => {

  const navigate = useNavigate();
  const [notices, setNotices] = useState([]);

  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', content: '', priority: 'medium', classId: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  const [reviewingId, setReviewingId] = useState(null); // notice being rejected (needs a note)
  const [rejectNote, setRejectNote] = useState('');
  const [actingId, setActingId] = useState(null); // any id currently mid-approve/reject/delete

  useEffect(() => {
    fetchNotices();
  }, [filter]);

  const fetchNotices = async () => {
    setLoading(true);
    setError('');
    try {
      const query = filter !== 'all' ? `?status=${filter}` : '';
      const res = await API.get(`/admin/notices${query}`);
      setNotices(res.data.data || []);
    } catch (err) {
      console.error('Failed to load notices:', err);
      setError('Failed to load notices.');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (n) => {
    setEditingId(n._id);
    setEditForm({ title: n.title, content: n.content, priority: n.priority, classId: n.classId });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = async (id) => {
    setSavingEdit(true);
    try {
      await API.put(`/admin/notices/${id}`, editForm);
      setEditingId(null);
      fetchNotices();
    } catch (err) {
      console.error('Failed to update notice:', err);
      alert(err.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const approve = async (id) => {
    setActingId(id);
    try {
      await API.put(`/admin/notices/${id}/review`, { status: 'approved' });
      fetchNotices();
    } catch (err) {
      console.error('Failed to approve notice:', err);
      alert(err.response?.data?.message || 'Failed to approve.');
    } finally {
      setActingId(null);
    }
  };

  const openReject = (id) => {
    setReviewingId(id);
    setRejectNote('');
  };

  const confirmReject = async () => {
    setActingId(reviewingId);
    try {
      await API.put(`/admin/notices/${reviewingId}/review`, { status: 'rejected', adminNote: rejectNote });
      setReviewingId(null);
      fetchNotices();
    } catch (err) {
      console.error('Failed to reject notice:', err);
      alert(err.response?.data?.message || 'Failed to reject.');
    } finally {
      setActingId(null);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this notice permanently?')) return;
    setActingId(id);
    try {
      await API.delete(`/admin/notices/${id}`);
      fetchNotices();
    } catch (err) {
      console.error('Failed to delete notice:', err);
      alert(err.response?.data?.message || 'Failed to delete.');
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="p-8">
         <div className="mb-4">
      <button
        onClick={() => navigate('/admin/dashboard')}
        className="text-indigo-600 hover:text-indigo-800 font-semibold"
      >
        ← Back to Dashboard
      </button>
    </div>
      <h1 className="text-2xl font-bold mb-6">Notice Manager</h1>

      <div className="flex gap-2 mb-6">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize ${
              filter === f ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow p-6">
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : notices.length === 0 ? (
          <p className="text-gray-500">No notices in this filter.</p>
        ) : (
          <div className="space-y-4">
            {notices.map((n) => (
              <div key={n._id} className="border border-gray-200 rounded-lg p-4">
                {editingId === n._id ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm font-semibold"
                    />
                    <textarea
                      value={editForm.content}
                      onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                      rows={3}
                      className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm"
                    />
                    <div className="flex flex-wrap gap-3 items-center">
                      <input
                        type="text"
                        value={editForm.classId}
                        onChange={(e) => setEditForm({ ...editForm, classId: e.target.value })}
                        placeholder="Class"
                        className="w-28 px-3 py-1.5 border-2 border-gray-200 rounded-lg text-sm"
                      />
                      <div className="flex gap-2">
                        {['low', 'medium', 'high'].map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setEditForm({ ...editForm, priority: p })}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize border-2 ${
                              editForm.priority === p
                                ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                                : 'bg-white border-gray-200 text-gray-600'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveEdit(n._id)}
                        disabled={savingEdit}
                        className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {savingEdit ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="px-4 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <p className="font-semibold text-gray-800">
                        {n.title} <span className="text-xs text-gray-400">(Class {n.classId})</span>
                      </p>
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
                    <p className="text-xs text-gray-400 mt-1">
                      By {n.teacherId?.name || 'Unknown'} • {new Date(n.createdAt).toLocaleString()}
                    </p>
                    {n.status !== 'pending' && n.reviewedBy && (
                      <p className="text-xs text-gray-400">
                        Reviewed by {n.reviewedBy?.name} on {new Date(n.reviewedAt).toLocaleString()}
                      </p>
                    )}
                    {n.status === 'rejected' && n.adminNote && (
                      <p className="text-xs text-red-600 mt-1">Reason: {n.adminNote}</p>
                    )}

                    <div className="flex flex-wrap gap-2 mt-3">
                      <button
                        onClick={() => startEdit(n)}
                        className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-200"
                      >
                        Edit
                      </button>
                      {n.status !== 'approved' && (
                        <button
                          onClick={() => approve(n._id)}
                          disabled={actingId === n._id}
                          className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 disabled:opacity-50"
                        >
                          Approve
                        </button>
                      )}
                      {n.status !== 'rejected' && (
                        <button
                          onClick={() => openReject(n._id)}
                          disabled={actingId === n._id}
                          className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-semibold hover:bg-red-200 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        onClick={() => remove(n._id)}
                        disabled={actingId === n._id}
                        className="px-3 py-1.5 bg-gray-100 text-gray-500 rounded-lg text-xs font-semibold hover:bg-gray-200 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {reviewingId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-md w-full">
            <h2 className="text-lg font-bold mb-3">Reject Notice</h2>
            <label className="block text-sm font-semibold text-gray-600 mb-1">Reason (optional, shown to the teacher)</label>
            <textarea
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              rows={3}
              placeholder="e.g. Please rephrase, or check the date"
              className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm mb-4"
            />
            <div className="flex gap-2">
              <button
                onClick={confirmReject}
                disabled={actingId === reviewingId}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {actingId === reviewingId ? 'Rejecting...' : 'Confirm Reject'}
              </button>
              <button
                onClick={() => setReviewingId(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NoticeManager;