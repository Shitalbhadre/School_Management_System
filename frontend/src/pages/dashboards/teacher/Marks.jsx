// src/pages/dashboards/teacher/Marks.jsx
import { useState, useEffect } from 'react';
import API from '../../../utils/api';

const API_ORIGIN = (API.defaults.baseURL || '').replace(/\/api\/?$/, '');

const ATTENDANCE_OPTIONS = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'medical', label: 'Medical' },
  { value: 'leave', label: 'Leave' }
];

const COLOR_CLASSES = {
  green: 'bg-green-100 text-green-700',
  blue: 'bg-blue-100 text-blue-700',
  orange: 'bg-orange-100 text-orange-700',
  red: 'bg-red-100 text-red-700'
};

// Mirrors backend/config/marksConfig.js getColorBand() — kept in sync
// manually since this is a small pure function with no API round trip.
function getColorBandClient(percentage) {
  if (percentage >= 75) return 'green';
  if (percentage >= 60) return 'blue';
  if (percentage >= 40) return 'orange';
  return 'red';
}

const Marks = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const assignedClasses =
    user?.teacherDetails?.classSubjects?.map((cs) => cs.className) || [];

  const [selectedClass, setSelectedClass] = useState(assignedClasses[0] || '');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedExamType, setSelectedExamType] = useState('');
  const [selectedEvaluation, setSelectedEvaluation] = useState('');
  const [defaultTotal, setDefaultTotal] = useState('');

  const [config, setConfig] = useState({ examTypes: [], evaluationsByExamType: {}, currentAcademicYear: '', editWindowHours: 24 });
  const [sheet, setSheet] = useState([]);
  const [sheetLocked, setSheetLocked] = useState(false);
  const [view, setView] = useState('entry'); // 'entry' | 'summary'
  const [summary, setSummary] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editReason, setEditReason] = useState('');
  const [uploadingFor, setUploadingFor] = useState(null); // studentId currently uploading
  const [historyFor, setHistoryFor] = useState(null); // { marksId, name } or null
  const [historyEntries, setHistoryEntries] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [statsExamType, setStatsExamType] = useState('all');
  const [statsData, setStatsData] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [resultData, setResultData] = useState(null);
  const [resultLoading, setResultLoading] = useState(false);
  const [exportingFormat, setExportingFormat] = useState(null);

  const subjectsForClass =
    user?.teacherDetails?.classSubjects?.find((cs) => cs.className === selectedClass)
      ?.subjects || [];

  const evaluationsForExamType = config.evaluationsByExamType[selectedExamType] || [];

  useEffect(() => {
    API.get('/teacher/marks/config')
      .then((res) => setConfig(res.data.data))
      .catch((err) => console.error('Failed to load marks config:', err));
  }, []);

  useEffect(() => {
    setSelectedSubject('');
    setSelectedExamType('');
    setSelectedEvaluation('');
  }, [selectedClass]);

  useEffect(() => {
    setSelectedExamType('');
    setSelectedEvaluation('');
  }, [selectedSubject]);

  useEffect(() => {
    setSelectedEvaluation('');
  }, [selectedExamType]);

  useEffect(() => {
    if (selectedClass && selectedSubject && selectedExamType && selectedEvaluation) {
      fetchSheet();
    } else {
      setSheet([]);
    }
  }, [selectedClass, selectedSubject, selectedExamType, selectedEvaluation]);

  const fetchSheet = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await API.get(
        `/teacher/marks/sheet/${selectedClass}/${selectedSubject}/${selectedExamType}/${encodeURIComponent(selectedEvaluation)}`
      );
      setSheet(res.data.data.sheet);
      setSheetLocked(res.data.data.isLocked);
      const firstWithTotal = res.data.data.sheet.find((r) => r.totalMarks !== '');
      setDefaultTotal(firstWithTotal ? firstWithTotal.totalMarks : '');
    } catch (err) {
      console.error('Failed to fetch sheet:', err);
      setError('Failed to load marks sheet.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get(`/teacher/marks/${selectedClass}/${selectedSubject}`);
      setSummary(res.data.data);
    } catch (err) {
      console.error('Failed to fetch summary:', err);
      setError('Failed to load summary.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'summary' && selectedClass && selectedSubject) fetchSummary();
  }, [view, selectedClass, selectedSubject]);

  const fetchStats = async () => {
    setStatsLoading(true);
    setError('');
    try {
      const query = statsExamType !== 'all' ? `?examType=${statsExamType}` : '';
      const res = await API.get(`/teacher/marks/stats/${selectedClass}/${selectedSubject}${query}`);
      setStatsData(res.data.data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
      setError('Failed to load statistics.');
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'stats' && selectedClass && selectedSubject) fetchStats();
  }, [view, selectedClass, selectedSubject, statsExamType]);

  const fetchResultCard = async () => {
    setResultLoading(true);
    setError('');
    try {
      const res = await API.get(`/teacher/marks/results/${selectedClass}/${selectedSubject}`);
      setResultData(res.data.data);
    } catch (err) {
      console.error('Failed to fetch result card:', err);
      setError('Failed to load result card.');
    } finally {
      setResultLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'results' && selectedClass && selectedSubject) fetchResultCard();
  }, [view, selectedClass, selectedSubject]);

  const handleExport = async (format) => {
    setExportingFormat(format);
    try {
      const res = await API.get(`/teacher/marks/export/${format}/${selectedClass}/${selectedSubject}`, {
        responseType: 'blob'
      });
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const ext = format === 'excel' ? 'xlsx' : format;
      const a = document.createElement('a');
      a.href = url;
      a.download = `result-${selectedClass}-${selectedSubject}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Export failed.');
    } finally {
      setExportingFormat(null);
    }
  };

  const applyDefaultTotal = () => {
    if (defaultTotal === '') return;
    setSheet((prev) => prev.map((row) => ({ ...row, totalMarks: defaultTotal })));
  };

  const updateRow = (studentId, field, value) => {
    setSheet((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, [field]: value } : row))
    );
  };

  // Any row already submitted (has a marksId and status !== 'draft') needs
  // a reason if it's being changed while still inside the edit window.
  const anySubmittedRowBeingEdited = sheet.some((row) => row.status !== 'draft' && !row.locked);

  const handleSaveDraft = async () => {
    setError('');
    setSuccess('');

    if (anySubmittedRowBeingEdited && !editReason.trim()) {
      setError('This sheet was already submitted. Please add a short reason for the edit before saving.');
      return;
    }

    const entries = sheet
      .filter((row) => row.attendanceStatus !== 'present' || (row.marks !== '' && row.totalMarks !== ''))
      .map((row) => ({
        studentId: row.studentId,
        marks: row.attendanceStatus === 'present' ? Number(row.marks) : null,
        totalMarks: Number(row.totalMarks || defaultTotal),
        attendanceStatus: row.attendanceStatus,
        remark: row.remark || ''
      }));

    if (entries.length === 0) {
      setError('Enter at least one mark before saving.');
      return;
    }

    setSaving(true);
    try {
      const res = await API.post('/teacher/marks/bulk', {
        classId: selectedClass,
        subject: selectedSubject,
        examType: selectedExamType,
        evaluation: selectedEvaluation,
        academicYear: config.currentAcademicYear,
        reason: editReason,
        entries
      });
      if (res.data.errors?.length) {
        setError(`Saved with ${res.data.errors.length} row error(s): ${res.data.errors.map((e) => e.message).join(', ')}`);
      } else {
        setSuccess('Saved.');
        setEditReason('');
      }
      fetchSheet();
    } catch (err) {
      console.error('Failed to save marks:', err);
      setError(err.response?.data?.message || 'Failed to save marks.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitSheet = async () => {
    if (!window.confirm(`Submit this sheet? It stays editable for ${config.editWindowHours}h, then locks.`)) return;
    setSaving(true);
    setError('');
    try {
      await API.put('/teacher/marks/submit', {
        classId: selectedClass,
        subject: selectedSubject,
        examType: selectedExamType,
        evaluation: selectedEvaluation,
        academicYear: config.currentAcademicYear
      });
      setSuccess('Sheet submitted.');
      fetchSheet();
    } catch (err) {
      console.error('Failed to submit sheet:', err);
      setError(err.response?.data?.message || 'Failed to submit sheet.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAnswerSheet = async (studentId, marksId, file) => {
    if (!marksId) {
      alert('Save this student\'s marks first, then attach the answer sheet.');
      return;
    }
    setUploadingFor(studentId);
    try {
      const formData = new FormData();
      formData.append('answerSheet', file);
      await API.post(`/teacher/marks/${marksId}/answer-sheet`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      fetchSheet();
    } catch (err) {
      console.error('Failed to upload answer sheet:', err);
      alert(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploadingFor(null);
    }
  };

  const openHistory = async (marksId, name) => {
    setHistoryFor({ marksId, name });
    setHistoryLoading(true);
    try {
      const res = await API.get(`/teacher/marks/${marksId}/history`);
      setHistoryEntries(res.data.data || []);
    } catch (err) {
      console.error('Failed to load history:', err);
      alert('Failed to load history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const formatDeadline = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleString();
  };

  if (assignedClasses.length === 0) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-2">Marks</h1>
        <p className="text-gray-500">You have no assigned classes yet.</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Marks</h1>
        {config.currentAcademicYear && (
          <span className="text-sm text-gray-500">AY {config.currentAcademicYear}</span>
        )}
      </div>

      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-600 mb-2">Class</label>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-4 py-2 border-2 border-gray-200 rounded-lg"
        >
          {assignedClasses.map((c) => (
            <option key={c} value={c}>Class {c}</option>
          ))}
        </select>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-600 mb-2">Subject</label>
        <div className="flex flex-wrap gap-3">
          {subjectsForClass.map((s) => (
            <button
              key={s}
              onClick={() => setSelectedSubject(s)}
              className={`px-5 py-3 rounded-xl font-semibold border-2 transition ${
                selectedSubject === s
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white border-gray-200 text-gray-700 hover:border-indigo-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {selectedSubject && (
        <>
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setView('entry')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                view === 'entry' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              Enter Marks
            </button>
            <button
              onClick={() => setView('summary')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                view === 'summary' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              Summary
            </button>
            <button
              onClick={() => setView('stats')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                view === 'stats' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              Stats
            </button>
            <button
              onClick={() => setView('results')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                view === 'results' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              Result Card
            </button>
          </div>

          {view === 'entry' && (
            <>
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-600 mb-2">Exam</label>
                <div className="flex flex-wrap gap-2">
                  {config.examTypes.map((et) => (
                    <button
                      key={et}
                      onClick={() => setSelectedExamType(et)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold border-2 capitalize ${
                        selectedExamType === et
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                          : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300'
                      }`}
                    >
                      {et.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {selectedExamType && (
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Evaluation</label>
                  <div className="flex flex-wrap gap-2">
                    {evaluationsForExamType.map((ev) => (
                      <button
                        key={ev}
                        onClick={() => setSelectedEvaluation(ev)}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold border-2 ${
                          selectedEvaluation === ev
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                            : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300'
                        }`}
                      >
                        {ev}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedEvaluation && (
                <div className="bg-white rounded-xl shadow p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h2 className="text-lg font-bold">
                      Class {selectedClass} • {selectedSubject} • {selectedExamType.replace('-', ' ')} • {selectedEvaluation}
                    </h2>
                    {sheetLocked && (
                      <span className="text-xs font-semibold bg-red-50 text-red-600 px-3 py-1 rounded-full">
                        🔒 Locked — edit window has passed
                      </span>
                    )}
                    {!sheetLocked && anySubmittedRowBeingEdited && (
                      <span className="text-xs font-semibold bg-yellow-50 text-yellow-700 px-3 py-1 rounded-full">
                        ⏳ Submitted — editable until {formatDeadline(sheet.find((r) => r.editableUntil)?.editableUntil)}
                      </span>
                    )}
                  </div>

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

                  {loading ? (
                    <p className="text-gray-500">Loading...</p>
                  ) : sheet.length === 0 ? (
                    <p className="text-gray-500">No students found for this class.</p>
                  ) : (
                    <>
                      {!sheetLocked && (
                        <div className="flex flex-wrap items-end gap-3 mb-4">
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Set total for all</label>
                            <input
                              type="number"
                              min="1"
                              value={defaultTotal}
                              onChange={(e) => setDefaultTotal(e.target.value)}
                              className="w-28 px-3 py-1.5 border-2 border-gray-200 rounded-lg text-sm"
                            />
                          </div>
                          <button
                            onClick={applyDefaultTotal}
                            className="px-3 py-1.5 text-sm bg-gray-100 rounded-lg hover:bg-gray-200"
                          >
                            Apply to all rows
                          </button>

                          {anySubmittedRowBeingEdited && (
                            <div className="flex-1 min-w-[200px]">
                              <label className="block text-xs font-semibold text-gray-500 mb-1">Reason for edit (required)</label>
                              <input
                                type="text"
                                value={editReason}
                                onChange={(e) => setEditReason(e.target.value)}
                                placeholder="e.g. corrected a typo in Rahul's marks"
                                className="w-full px-3 py-1.5 border-2 border-gray-200 rounded-lg text-sm"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left text-gray-500 border-b border-gray-200">
                              <th className="py-2 pr-3">Roll</th>
                              <th className="py-2 pr-3">Name</th>
                              <th className="py-2 pr-3">Attendance</th>
                              <th className="py-2 pr-3">Marks</th>
                              <th className="py-2 pr-3">Total</th>
                              <th className="py-2 pr-3">Remark</th>
                              <th className="py-2 pr-3">Answer Sheet</th>
                              <th className="py-2 pr-3">History</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sheet.map((row) => (
                              <tr key={row.studentId} className="border-b border-gray-100 align-top">
                                <td className="py-2 pr-3">{row.rollNumber}</td>
                                <td className="py-2 pr-3">{row.name}</td>
                                <td className="py-2 pr-3">
                                  <select
                                    value={row.attendanceStatus}
                                    disabled={row.locked}
                                    onChange={(e) => updateRow(row.studentId, 'attendanceStatus', e.target.value)}
                                    className="px-2 py-1 border-2 border-gray-200 rounded-lg disabled:bg-gray-100"
                                  >
                                    {ATTENDANCE_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                  </select>
                                </td>
                                <td className="py-2 pr-3">
                                  {row.attendanceStatus === 'present' ? (
                                    <input
                                      type="number"
                                      min="0"
                                      value={row.marks}
                                      disabled={row.locked}
                                      onChange={(e) => updateRow(row.studentId, 'marks', e.target.value)}
                                      className="w-20 px-2 py-1 border-2 border-gray-200 rounded-lg disabled:bg-gray-100"
                                    />
                                  ) : (
                                    <span className="font-semibold text-orange-600">AB</span>
                                  )}
                                </td>
                                <td className="py-2 pr-3">
                                  <input
                                    type="number"
                                    min="1"
                                    value={row.totalMarks}
                                    disabled={row.locked}
                                    onChange={(e) => updateRow(row.studentId, 'totalMarks', e.target.value)}
                                    className="w-20 px-2 py-1 border-2 border-gray-200 rounded-lg disabled:bg-gray-100"
                                  />
                                </td>
                                <td className="py-2 pr-3">
                                  <input
                                    type="text"
                                    value={row.remark}
                                    disabled={row.locked}
                                    onChange={(e) => updateRow(row.studentId, 'remark', e.target.value)}
                                    placeholder="Optional note"
                                    className="w-36 px-2 py-1 border-2 border-gray-200 rounded-lg disabled:bg-gray-100"
                                  />
                                </td>
                                <td className="py-2 pr-3">
                                  {row.answerSheetUrl ? (
                                    <a
                                      href={`${API_ORIGIN}${row.answerSheetUrl}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-indigo-600 underline text-xs"
                                    >
                                      View
                                    </a>
                                  ) : (
                                    <span className="text-gray-400 text-xs">None</span>
                                  )}
                                  {!row.locked && (
                                    <div className="mt-1">
                                      <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                                        disabled={uploadingFor === row.studentId}
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) handleUploadAnswerSheet(row.studentId, row.marksId, file);
                                          e.target.value = '';
                                        }}
                                        className="text-xs w-32"
                                      />
                                    </div>
                                  )}
                                </td>
                                <td className="py-2 pr-3">
                                  {row.marksId ? (
                                    <button
                                      onClick={() => openHistory(row.marksId, row.name)}
                                      className="text-xs text-gray-500 underline hover:text-gray-700"
                                    >
                                      View
                                    </button>
                                  ) : (
                                    <span className="text-gray-300 text-xs">—</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {!sheetLocked && (
                        <div className="flex gap-3 mt-6">
                          <button
                            onClick={handleSaveDraft}
                            disabled={saving}
                            className="px-5 py-2.5 bg-gray-100 text-gray-800 rounded-lg font-semibold hover:bg-gray-200 disabled:opacity-50"
                          >
                            {saving ? 'Saving...' : 'Save'}
                          </button>
                          {!anySubmittedRowBeingEdited && (
                            <button
                              onClick={handleSubmitSheet}
                              disabled={saving}
                              className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
                            >
                              Submit
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {view === 'summary' && (
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-lg font-bold mb-4">
                Class {selectedClass} — {selectedSubject} Summary
              </h2>

              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {loading ? (
                <p className="text-gray-500">Loading...</p>
              ) : summary.length === 0 ? (
                <p className="text-gray-500">No marks entered yet for this subject.</p>
              ) : (
                <div className="space-y-6">
                  {summary.map((student) => (
                    <div key={student.studentId} className="border border-gray-200 rounded-lg p-4">
                      <p className="font-semibold text-gray-800 mb-2">
                        {student.name} <span className="text-xs text-gray-400">(Roll {student.rollNumber})</span>
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.entries(student.exams).map(([examType, exam]) => (
                          <div key={examType} className="bg-gray-50 rounded-lg p-3">
                            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
                              {examType.replace('-', ' ')}
                            </p>
                            <p className="text-sm text-gray-700 flex flex-wrap items-center gap-2">
                              <span>{exam.obtained} / {exam.total}</span>
                              <span className="text-xs text-gray-400">({exam.percentage}%)</span>
                              {exam.grade && (
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${COLOR_CLASSES[exam.colorBand]}`}>
                                  {exam.grade}
                                </span>
                              )}
                              {exam.rank && (
                                <span className="text-xs text-gray-400">Rank {exam.rank}/{exam.totalRanked}</span>
                              )}
                            </p>
                            <div className="mt-1 space-y-1">
                              {exam.evaluations.map((ev) => (
                                <div key={ev.id} className="text-xs text-gray-500">
                                  <span>
                                    {ev.evaluation}: {ev.attendanceStatus === 'present' ? `${ev.marks}/${ev.totalMarks}` : 'AB'}
                                  </span>
                                  {ev.remark && <span className="italic ml-1">— {ev.remark}</span>}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'stats' && (
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-lg font-bold">
                  Class {selectedClass} — {selectedSubject} Statistics
                </h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setStatsExamType('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      statsExamType === 'all' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    All Exams
                  </button>
                  {config.examTypes.map((et) => (
                    <button
                      key={et}
                      onClick={() => setStatsExamType(et)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                        statsExamType === et ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {et.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {statsLoading ? (
                <p className="text-gray-500">Loading...</p>
              ) : !statsData || statsData.studentsWithMarks === 0 ? (
                <p className="text-gray-500">No marks entered yet for this scope.</p>
              ) : (
                <>
                  <p className="text-xs text-gray-400 mb-4">
                    {statsData.studentsWithMarks} of {statsData.totalStudents} students have marks entered
                  </p>

                  {/* Key numbers */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                    {[
                      ['Average', `${statsData.average}%`],
                      ['Highest', `${statsData.highest}%`],
                      ['Lowest', `${statsData.lowest}%`],
                      ['Median', `${statsData.median}%`],
                      ['Pass', statsData.passCount],
                      ['Fail', statsData.failCount],
                      ['Pass %', `${statsData.passPercentage}%`]
                    ].map(([label, value]) => (
                      <div key={label} className="bg-gray-50 rounded-lg p-3 text-center">
                        <p className="text-xs text-gray-500">{label}</p>
                        <p className="text-lg font-bold text-gray-800">{value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Grade + color distribution */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 mb-2">Grade Distribution</p>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(statsData.gradeDistribution).map(([grade, count]) => (
                          <span key={grade} className="text-xs bg-gray-100 px-2 py-1 rounded-lg">
                            {grade}: {count}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 mb-2">Performance Bands</p>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(statsData.colorDistribution).map(([color, count]) => (
                          <span key={color} className={`text-xs px-2 py-1 rounded-lg ${COLOR_CLASSES[color]}`}>
                            {color}: {count}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Top 5 / Bottom 5 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 mb-2">Top 5</p>
                      <div className="space-y-1">
                        {statsData.top5.map((s) => (
                          <div key={s.studentId} className="flex justify-between text-sm bg-green-50 px-3 py-1.5 rounded-lg">
                            <span>{s.name} <span className="text-xs text-gray-400">(Roll {s.rollNumber})</span></span>
                            <span className="font-semibold">{s.percentage}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 mb-2">Bottom 5</p>
                      <div className="space-y-1">
                        {statsData.bottom5.map((s) => (
                          <div key={s.studentId} className="flex justify-between text-sm bg-red-50 px-3 py-1.5 rounded-lg">
                            <span>{s.name} <span className="text-xs text-gray-400">(Roll {s.rollNumber})</span></span>
                            <span className="font-semibold">{s.percentage}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Full ranked table */}
                  <p className="text-xs font-semibold text-gray-500 mb-2">Full Class Ranking</p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-500 border-b border-gray-200">
                          <th className="py-2 pr-3">Rank</th>
                          <th className="py-2 pr-3">Roll</th>
                          <th className="py-2 pr-3">Name</th>
                          <th className="py-2 pr-3">Obtained</th>
                          <th className="py-2 pr-3">%</th>
                          <th className="py-2 pr-3">Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {statsData.students.map((s) => (
                          <tr key={s.studentId} className="border-b border-gray-100">
                            <td className="py-2 pr-3 font-semibold">{s.rank}</td>
                            <td className="py-2 pr-3">{s.rollNumber}</td>
                            <td className="py-2 pr-3">{s.name}</td>
                            <td className="py-2 pr-3">{s.obtained}/{s.total}</td>
                            <td className="py-2 pr-3">
                              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${COLOR_CLASSES[s.colorBand]}`}>
                                {s.percentage}%
                              </span>
                            </td>
                            <td className="py-2 pr-3">{s.grade}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {view === 'results' && (
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-lg font-bold">
                  Class {selectedClass} — {selectedSubject} Result Card
                </h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleExport('csv')}
                    disabled={exportingFormat !== null || !resultData?.students?.length}
                    className="px-3 py-1.5 text-xs font-semibold bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                  >
                    {exportingFormat === 'csv' ? 'Exporting...' : 'Export CSV'}
                  </button>
                  <button
                    onClick={() => handleExport('excel')}
                    disabled={exportingFormat !== null || !resultData?.students?.length}
                    className="px-3 py-1.5 text-xs font-semibold bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                  >
                    {exportingFormat === 'excel' ? 'Exporting...' : 'Export Excel'}
                  </button>
                  <button
                    onClick={() => handleExport('pdf')}
                    disabled={exportingFormat !== null || !resultData?.students?.length}
                    className="px-3 py-1.5 text-xs font-semibold bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                  >
                    {exportingFormat === 'pdf' ? 'Exporting...' : 'Export PDF'}
                  </button>
                </div>
              </div>

              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {resultLoading ? (
                <p className="text-gray-500">Loading...</p>
              ) : !resultData || resultData.students.length === 0 ? (
                <p className="text-gray-500">No marks entered yet for this subject.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b border-gray-200">
                        <th className="py-2 pr-3">Rank</th>
                        <th className="py-2 pr-3">Roll</th>
                        <th className="py-2 pr-3">Name</th>
                        {resultData.examTypesUsed.map((et) => (
                          <th key={et} className="py-2 pr-3 capitalize">{et.replace('-', ' ')}</th>
                        ))}
                        <th className="py-2 pr-3">Grand Total</th>
                        <th className="py-2 pr-3">%</th>
                        <th className="py-2 pr-3">Grade</th>
                        <th className="py-2 pr-3">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resultData.students.map((s) => (
                        <tr key={s.studentId} className="border-b border-gray-100">
                          <td className="py-2 pr-3 font-semibold">{s.rank}</td>
                          <td className="py-2 pr-3">{s.rollNumber}</td>
                          <td className="py-2 pr-3">{s.name}</td>
                          {resultData.examTypesUsed.map((et) => (
                            <td key={et} className="py-2 pr-3 text-xs text-gray-500">
                              {s.examBreakdown[et] ? `${s.examBreakdown[et].obtained}/${s.examBreakdown[et].total}` : '—'}
                            </td>
                          ))}
                          <td className="py-2 pr-3 font-semibold">{s.grandObtained}/{s.grandTotal}</td>
                          <td className="py-2 pr-3">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${COLOR_CLASSES[getColorBandClient(s.percentage)]}`}>
                              {s.percentage}%
                            </span>
                          </td>
                          <td className="py-2 pr-3">{s.grade}</td>
                          <td className="py-2 pr-3">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              s.passFail === 'Pass' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                              {s.passFail}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {historyFor && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-lg font-bold">History — {historyFor.name}</h2>
              <button
                onClick={() => { setHistoryFor(null); setHistoryEntries([]); }}
                className="text-gray-400 hover:text-gray-600 text-xl leading-none"
              >
                ×
              </button>
            </div>

            {historyLoading ? (
              <p className="text-gray-500">Loading...</p>
            ) : historyEntries.length === 0 ? (
              <p className="text-gray-500">No changes recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {historyEntries.map((h) => (
                  <div key={h._id} className="border border-gray-200 rounded-lg p-3 text-sm">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold capitalize">{h.action}</span>
                      <span className="text-xs text-gray-400">{new Date(h.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-gray-500">By {h.changedBy?.name || 'Unknown'}</p>
                    {h.previousValues && (
                      <p className="text-xs text-gray-500 mt-1">
                        Before: {h.previousValues.attendanceStatus === 'present' ? `${h.previousValues.marks}/${h.previousValues.totalMarks}` : 'AB'}
                      </p>
                    )}
                    <p className="text-xs text-gray-700">
                      After: {h.newValues.attendanceStatus === 'present' ? `${h.newValues.marks}/${h.newValues.totalMarks}` : 'AB'}
                    </p>
                    {h.reason && <p className="text-xs text-indigo-600 mt-1">Reason: {h.reason}</p>}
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

export default Marks;