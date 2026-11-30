// src/pages/dashboards/teacher/StudentProfile.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../../utils/api';

const API_ORIGIN = (API.defaults.baseURL || '').replace(/\/api\/?$/, '');

const COLOR_CLASSES = {
  green: 'bg-green-100 text-green-700',
  blue: 'bg-blue-100 text-blue-700',
  orange: 'bg-orange-100 text-orange-700',
  red: 'bg-red-100 text-red-700'
};

const BAR_COLORS = {
  green: 'bg-green-500',
  blue: 'bg-blue-500',
  orange: 'bg-orange-500',
  red: 'bg-red-500'
};

const ATTENDANCE_DOT = {
  present: 'bg-green-500',
  absent: 'bg-red-500',
  medical: 'bg-orange-400',
  leave: 'bg-gray-400'
};

const TABS = [
  ['marks', 'Marks History'],
  ['attendance', 'Attendance'],
  ['answersheets', 'Answer Sheets'],
  ['performance', 'Performance']
];

const StudentProfile = () => {
  const { studentId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('marks');

  useEffect(() => {
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const fetchProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get(`/teacher/students/${studentId}/profile`);
      setData(res.data.data);
    } catch (err) {
      console.error('Failed to load student profile:', err);
      setError('Failed to load this student\'s profile.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8">
        <p className="text-red-600">{error || 'Something went wrong.'}</p>
      </div>
    );
  }

  const { student, academicYear, subjects, overall, attendanceHistory } = data;

  // Flatten every evaluation that has an uploaded answer sheet, across all subjects
  const answerSheets = [];
  subjects.forEach((subj) => {
    Object.entries(subj.exams).forEach(([examType, exam]) => {
      exam.evaluations.forEach((ev) => {
        if (ev.answerSheetUrl) {
          answerSheets.push({ subject: subj.subject, examType, ...ev });
        }
      });
    });
  });

  const markedDays = attendanceHistory.filter((a) => a.status).length;
  const presentCount = attendanceHistory.filter((a) => a.status === 'present').length;

  return (
    <div className="p-8">
      <button
        onClick={() => navigate(-1)}
        className="text-sm text-indigo-600 hover:text-indigo-800 mb-4 inline-block"
      >
        ← Back to Students
      </button>

      {/* Identity header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl px-6 py-5 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-white font-bold text-2xl leading-tight">{student.name}</h1>
          <p className="text-indigo-100 text-sm">
            Class {student.class} • Roll No. {student.rollNumber} • AY {academicYear}
          </p>
        </div>
        {overall && (
          <div className="flex items-center gap-3">
            <span className={`text-lg font-bold px-4 py-2 rounded-xl ${COLOR_CLASSES[overall.colorBand]}`}>
              {overall.percentage}%
            </span>
            <span className="text-lg font-bold px-4 py-2 rounded-xl bg-white/20 text-white">
              Grade {overall.grade}
            </span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              tab === key ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {key === 'answersheets' ? `${label} (${answerSheets.length})` : label}
          </button>
        ))}
      </div>

      {/* Marks History */}
      {tab === 'marks' && (
        subjects.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-gray-500">No marks entered yet for this student.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {subjects.map((subj) => (
              <div key={subj.subject} className="bg-white rounded-xl shadow p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="text-lg font-bold">{subj.subject}</h2>
                  <span className={`text-sm font-bold px-3 py-1 rounded-full ${COLOR_CLASSES[subj.colorBand]}`}>
                    {subj.percentage}% • {subj.grade}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(subj.exams).map(([examType, exam]) => (
                    <div key={examType} className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                        {examType.replace('-', ' ')}
                      </p>
                      <p className="text-sm text-gray-700 mb-2">
                        {exam.obtained}/{exam.total} ({exam.percentage}%)
                      </p>
                      <div className="space-y-1">
                        {exam.evaluations.map((ev, idx) => (
                          <div
                            key={idx}
                            className="text-xs flex items-center justify-between border-t border-gray-200 pt-1 first:border-t-0 first:pt-0"
                          >
                            <span className="text-gray-600">
                              {ev.evaluation}
                              {ev.status === 'draft' && (
                                <span className="ml-1 text-orange-500 font-semibold">(draft)</span>
                              )}
                            </span>
                            <span className="font-semibold text-gray-800">
                              {ev.attendanceStatus === 'present' ? `${ev.marks}/${ev.totalMarks}` : 'AB'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Attendance */}
      {tab === 'attendance' && (
        <div className="bg-white rounded-xl shadow p-6">
          <p className="text-sm text-gray-600 mb-4">
            {markedDays > 0
              ? `Present ${presentCount} of ${markedDays} marked days (last 30 recorded).`
              : 'No attendance recorded yet.'}
          </p>
          <div className="space-y-2">
            {attendanceHistory.map((a) => (
              <div key={a.date} className="flex items-center justify-between text-sm border-b border-gray-100 pb-2">
                <span className="text-gray-600">{a.date}</span>
                <span className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${ATTENDANCE_DOT[a.status] || 'bg-gray-300'}`} />
                  <span className="capitalize text-gray-700">{a.status || 'Not marked'}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Answer Sheets */}
      {tab === 'answersheets' && (
        answerSheets.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-gray-500">No answer sheets uploaded yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow p-6">
            <div className="space-y-2">
              {answerSheets.map((sheet, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm border-b border-gray-100 pb-2">
                  <span className="text-gray-700">
                    {sheet.subject} • {sheet.examType.replace('-', ' ')} • {sheet.evaluation}
                  </span>
                  <a
                    href={`${API_ORIGIN}${sheet.answerSheetUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 underline text-xs font-semibold"
                  >
                    View
                  </a>
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {/* Performance — simple bar-per-subject, no chart library needed */}
      {tab === 'performance' && (
        subjects.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-gray-500">Not enough data yet to show performance.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-sm text-gray-500 mb-4">Overall % per subject</p>
            <div className="space-y-4">
              {subjects.map((subj) => (
                <div key={subj.subject}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-gray-700">{subj.subject}</span>
                    <span className="text-gray-500">{subj.percentage}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full ${BAR_COLORS[subj.colorBand]}`}
                      style={{ width: `${Math.min(subj.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      )}
    </div>
  );
};

export default StudentProfile;