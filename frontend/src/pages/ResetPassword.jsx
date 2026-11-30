import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from 'axios';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { resettoken } = useParams();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.put(
        `http://localhost:5000/api/auth/resetpassword/${resettoken}`,
        { password }
      );

      localStorage.setItem('token', response.data.token);

      alert('Password reset successful! Redirecting to login...');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 relative overflow-hidden bg-[#dff1fc]">
      <style>{`
        @keyframes sunRise {
          0% { transform: translateY(18px); opacity: 0.5; }
          100% { transform: translateY(0); opacity: 1; }
        }
        @keyframes sunGlow {
          0%, 100% { opacity: 0.5; transform: scale(1); }
          50% { opacity: 0.75; transform: scale(1.08); }
        }
        @keyframes flyAcross {
          0% { transform: translateX(-40px) translateY(0); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translateX(340px) translateY(-30px); opacity: 0; }
        }
        @keyframes flyAcrossSlow {
          0% { transform: translateX(-30px) translateY(0); opacity: 0; }
          12% { opacity: 1; }
          88% { opacity: 1; }
          100% { transform: translateX(300px) translateY(-22px); opacity: 0; }
        }
        @keyframes raySweep {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.35; }
        }
        @keyframes bellSwing {
          0%, 100% { transform: rotate(-6deg); }
          50% { transform: rotate(6deg); }
        }
        .sun { animation: sunRise 2.2s ease-out forwards, sunGlow 5s ease-in-out 2.2s infinite; }
        .bird-1 { animation: flyAcross 14s linear infinite; animation-delay: 0.5s; }
        .bird-2 { animation: flyAcrossSlow 18s linear infinite; animation-delay: 4s; }
        .bird-3 { animation: flyAcross 16s linear infinite; animation-delay: 8s; }
        .ray { animation: raySweep 4s ease-in-out infinite; }
        .bell { animation: bellSwing 2.4s ease-in-out infinite; transform-origin: top center; }
      `}</style>

      <div className="relative w-full max-w-4xl grid grid-cols-1 md:grid-cols-5 rounded-3xl overflow-hidden shadow-2xl">
        {/* LEFT — signature sunrise scene */}
        <div
          className="hidden md:block md:col-span-2 relative overflow-hidden"
          style={{ background: 'linear-gradient(180deg, #1e40af 0%, #2563eb 35%, #60a5fa 75%, #bfdbfe 100%)' }}
        >
          <div
            className="ray absolute inset-0"
            style={{
              background:
                'conic-gradient(from 200deg at 78% 30%, transparent 0deg, rgba(255,255,255,0.5) 8deg, transparent 16deg, transparent 40deg, rgba(255,255,255,0.4) 48deg, transparent 56deg, transparent 100deg, rgba(255,255,255,0.35) 108deg, transparent 116deg)'
            }}
          />

          <div className="sun absolute" style={{ top: '26%', right: '14%' }}>
            <div
              className="w-16 h-16 rounded-full"
              style={{
                background: 'radial-gradient(circle, #FFE9A8 0%, #FFD36B 55%, rgba(255,211,107,0) 75%)',
                boxShadow: '0 0 40px 12px rgba(255, 211, 107, 0.45)'
              }}
            />
          </div>

          <svg className="bird-1 absolute" style={{ top: '22%', left: '10%' }} width="18" height="10" viewBox="0 0 18 10">
            <path d="M0 6 Q4.5 0 9 6 Q13.5 0 18 6" stroke="#1e3a8a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </svg>
          <svg className="bird-2 absolute" style={{ top: '32%', left: '5%' }} width="14" height="8" viewBox="0 0 14 8">
            <path d="M0 5 Q3.5 0 7 5 Q10.5 0 14 5" stroke="#1e3a8a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          </svg>
          <svg className="bird-3 absolute" style={{ top: '18%', left: '14%' }} width="16" height="9" viewBox="0 0 16 9">
            <path d="M0 5.5 Q4 0 8 5.5 Q12 0 16 5.5" stroke="#1e3a8a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          </svg>

          <svg className="absolute bottom-[26%] left-0 w-full" height="70" viewBox="0 0 300 70" preserveAspectRatio="none">
            <path d="M0 70 L0 40 Q60 10 130 35 T300 25 L300 70 Z" fill="#93c5fd" opacity="0.55" />
          </svg>

          <svg className="absolute bottom-[26%] left-0 w-full" height="90" viewBox="0 0 300 90" preserveAspectRatio="none">
            <path
              d="M0 90 L0 55 L40 55 L40 40 L90 40 L90 55 L150 55 L150 25 L165 15 L180 25 L180 55 L260 55 L260 45 L300 45 L300 90 Z"
              fill="#1e3a8a"
              opacity="0.85"
            />
            <rect x="55" y="46" width="10" height="9" fill="#dbeafe" opacity="0.7" />
            <rect x="72" y="46" width="10" height="9" fill="#dbeafe" opacity="0.7" />
            <rect x="200" y="50" width="9" height="9" fill="#dbeafe" opacity="0.7" />
            <rect x="216" y="50" width="9" height="9" fill="#dbeafe" opacity="0.7" />
            <rect x="232" y="50" width="9" height="9" fill="#dbeafe" opacity="0.7" />
            <line x1="165" y1="15" x2="165" y2="8" stroke="#1e3a8a" strokeWidth="1.5" />
            <g className="bell" style={{ transformOrigin: '165px 8px' }}>
              <path d="M162 8 Q165 3 168 8 L169 12 L161 12 Z" fill="#FFD36B" />
            </g>
          </svg>

          <div className="absolute bottom-0 left-0 w-full h-[26%]" style={{ background: 'linear-gradient(180deg, #1e3a8a 0%, #172554 100%)' }} />

          <div className="relative h-full flex flex-col justify-between p-9">
            <div>
              <h1 className="text-3xl font-extrabold leading-tight text-white mb-2 drop-shadow-sm">
                Godamgaon
                <br />
                Vidya Vahini
              </h1>
              <div className="w-14 h-[3px] rounded-full mt-3 mb-1 bg-white/70" />
              <p className="text-blue-50 text-xs mt-3">Almost there — set your new password.</p>
            </div>
          </div>
        </div>

        {/* RIGHT — the form */}
        <div className="md:col-span-3 bg-white p-8 sm:p-10 flex flex-col justify-center">
          <div className="md:hidden mb-6 text-center">
            <div className="w-11 h-11 rounded-xl inline-flex items-center justify-center text-xl mb-2 bg-blue-600 text-white">
              💡
            </div>
            <h1 className="text-xl font-bold text-gray-800">Godamgaon Vidya Vahini</h1>
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-1">Reset Password</h2>
          <p className="text-sm text-gray-500 mb-6">Choose a new password for your account.</p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-semibold mb-1.5">New Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-semibold mb-1.5">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-lg transition disabled:opacity-50 shadow-sm hover:shadow-md"
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/login" className="text-sm text-gray-500 hover:text-blue-600 transition">
              ← Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;