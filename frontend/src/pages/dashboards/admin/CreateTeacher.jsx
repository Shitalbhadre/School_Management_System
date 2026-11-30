// ========================================
// FILE: src/pages/dashboard/CreateTeacher.jsx
// ========================================
import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../../components/Navbar';
import API from '../../../utils/api';

// ── Constants ─────────────────────────────────────────────────────────────
const ALL_CLASSES = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

const ALL_SUBJECTS = [
  'Math',
  'Science',
  'English',
  'Hindi',
  'Social Studies',
  'Computer',
  'Sanskrit',
  'Art',
  'Physical Education',
  'Marathi'
];

// ── Sub-component: one class block ────────────────────────────────────────
const ClassSubjectBlock = ({ entry, index, usedClasses, onChange, onRemove }) => {
  const availableClasses = ALL_CLASSES.filter(
    (c) => !usedClasses.includes(c) || c === entry.className
  );

  const toggleSubject = (subject) => {
    const current = entry.subjects;
    const updated = current.includes(subject)
      ? current.filter((s) => s !== subject)
      : [...current, subject];
    onChange(index, 'subjects', updated);
  };

  return (
    <div className="relative bg-white border-2 border-indigo-100 rounded-2xl p-6 shadow-sm hover:border-indigo-300 transition-all duration-200">
      {/* Remove button */}
      <button
        type="button"
        onClick={() => onRemove(index)}
        className="absolute top-4 right-4 w-7 h-7 flex items-center justify-center rounded-full bg-red-100 text-red-500 hover:bg-red-200 hover:text-red-700 transition-colors text-lg font-bold leading-none"
        title="Remove this class"
      >
        ×
      </button>

      {/* Class selector */}
      <div className="mb-5">
        <label className="block text-sm font-semibold text-gray-600 mb-2 uppercase tracking-wide">
          Class
        </label>
        <select
          value={entry.className}
          onChange={(e) => onChange(index, 'className', e.target.value)}
          className="w-full sm:w-48 px-4 py-2.5 border-2 border-gray-200 rounded-xl text-gray-800 font-semibold focus:outline-none focus:border-indigo-500 bg-indigo-50 transition"
        >
          <option value="">— Select Class —</option>
          {availableClasses.map((cls) => (
            <option key={cls} value={cls}>
              Class {cls}
            </option>
          ))}
        </select>
      </div>

      {/* Subject checkboxes */}
      <div>
        <label className="block text-sm font-semibold text-gray-600 mb-3 uppercase tracking-wide">
          Subjects for {entry.className ? `Class ${entry.className}` : 'this class'}
        </label>

        {entry.className ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
            {ALL_SUBJECTS.map((subject) => {
              const checked = entry.subjects.includes(subject);
              return (
                <label
                  key={subject}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer border-2 transition-all duration-150 text-sm font-medium select-none
                    ${checked
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-md scale-105'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300 hover:bg-indigo-50'
                    }`}
                >
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={checked}
                    onChange={() => toggleSubject(subject)}
                  />
                  <span className={`w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center text-xs
                    ${checked ? 'border-white bg-white text-indigo-600' : 'border-gray-300'}`}
                  >
                    {checked && '✓'}
                  </span>
                  {subject}
                </label>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-400 italic">Select a class first to assign subjects.</p>
        )}

        {entry.className && entry.subjects.length === 0 && (
          <p className="mt-2 text-xs text-red-500 font-medium">
            ⚠ Please select at least one subject for this class.
          </p>
        )}

        {entry.subjects.length > 0 && (
          <p className="mt-3 text-xs text-indigo-600 font-semibold">
            ✓ {entry.subjects.length} subject{entry.subjects.length > 1 ? 's' : ''} selected:{' '}
            <span className="text-gray-600 font-normal">{entry.subjects.join(', ')}</span>
          </p>
        )}
      </div>
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────
const CreateTeacher = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    qualification: '',
    employeeId: '',
    dateOfJoining: ''
  });

  // classSubjects: [{ className: '5th', subjects: ['Math', 'Science'] }]
  const [classSubjects, setClassSubjects] = useState([
    { className: '', subjects: [] }
  ]);

  // ── Handlers ────────────────────────────────────────────────────────
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const generatePassword = () => {
    const pw = `Teacher@${Math.floor(1000 + Math.random() * 9000)}`;
    setFormData({ ...formData, password: pw });
  };

  const handleClassSubjectChange = useCallback((index, field, value) => {
    setClassSubjects((prev) => {
      const updated = [...prev];
      if (field === 'className') {
        updated[index] = { className: value, subjects: [] };
      } else {
        updated[index] = { ...updated[index], [field]: value };
      }
      return updated;
    });
    setError('');
  }, []);

  const addClassBlock = () => {
    if (classSubjects.length >= ALL_CLASSES.length) return;
    setClassSubjects((prev) => [...prev, { className: '', subjects: [] }]);
  };

  const removeClassBlock = (index) => {
    if (classSubjects.length === 1) return;
    setClassSubjects((prev) => prev.filter((_, i) => i !== index));
  };

  const usedClasses = classSubjects.map((cs) => cs.className).filter(Boolean);

  // ── Validation ───────────────────────────────────────────────────────
  const validate = () => {
    const { name, email, password, phone } = formData;
    if (!name || !email || !password || !phone)
      return 'Please fill all required fields (Name, Email, Password, Phone).';
    if (!/^[0-9]{10}$/.test(phone))
      return 'Phone number must be exactly 10 digits.';
    if (password.length < 6)
      return 'Password must be at least 6 characters.';

    for (const entry of classSubjects) {
      if (!entry.className)
        return 'Please select a class for every class block, or remove empty ones.';
      if (entry.subjects.length === 0)
        return `Please select at least one subject for Class ${entry.className}.`;
    }

    const classes = classSubjects.map((cs) => cs.className);
    if (new Set(classes).size !== classes.length)
      return 'Each class can only be added once.';

    return null;
  };

  // ── Submit ───────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError('');

    try {
      await API.post('/admin/teachers', {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        role: 'teacher',
        qualification: formData.qualification,
        employeeId: formData.employeeId,
        dateOfJoining: formData.dateOfJoining,
        classSubjects           // ← new structure sent to backend
      });

      alert('Teacher created successfully! Login credentials sent to their email.');
      navigate('/admin/teachers');
    } catch (err) {
      console.error('Failed to create teacher:', err);
      setError(err.response?.data?.message || 'Failed to create teacher. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
      <Navbar title="Create Teacher" user={user} />

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Back */}
        <button
          onClick={() => navigate('/admin/dashboard')}
          className="mb-6 flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-semibold transition"
        >
          ← Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-gray-800">Create New Teacher</h1>
          <p className="text-gray-500 mt-1">
            Fill in personal details and assign classes with subjects.
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 flex items-start gap-3 bg-red-50 border border-red-300 text-red-700 px-5 py-4 rounded-xl">
            <span className="text-xl">⚠</span>
            <span className="text-sm font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">

          {/* ── Section 1: Personal Info ─────────────────────────────── */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">1</div>
              <h2 className="text-xl font-bold text-gray-800">Personal Information</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g., Rakesh Sharma"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 transition"
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="e.g., rakesh@school.com"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 transition"
                  required
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  pattern="[0-9]{10}"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 transition"
                  required
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2">
                  Initial Password <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min. 6 characters"
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={generatePassword}
                    className="px-4 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded-xl border-2 border-indigo-100 hover:border-indigo-300 transition text-sm whitespace-nowrap"
                  >
                    Generate
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Teacher receives this via email and should change it after first login.
                </p>
              </div>
            </div>
          </section>

          {/* ── Section 2: Professional Info ─────────────────────────── */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">2</div>
              <h2 className="text-xl font-bold text-gray-800">Professional Information</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Qualification */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2">
                  Qualification
                </label>
                <input
                  type="text"
                  name="qualification"
                  value={formData.qualification}
                  onChange={handleChange}
                  placeholder="e.g., M.Sc., B.Ed."
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 transition"
                />
              </div>

              {/* Employee ID */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2">
                  Employee ID
                </label>
                <input
                  type="text"
                  name="employeeId"
                  value={formData.employeeId}
                  onChange={handleChange}
                  placeholder="Auto-generated if empty"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 transition"
                />
              </div>

              {/* Date of Joining */}
              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2">
                  Date of Joining
                </label>
                <input
                  type="date"
                  name="dateOfJoining"
                  value={formData.dateOfJoining}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 transition text-gray-700"
                />
              </div>
            </div>
          </section>

          {/* ── Section 3: Class & Subject Assignment ────────────────── */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">3</div>
                <h2 className="text-xl font-bold text-gray-800">Class & Subject Assignment</h2>
              </div>
              <button
                type="button"
                onClick={addClassBlock}
                disabled={usedClasses.length >= ALL_CLASSES.length}
                className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
              >
                <span className="text-lg leading-none">+</span> Add Class
              </button>
            </div>
            <p className="text-sm text-gray-400 mb-6 ml-12">
              Assign each class and check which subjects this teacher will teach in that class.
            </p>

            {/* Summary chips */}
            {classSubjects.some(cs => cs.className && cs.subjects.length > 0) && (
              <div className="flex flex-wrap gap-2 mb-6 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                {classSubjects
                  .filter(cs => cs.className && cs.subjects.length > 0)
                  .map(cs => (
                    <span key={cs.className} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-indigo-200 rounded-full text-xs font-semibold text-indigo-700 shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0"></span>
                      Class {cs.className}: {cs.subjects.join(', ')}
                    </span>
                  ))}
              </div>
            )}

            <div className="space-y-4">
              {classSubjects.map((entry, index) => (
                <ClassSubjectBlock
                  key={index}
                  entry={entry}
                  index={index}
                  usedClasses={usedClasses}
                  onChange={handleClassSubjectChange}
                  onRemove={removeClassBlock}
                />
              ))}
            </div>

            {usedClasses.length < ALL_CLASSES.length && (
              <button
                type="button"
                onClick={addClassBlock}
                className="mt-4 w-full py-3 border-2 border-dashed border-indigo-200 rounded-2xl text-indigo-400 hover:border-indigo-400 hover:text-indigo-600 font-semibold text-sm transition flex items-center justify-center gap-2"
              >
                <span className="text-lg">+</span> Add Another Class
              </button>
            )}
          </section>

          {/* ── Action Buttons ───────────────────────────────────────── */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-3 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all text-base"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Creating Account…
                </>
              ) : (
                <>✓ Create Teacher Account</>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/dashboard')}
              disabled={loading}
              className="px-8 py-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl transition disabled:opacity-50"
            >
              Cancel
            </button>
          </div>

        </form>

        {/* Info Box */}
        <div className="mt-8 flex gap-4 bg-blue-50 border border-blue-200 rounded-2xl p-5">
          <div className="text-blue-500 text-xl flex-shrink-0">ℹ</div>
          <div>
            <h4 className="text-sm font-bold text-blue-800 mb-1">What happens next?</h4>
            <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
              <li>Teacher account is created instantly.</li>
              <li>Login credentials are sent to their email automatically.</li>
              <li>The teacher dashboard will show only their assigned classes and subjects.</li>
              <li>Homework and marks pages auto-load subjects based on the selected class.</li>
            </ul>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CreateTeacher;