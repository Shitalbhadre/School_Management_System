// src/pages/Register.jsx
// PURPOSE: Parent registration with student details

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const Register = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // Multi-step form
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Parent data
  const [parentData, setParentData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: ''
  });

  // Students data (array - parent can have multiple children)
  // Note: no rollNumber field — the school assigns this officially when
  // admin approves the registration, not the parent.
  const [students, setStudents] = useState([
    {
      name: '',
      class: '',
      dateOfBirth: '',
      gender: ''
    }
  ]);

  const handleParentChange = (e) => {
    setParentData({ ...parentData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleStudentChange = (index, e) => {
    const updatedStudents = [...students];
    updatedStudents[index][e.target.name] = e.target.value;
    setStudents(updatedStudents);
  };

  const addStudent = () => {
    setStudents([...students, { name: '', class: '', dateOfBirth: '', gender: '' }]);
  };

  const removeStudent = (index) => {
    if (students.length > 1) {
      setStudents(students.filter((_, i) => i !== index));
    }
  };

  const validateStep1 = () => {
    const { name, email, password, confirmPassword, phone } = parentData;

    if (!name || !email || !password || !confirmPassword || !phone) {
      setError('All fields are required');
      return false;
    }
    if (!/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(email)) {
      setError('Invalid email format');
      return false;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return false;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return false;
    }
    if (!/^[0-9]{10}$/.test(phone)) {
      setError('Invalid phone number (must be 10 digits)');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    for (let student of students) {
      if (!student.name || !student.class || !student.dateOfBirth || !student.gender) {
        setError('All student fields are required');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
      setError('');
    }
  };

  const handleBack = () => {
    setStep(1);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep2()) return;

    setLoading(true);
    setError('');

    try {
      // schoolId is no longer sent from the frontend — the backend
      // automatically assigns the correct (and only) school.
      const response = await axios.post(`${API_URL}/auth/register`, {
        name: parentData.name,
        email: parentData.email,
        password: parentData.password,
        phone: parentData.phone,
        students: students
      });

      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Success Screen ────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-10 text-center">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-extrabold text-gray-800 mb-2">Registration Successful! 🎉</h2>
          <p className="text-gray-500 mb-6 leading-relaxed">
            Thank you! Your details have been received. The school admin will review and approve
            your account shortly — you'll be able to log in once approved.
          </p>
          <p className="text-sm text-gray-400">Redirecting to login…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">🏫</div>
          <h1 className="text-3xl font-extrabold text-gray-800">Parent Registration</h1>
          <p className="text-gray-500 mt-1">Godamgaon Vidya Vahini — ZPP School Godamgaon</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center">
            <div className={`flex items-center ${step >= 1 ? 'text-indigo-600' : 'text-gray-400'}`}>
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold ${
                  step >= 1 ? 'bg-indigo-600 text-white' : 'bg-gray-200'
                }`}
              >
                1
              </div>
              <span className="ml-2 font-semibold text-sm sm:text-base">Your Info</span>
            </div>
            <div className={`w-16 sm:w-24 h-1 mx-3 rounded-full ${step >= 2 ? 'bg-indigo-600' : 'bg-gray-200'}`}></div>
            <div className={`flex items-center ${step >= 2 ? 'text-indigo-600' : 'text-gray-400'}`}>
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold ${
                  step >= 2 ? 'bg-indigo-600 text-white' : 'bg-gray-200'
                }`}
              >
                2
              </div>
              <span className="ml-2 font-semibold text-sm sm:text-base">Student Info</span>
            </div>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-9">
          {error && (
            <div className="mb-6 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">
              <span className="text-lg">⚠</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* ── STEP 1: Parent Information ────────────────────────── */}
            {step === 1 && (
              <div className="space-y-5">
                <h3 className="text-xl font-bold text-gray-800 mb-1">Your Information</h3>
                <p className="text-sm text-gray-400 mb-4">This will be your login for the school app.</p>

                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={parentData.name}
                    onChange={handleParentChange}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-3.5 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    value={parentData.email}
                    onChange={handleParentChange}
                    placeholder="your.email@example.com"
                    className="w-full px-4 py-3.5 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={parentData.phone}
                    onChange={handleParentChange}
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    className="w-full px-4 py-3.5 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-600 mb-2">Password *</label>
                    <input
                      type="password"
                      name="password"
                      value={parentData.password}
                      onChange={handleParentChange}
                      placeholder="Min. 6 characters"
                      className="w-full px-4 py-3.5 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-indigo-500 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-600 mb-2">Confirm Password *</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={parentData.confirmPassword}
                      onChange={handleParentChange}
                      placeholder="Re-enter password"
                      className="w-full px-4 py-3.5 border-2 border-gray-200 rounded-xl text-base focus:outline-none focus:border-indigo-500 transition"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold text-base hover:bg-indigo-700 active:scale-[0.99] transition-all shadow-md"
                >
                  Next: Add Student Details →
                </button>
              </div>
            )}

            {/* ── STEP 2: Student Information ───────────────────────── */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 mb-1">Student Information</h3>
                  <p className="text-sm text-gray-400">
                    Add each of your children currently studying at the school.
                  </p>
                </div>

                {students.map((student, index) => (
                  <div
                    key={index}
                    className="relative bg-indigo-50/50 border-2 border-indigo-100 rounded-2xl p-5"
                  >
                    {students.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeStudent(index)}
                        className="absolute top-4 right-4 w-7 h-7 flex items-center justify-center rounded-full bg-red-100 text-red-500 hover:bg-red-200 text-lg font-bold leading-none"
                        title="Remove this student"
                      >
                        ×
                      </button>
                    )}

                    <h4 className="font-bold text-indigo-700 mb-4">Student {index + 1}</h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-gray-600 mb-2">
                          Student's Full Name *
                        </label>
                        <input
                          type="text"
                          name="name"
                          value={student.name}
                          onChange={(e) => handleStudentChange(index, e)}
                          placeholder="Student's full name"
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-white focus:outline-none focus:border-indigo-500 transition"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-600 mb-2">Class *</label>
                        <select
                          name="class"
                          value={student.class}
                          onChange={(e) => handleStudentChange(index, e)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-white focus:outline-none focus:border-indigo-500 transition"
                        >
                          <option value="">Select Class</option>
                          <option value="1st">1st Standard</option>
                          <option value="2nd">2nd Standard</option>
                          <option value="3rd">3rd Standard</option>
                          <option value="4th">4th Standard</option>
                          <option value="5th">5th Standard</option>
                          <option value="6th">6th Standard</option>
                          <option value="7th">7th Standard</option>
                          <option value="8th">8th Standard</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-600 mb-2">Gender *</label>
                        <select
                          name="gender"
                          value={student.gender}
                          onChange={(e) => handleStudentChange(index, e)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-white focus:outline-none focus:border-indigo-500 transition"
                        >
                          <option value="">Select Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-gray-600 mb-2">
                          Date of Birth *
                        </label>
                        <input
                          type="date"
                          name="dateOfBirth"
                          value={student.dateOfBirth}
                          onChange={(e) => handleStudentChange(index, e)}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-white focus:outline-none focus:border-indigo-500 transition text-gray-700"
                        />
                      </div>
                    </div>

                    {/* Roll number is intentionally NOT collected here — the
                        school office assigns it officially once the admin
                        approves this registration. */}
                    <p className="mt-4 text-xs text-gray-400 flex items-center gap-1.5">
                      <span>ℹ</span> Roll number will be assigned by the school after approval.
                    </p>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addStudent}
                  className="w-full py-3 border-2 border-dashed border-indigo-300 text-indigo-600 rounded-xl font-semibold hover:bg-indigo-50 transition"
                >
                  + Add Another Student
                </button>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="flex-1 py-4 border-2 border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className={`flex-1 py-4 rounded-xl text-white font-bold shadow-md transition-all ${
                      loading
                        ? 'bg-indigo-400 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99]'
                    }`}
                  >
                    {loading ? 'Registering…' : 'Complete Registration'}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-500 text-sm">
              Already have an account?{' '}
              <Link to="/login" className="text-indigo-600 hover:text-indigo-700 font-semibold">
                Login here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;