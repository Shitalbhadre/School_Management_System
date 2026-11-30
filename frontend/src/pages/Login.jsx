// src/pages/Login.jsx
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const QUOTES = [
  { text: "Education is the most powerful weapon which you can use to change the world.", by: "Nelson Mandela" },
  { text: "The beautiful thing about learning is that no one can take it away from you.", by: "B.B. King" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", by: "Robert Collier" },
  { text: "A teacher affects eternity; they can never tell where their influence stops.", by: "Henry Adams" },
  { text: "Believe you can and you're halfway there.", by: "Theodore Roosevelt" }
];

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [quoteVisible, setQuoteVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteVisible(false);
      setTimeout(() => {
        setQuoteIndex((i) => (i + 1) % QUOTES.length);
        setQuoteVisible(true);
      }, 400);
    }, 4800);
    return () => clearInterval(interval);
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('http://localhost:5000/api/auth/login', formData);

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      const userRole = response.data.user.role;
      if (userRole === 'admin') {
        navigate('/admin/dashboard');
      } else if (userRole === 'teacher') {
        navigate('/teacher/dashboard');
      } else if (userRole === 'parent') {
        navigate('/parent/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quote = QUOTES[quoteIndex];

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
        {/* LEFT — the signature scene: sunrise over the school */}
        <div
          className="hidden md:block md:col-span-2 relative overflow-hidden"
          style={{ background: 'linear-gradient(180deg, #1e40af 0%, #2563eb 35%, #60a5fa 75%, #bfdbfe 100%)' }}
        >
          {/* light rays */}
          <div
            className="ray absolute inset-0"
            style={{
              background:
                'conic-gradient(from 200deg at 78% 30%, transparent 0deg, rgba(255,255,255,0.5) 8deg, transparent 16deg, transparent 40deg, rgba(255,255,255,0.4) 48deg, transparent 56deg, transparent 100deg, rgba(255,255,255,0.35) 108deg, transparent 116deg)'
            }}
          />

          {/* sun */}
          <div className="sun absolute" style={{ top: '26%', right: '14%' }}>
            <div
              className="w-16 h-16 rounded-full"
              style={{
                background: 'radial-gradient(circle, #FFE9A8 0%, #FFD36B 55%, rgba(255,211,107,0) 75%)',
                boxShadow: '0 0 40px 12px rgba(255, 211, 107, 0.45)'
              }}
            />
          </div>

          {/* birds */}
          <svg className="bird-1 absolute" style={{ top: '22%', left: '10%' }} width="18" height="10" viewBox="0 0 18 10">
            <path d="M0 6 Q4.5 0 9 6 Q13.5 0 18 6" stroke="#1e3a8a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </svg>
          <svg className="bird-2 absolute" style={{ top: '32%', left: '5%' }} width="14" height="8" viewBox="0 0 14 8">
            <path d="M0 5 Q3.5 0 7 5 Q10.5 0 14 5" stroke="#1e3a8a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          </svg>
          <svg className="bird-3 absolute" style={{ top: '18%', left: '14%' }} width="16" height="9" viewBox="0 0 16 9">
            <path d="M0 5.5 Q4 0 8 5.5 Q12 0 16 5.5" stroke="#1e3a8a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          </svg>

          {/* distant hills */}
          <svg className="absolute bottom-[26%] left-0 w-full" height="70" viewBox="0 0 300 70" preserveAspectRatio="none">
            <path d="M0 70 L0 40 Q60 10 130 35 T300 25 L300 70 Z" fill="#93c5fd" opacity="0.55" />
          </svg>

          {/* school building silhouette */}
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
            {/* bell tower */}
            <line x1="165" y1="15" x2="165" y2="8" stroke="#1e3a8a" strokeWidth="1.5" />
            <g className="bell" style={{ transformOrigin: '165px 8px' }}>
              <path d="M162 8 Q165 3 168 8 L169 12 L161 12 Z" fill="#FFD36B" />
            </g>
          </svg>

          {/* ground */}
          <div className="absolute bottom-0 left-0 w-full h-[26%]" style={{ background: 'linear-gradient(180deg, #1e3a8a 0%, #172554 100%)' }} />

          {/* text content */}
          <div className="relative h-full flex flex-col justify-between p-9">
            <div>
              <h1 className="text-3xl font-extrabold leading-tight text-white mb-2 drop-shadow-sm">
                Godamgaon
                <br />
                Vidya Vahini
              </h1>
              <div className="w-14 h-[3px] rounded-full mt-3 mb-1 bg-white/70" />
              <p className="text-blue-50 text-xs mt-3">Every morning, a new day of learning begins.</p>
            </div>

            <div>
              <p className="text-blue-100 text-[11px] font-semibold uppercase tracking-wider mb-2">Thought for today</p>
              <div className="transition-opacity duration-400" style={{ opacity: quoteVisible ? 1 : 0 }}>
                <p className="text-white text-sm leading-relaxed mb-1.5">"{quote.text}"</p>
                <p className="text-blue-200 text-xs font-semibold">— {quote.by}</p>
              </div>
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

          <h2 className="text-2xl font-bold text-gray-800 mb-1">Welcome back</h2>
          <p className="text-sm text-gray-500 mb-6">Sign in to continue to your dashboard.</p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-semibold mb-1.5">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                required
              />
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-semibold mb-1.5">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                required
              />
            </div>

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-lg transition disabled:opacity-50 shadow-sm hover:shadow-md"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/register" className="text-sm text-gray-500 hover:text-blue-600 transition">
              Don't have an account?{' '}
              <span className="font-semibold text-blue-600">Register as Parent</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;