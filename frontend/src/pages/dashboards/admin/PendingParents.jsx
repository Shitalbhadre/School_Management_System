// src/pages/dashboard/PendingParents.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../../components/Navbar';
import API from '../../../utils/api';

const PendingParents = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rollNumbers, setRollNumbers] = useState({}); // { registrationId: "typed roll number" }
  const [actioningId, setActioningId] = useState(null); // disables buttons on the row being approved/rejected

  useEffect(() => {
    fetchPendingRegistrations();
  }, []);

  const fetchPendingRegistrations = async () => {
    try {
      const response = await API.get('/admin/registrations/pending');
      setRegistrations(response.data.data);
    } catch (error) {
      console.error('Failed to fetch pending registrations:', error);
      alert('Failed to load pending registrations');
    } finally {
      setLoading(false);
    }
  };

  const handleRollNumberChange = (registrationId, value) => {
    setRollNumbers((prev) => ({ ...prev, [registrationId]: value }));
  };

  const handleApprove = async (registration) => {
    const rollNumber = (rollNumbers[registration._id] || '').trim();

    if (!rollNumber) {
      alert('Please enter a roll number before approving.');
      return;
    }

    if (!window.confirm(
      `Approve ${registration.studentName} (Class ${registration.class}) with Roll No. "${rollNumber}"?`
    )) return;

    setActioningId(registration._id);
    try {
      await API.put(`/admin/registrations/${registration._id}/approve`, { rollNumber });
      alert('Registration approved! Student created and parent notified.');
      // Remove from local list immediately
      setRegistrations((prev) => prev.filter((r) => r._id !== registration._id));
    } catch (error) {
      console.error('Failed to approve registration:', error);
      alert(error.response?.data?.message || 'Failed to approve registration');
    } finally {
      setActioningId(null);
    }
  };

  const handleReject = async (registration) => {
    const reason = window.prompt(
      `Reject registration for ${registration.studentName}? Enter a reason (optional):`,
      ''
    );
    if (reason === null) return; // user clicked Cancel on the prompt

    setActioningId(registration._id);
    try {
      await API.put(`/admin/registrations/${registration._id}/reject`, { reason });
      alert('Registration rejected.');
      setRegistrations((prev) => prev.filter((r) => r._id !== registration._id));
    } catch (error) {
      console.error('Failed to reject registration:', error);
      alert(error.response?.data?.message || 'Failed to reject registration');
    } finally {
      setActioningId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar title="Pending Parent Registrations" user={user} />

      <div className="max-w-7xl mx-auto p-8">
        <div className="mb-4">
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="text-indigo-600 hover:text-indigo-800 font-semibold"
          >
            ← Back to Dashboard
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            Pending Registrations ({registrations.length})
          </h2>

          {loading ? (
            <p className="text-center text-gray-500">Loading...</p>
          ) : registrations.length === 0 ? (
            <p className="text-center text-gray-500">No pending registrations</p>
          ) : (
            <div className="space-y-4">
              {registrations.map((reg) => (
                <div
                  key={reg._id}
                  className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                    {/* Parent details */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2">Parent Details</h4>
                      <p className="text-sm text-gray-800 font-medium">{reg.parentId?.name}</p>
                      <p className="text-gray-600 text-sm">Email: {reg.parentId?.email}</p>
                      <p className="text-gray-600 text-sm">Phone: {reg.parentId?.phone}</p>
                      <p className="text-gray-500 text-xs mt-1">
                        Submitted: {new Date(reg.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Student details */}
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2">Student Details</h4>
                      <p className="text-sm text-gray-800 font-medium">{reg.studentName}</p>
                      <p className="text-gray-600 text-sm">Class: {reg.class}</p>
                      <p className="text-gray-600 text-sm">
                        DOB: {new Date(reg.dateOfBirth).toLocaleDateString()}
                      </p>
                      <p className="text-gray-600 text-sm">Gender: {reg.gender}</p>
                    </div>
                  </div>

                  {/* Roll number input + actions */}
                  <div className="flex flex-col sm:flex-row gap-3 sm:items-center pt-4 border-t border-gray-100">
                    <input
                      type="text"
                      placeholder="Assign Roll Number *"
                      value={rollNumbers[reg._id] || ''}
                      onChange={(e) => handleRollNumberChange(reg._id, e.target.value)}
                      className="px-4 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500 flex-1"
                    />

                    <div className="flex gap-3">
                      <button
                        onClick={() => handleApprove(reg)}
                        disabled={actioningId === reg._id}
                        className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {actioningId === reg._id ? 'Processing...' : '✓ Approve'}
                      </button>
                      <button
                        onClick={() => handleReject(reg)}
                        disabled={actioningId === reg._id}
                        className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {actioningId === reg._id ? 'Processing...' : '✗ Reject'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PendingParents;