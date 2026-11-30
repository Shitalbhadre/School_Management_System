// src/pages/dashboards/parent/Marks.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import API from '../../../utils/api';

const API_ORIGIN = (API.defaults.baseURL || '').replace(/\/api\/?$/, '');

const COLOR_CLASSES = {
  green: 'bg-green-100 text-green-700',
  blue: 'bg-blue-100 text-blue-700',
  orange: 'bg-orange-100 text-orange-700',
  red: 'bg-red-100 text-red-700'
};

function PageShell({ onLogout, children }) {
  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-purple-600 text-white p-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold">Parent Dashboard</h1>
          <button
            onClick={onLogout}
            className="px-4 py-2 bg-purple-700 rounded-lg hover:bg-purple-800 transition"
          >
            Logout
          </button>
        </div>
      </nav>
      <div className="max-w-7xl mx-auto p-8">
        <div className="bg-white rounded-xl shadow-lg p-8">
          {children}
        </div>
      </div>
    </div>
  );
}

const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

const Marks = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [marksData, setMarksData] = useState(null);

  const [loadingChildren, setLoadingChildren] = useState(true);
  const [loadingMarks, setLoadingMarks] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    API.get('/parent/dashboard')
      .then((res) => {
        const kids = res.data.data.children || [];
        setChildren(kids);

        // Respect a studentId passed in via the URL (e.g. clicked from the
        // per-child card on the overview page). Fall back to the first child.
        const requestedId = searchParams.get('studentId');
        const requestedExists = requestedId && kids.some((k) => k._id === requestedId);

        if (requestedExists) {
          setSelectedChildId(requestedId);
        } else if (kids.length > 0) {
          setSelectedChildId(kids[0]._id);
        }
      })
      .catch((err) => {
        console.error('Failed to load children:', err);
        setError('Failed to load your children.');
      })
      .finally(() => setLoadingChildren(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedChildId) fetchMarks(selectedChildId);
  }, [selectedChildId]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const fetchMarks = async (studentId) => {
    setLoadingMarks(true);
    setError('');
    try {
      const res = await API.get(`/parent/marks/${studentId}`);
      setMarksData(res.data.data);
    } catch (err) {
      console.error('Failed to load marks:', err);
      setError('Failed to load marks for this child.');
    } finally {
      setLoadingMarks(false);
    }
  };

  if (loadingChildren) {
    return (
      <PageShell onLogout={handleLogout}>
        <h1 className="text-2xl font-bold mb-2">Marks</h1>
        <p className="text-gray-500">Loading...</p>
      </PageShell>
    );
  }

  if (children.length === 0) {
    return (
      <PageShell onLogout={handleLogout}>
        <h1 className="text-2xl font-bold mb-2">Marks</h1>
        <p className="text-gray-500">No children linked to your account yet.</p>
      </PageShell>
    );
  }

  return (
    <PageShell onLogout={handleLogout}>
      <button
        onClick={() => navigate('/parent/dashboard')}
        className="text-sm text-purple-600 hover:text-purple-800 mb-4 inline-block"
      >
        ← Back to Dashboard
      </button>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Marks</h1>
        {marksData?.academicYear && (
          <span className="text-sm text-gray-500">AY {marksData.academicYear}</span>
        )}
      </div>

      {/* Child switcher — shown even with one child linked, for consistency,
          but only meaningfully useful once there are 2+. Each button carries
          the child's name/class so switching never feels ambiguous. */}
      {children.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-3">
          {children.map((child) => (
            <button
              key={child._id}
              onClick={() => setSelectedChildId(child._id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition ${
                selectedChildId === child._id
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white border-gray-200 text-gray-700 hover:border-indigo-300'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                  selectedChildId === child._id ? 'bg-white/20' : 'bg-indigo-100 text-indigo-700'
                }`}
              >
                {initials(child.name) || '?'}
              </span>
              <span className="text-left">
                <span className="block font-semibold text-sm leading-tight">{child.name}</span>
                <span className={`block text-xs ${selectedChildId === child._id ? 'opacity-80' : 'opacity-60'}`}>
                  Class {child.class}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Identity strip — stays visible above the data so it's always clear
          whose marks are on screen, especially once the page scrolls. */}
      {marksData?.student && !loadingMarks && (
        <div className="sticky top-0 z-10 bg-indigo-50 border border-indigo-100 rounded-lg px-4 py-2 mb-4 text-sm text-indigo-800 font-medium">
          Showing marks for <span className="font-bold">{marksData.student.name}</span> — Class {marksData.student.class}
          {marksData.student.rollNumber ? ` • Roll No. ${marksData.student.rollNumber}` : ''}
        </div>
      )}

      {loadingMarks ? (
        <p className="text-gray-500">Loading marks...</p>
      ) : !marksData ? null : marksData.subjects.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-6">
          <p className="text-gray-500">No marks have been entered yet for {marksData.student.name}.</p>
        </div>
      ) : (
        <>
          {/* Overall summary card */}
          {marksData.overall && (
            <div className="bg-white rounded-xl shadow p-6 mb-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-500">Overall Performance</p>
                  <p className="text-2xl font-bold text-gray-800">
                    {marksData.overall.obtained} / {marksData.overall.total}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-lg font-bold px-4 py-2 rounded-xl ${COLOR_CLASSES[marksData.overall.colorBand]}`}>
                    {marksData.overall.percentage}%
                  </span>
                  <span className="text-lg font-bold px-4 py-2 rounded-xl bg-gray-100 text-gray-700">
                    Grade {marksData.overall.grade}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Per-subject cards */}
          <div className="space-y-6">
            {marksData.subjects.map((subj) => (
              <div key={subj.subject} className="bg-white rounded-xl shadow p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="text-lg font-bold">{subj.subject}</h2>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold px-3 py-1 rounded-full ${COLOR_CLASSES[subj.colorBand]}`}>
                      {subj.percentage}%
                    </span>
                    <span className="text-sm font-semibold px-3 py-1 rounded-full bg-gray-100 text-gray-700">
                      {subj.grade}
                    </span>
                    <span className="text-xs text-gray-400">{subj.obtained}/{subj.total}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(subj.exams).map(([examType, exam]) => (
                    <div key={examType} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold text-gray-500 uppercase">
                          {examType.replace('-', ' ')}
                        </p>
                        {exam.rank && (
                          <span className="text-xs text-gray-400">Rank {exam.rank}/{exam.totalRanked}</span>
                        )}
                      </div>

                      <p className="text-sm text-gray-700 flex items-center gap-2 mb-2">
                        <span className="font-semibold">{exam.obtained}/{exam.total}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${COLOR_CLASSES[exam.colorBand]}`}>
                          {exam.grade}
                        </span>
                      </p>

                      <div className="space-y-2">
                        {exam.evaluations.map((ev, idx) => (
                          <div key={idx} className="text-xs border-t border-gray-200 pt-2 first:border-t-0 first:pt-0">
                            <div className="flex items-center justify-between">
                              <span className="text-gray-600">{ev.evaluation}</span>
                              <span className="font-semibold text-gray-800">
                                {ev.attendanceStatus === 'present' ? `${ev.marks}/${ev.totalMarks}` : (
                                  <span className="text-orange-600">
                                    {ev.attendanceStatus === 'absent' ? 'AB' : ev.attendanceStatus}
                                  </span>
                                )}
                              </span>
                            </div>
                            {ev.remark && (
                              <p className="text-gray-500 italic mt-0.5">"{ev.remark}"</p>
                            )}
                            {ev.answerSheetUrl && (
                              <a
                                href={`${API_ORIGIN}${ev.answerSheetUrl}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-indigo-600 underline mt-0.5 inline-block"
                              >
                                View answer sheet
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </PageShell>
  );
};

export default Marks;