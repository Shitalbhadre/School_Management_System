// src/pages/dashboards/teacher/Homework.jsx
import { useState, useEffect } from 'react';
import API from '../../../utils/api';

const API_ORIGIN = (API.defaults.baseURL || '').replace(/\/api\/?$/, '');

const Homework = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const assignedClasses =
    user?.teacherDetails?.classSubjects?.map((cs) => cs.className) || [];

  const [selectedClass, setSelectedClass] = useState(assignedClasses[0] || '');
  const [homeworkList, setHomeworkList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null); // homework _id being edited, or null = creating new
  const [error, setError] = useState('');

  const emptyForm = { subject: '', title: '', description: '', dueDate: '' };
  const [form, setForm] = useState(emptyForm);

  // Submissions review panel state
  const [viewingSubmissionsFor, setViewingSubmissionsFor] = useState(null); // homework object, or null
  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);

  // Subjects available for the selected class (from this teacher's assignment)
  const subjectsForClass =
    user?.teacherDetails?.classSubjects?.find((cs) => cs.className === selectedClass)
      ?.subjects || [];

  useEffect(() => {
    if (selectedClass) fetchHomework(selectedClass);
  }, [selectedClass]);

  const fetchHomework = async (classId) => {
    setLoading(true);
    try {
      const res = await API.get(`/teacher/homework/${classId}`);
      setHomeworkList(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch homework:', err);
      setError('Failed to load homework for this class.');
    } finally {
      setLoading(false);
    }
  };

  const handleFormChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.subject || !form.title || !form.description || !form.dueDate) {
      setError('Please fill in all fields.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await API.put(`/teacher/homework/${editingId}`, form);
      } else {
        await API.post('/teacher/homework', { classId: selectedClass, ...form });
      }
      resetForm();
      fetchHomework(selectedClass);
    } catch (err) {
      console.error('Failed to save homework:', err);
      setError(err.response?.data?.message || 'Failed to save homework.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (hw) => {
    setEditingId(hw._id);
    setForm({
      subject: hw.subject,
      title: hw.title,
      description: hw.description,
      dueDate: hw.dueDate ? hw.dueDate.split('T')[0] : ''
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this homework entry?')) return;
    try {
      await API.delete(`/teacher/homework/${id}`);
      fetchHomework(selectedClass);
    } catch (err) {
      console.error('Failed to delete homework:', err);
      alert('Failed to delete homework.');
    }
  };

  const openSubmissions = async (hw) => {
    setViewingSubmissionsFor(hw);
    setSubmissionsLoading(true);
    try {
      const res = await API.get(`/teacher/homework/${hw._id}/submissions`);
      setSubmissions(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch submissions:', err);
      alert('Failed to load submissions.');
    } finally {
      setSubmissionsLoading(false);
    }
  };

  const handleReview = async (submissionId, status) => {
    let remark = '';
    if (status === 'rejected') {
      remark = window.prompt('Optional note for the parent (why it was rejected):', '') || '';
    }
    try {
      await API.put(`/teacher/submissions/${submissionId}/review`, { status, remark });
      openSubmissions(viewingSubmissionsFor); // refresh the list
    } catch (err) {
      console.error('Failed to review submission:', err);
      alert('Failed to update submission.');
    }
  };

  if (assignedClasses.length === 0) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-2">Homework</h1>
        <p className="text-gray-500">You have no assigned classes yet.</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Homework</h1>

      {/* Class selector */}
      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-600 mb-2">Class</label>
        <select
          value={selectedClass}
          onChange={(e) => { setSelectedClass(e.target.value); resetForm(); }}
          className="px-4 py-2 border-2 border-gray-200 rounded-lg"
        >
          {assignedClasses.map((c) => (
            <option key={c} value={c}>Class {c}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Create / Edit form */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-bold mb-4">
            {editingId ? 'Edit Homework' : `Assign New Homework — Class ${selectedClass}`}
          </h2>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Subject</label>
              <select
                name="subject"
                value={form.subject}
                onChange={handleFormChange}
                className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg"
              >
                <option value="">Select Subject</option>
                {subjectsForClass.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Title</label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleFormChange}
                placeholder="e.g. Chapter 2 Exercises"
                className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleFormChange}
                placeholder="Details of the homework..."
                rows={3}
                className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Due Date</label>
              <input
                type="date"
                name="dueDate"
                value={form.dueDate}
                onChange={handleFormChange}
                className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : editingId ? 'Update Homework' : 'Assign Homework'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2.5 border-2 border-gray-200 rounded-lg font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Homework list */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-bold mb-4">Class {selectedClass} — Homework List</h2>

          {loading ? (
            <p className="text-gray-500">Loading...</p>
          ) : homeworkList.length === 0 ? (
            <p className="text-gray-500">No homework assigned yet for this class.</p>
          ) : (
            <div className="space-y-3">
              {homeworkList.map((hw) => (
                <div key={hw._id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-semibold text-indigo-600 uppercase">{hw.subject}</p>
                      <h3 className="font-semibold text-gray-800">{hw.title}</h3>
                      <p className="text-sm text-gray-600 mt-1">{hw.description}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        Due: {new Date(hw.dueDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0 ml-4">
                      <button
                        onClick={() => openSubmissions(hw)}
                        className="px-3 py-1 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100"
                      >
                        Submissions
                      </button>
                      <button
                        onClick={() => handleEdit(hw)}
                        className="px-3 py-1 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(hw._id)}
                        className="px-3 py-1 text-sm bg-red-50 text-red-700 rounded-lg hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Submissions review panel */}
      {viewingSubmissionsFor && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-lg font-bold">{viewingSubmissionsFor.title}</h2>
                <p className="text-sm text-gray-500">{viewingSubmissionsFor.subject} • Class {selectedClass}</p>
              </div>
              <button
                onClick={() => setViewingSubmissionsFor(null)}
                className="text-gray-400 hover:text-gray-600 text-xl leading-none"
              >
                ×
              </button>
            </div>

            {submissionsLoading ? (
              <p className="text-gray-500">Loading submissions...</p>
            ) : submissions.length === 0 ? (
              <p className="text-gray-500">No submissions yet.</p>
            ) : (
              <div className="space-y-3">
                {submissions.map((sub) => (
                  <div key={sub._id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <p className="font-semibold text-gray-800">
                          {sub.studentId?.name} <span className="text-xs text-gray-400">(Roll {sub.studentId?.rollNumber})</span>
                        </p>
                        <p className="text-xs text-gray-500">
                          Submitted by {sub.submittedBy?.name} • {new Date(sub.submittedAt).toLocaleString()}
                        </p>
                        <a
                          href={`${API_ORIGIN}${sub.photoUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-indigo-600 underline mt-1 inline-block"
                        >
                          View submitted photo
                        </a>
                        {sub.teacherRemark && (
                          <p className="text-xs text-red-600 mt-1">Note: {sub.teacherRemark}</p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                          sub.status === 'approved' ? 'bg-green-100 text-green-700' :
                          sub.status === 'rejected' ? 'bg-red-100 text-red-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {sub.status}
                        </span>
                        {sub.status === 'pending' && (
                          <div className="flex gap-2 mt-2">
                            <button
                              onClick={() => handleReview(sub._id, 'approved')}
                              className="px-3 py-1 text-xs bg-green-500 text-white rounded-lg hover:bg-green-600"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReview(sub._id, 'rejected')}
                              className="px-3 py-1 text-xs bg-red-500 text-white rounded-lg hover:bg-red-600"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Homework;