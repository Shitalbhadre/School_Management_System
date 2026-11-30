// src/pages/public/HomePage.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api';

const HomePage = () => {
  const navigate = useNavigate();
  const [content, setContent] = useState({
    thoughts: [],
    videos: [],
    successStories: [],
    announcements: []
  });
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetchHomeContent();
  }, []);

  const fetchHomeContent = async () => {
    try {
      const response = await API.get('/content/home-content');
      setContent(response.data.data);
    } catch (error) {
      console.error('Failed to fetch content:', error);
    } finally {
      setLoading(false);
    }
  };

  const getYouTubeVideoId = (url) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  const hasContent =
    (content.thoughts && content.thoughts.length > 0) ||
    (content.announcements && content.announcements.length > 0) ||
    (content.videos && content.videos.length > 0) ||
    (content.successStories && content.successStories.length > 0);

  return (
    <div className="min-h-screen bg-[#f5faff]">
      {/* ── Navbar ─────────────────────────────────────────────── */}
      <nav className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-lg shrink-0">
                🏫
              </div>
              <span className="font-extrabold text-gray-800 text-sm sm:text-base lg:text-lg leading-tight truncate">
                Godamgaon Vidya Vahini
              </span>
            </div>

            {/* Desktop actions */}
            <div className="hidden sm:flex gap-3 shrink-0">
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-2 text-blue-600 hover:text-blue-700 font-semibold text-sm transition rounded-lg hover:bg-blue-50"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/register')}
                className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold text-sm transition shadow-sm"
              >
                Register
              </button>
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="sm:hidden w-9 h-9 flex items-center justify-center rounded-lg hover:bg-gray-100 transition shrink-0"
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>

          {/* Mobile menu */}
          {menuOpen && (
            <div className="sm:hidden pb-4 flex flex-col gap-2 border-t border-gray-100 pt-3">
              <button
                onClick={() => { setMenuOpen(false); navigate('/login'); }}
                className="w-full text-left px-4 py-2.5 text-blue-600 font-semibold text-sm rounded-lg hover:bg-blue-50 transition"
              >
                Login
              </button>
              <button
                onClick={() => { setMenuOpen(false); navigate('/register'); }}
                className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg font-semibold text-sm transition text-center"
              >
                Register
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden text-white py-14 sm:py-20 lg:py-28 px-4"
        style={{ background: 'linear-gradient(180deg, #1e40af 0%, #2563eb 45%, #60a5fa 100%)' }}
      >
        <div
          className="absolute top-8 right-8 sm:right-16 w-24 h-24 sm:w-40 sm:h-40 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(255,224,130,0.55), rgba(255,224,130,0) 70%)' }}
        />
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, white 1px, transparent 1px), radial-gradient(circle at 65% 75%, white 1px, transparent 1px)',
            backgroundSize: '32px 32px'
          }}
        />

        <div className="relative max-w-4xl mx-auto text-center">
          <p className="text-blue-100 font-semibold text-xs sm:text-sm uppercase tracking-widest mb-3 sm:mb-4">
            ZP School Godamgaon
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold mb-4 sm:mb-5 leading-tight text-balance">
            Godamgaon Vidya Vahini
          </h1>
          <p className="text-blue-50 text-base sm:text-lg md:text-xl mb-8 sm:mb-9 max-w-2xl mx-auto leading-relaxed text-balance">
            Empowering students, supporting parents, and enabling teachers to build a brighter future together.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center px-4 sm:px-0">
            <button
              onClick={() => navigate('/register')}
              className="px-7 py-3.5 bg-white text-blue-700 rounded-xl font-bold hover:bg-blue-50 transition shadow-lg hover:shadow-xl active:scale-[0.98]"
            >
              Join Our Community
            </button>
            <button
              onClick={() => navigate('/login')}
              className="px-7 py-3.5 bg-white/10 border-2 border-white/40 text-white rounded-xl font-bold hover:bg-white/20 transition backdrop-blur-sm active:scale-[0.98]"
            >
              Already a Member? Login
            </button>
          </div>
        </div>
      </section>

      {loading && (
        <div className="flex justify-center items-center py-20">
          <div className="flex items-center gap-3 text-gray-500">
            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            <span className="text-sm font-medium">Loading content...</span>
          </div>
        </div>
      )}

      {!loading && (
        <>
          {/* Daily Thought */}
          {content.thoughts?.length > 0 && (
            <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
              <div className="max-w-7xl mx-auto">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-3 text-gray-800">
                  Thought of the Day
                </h2>
                <div className="w-14 h-1 bg-blue-500 rounded-full mx-auto mb-10" />
                {/* flex-wrap + fixed card width means 1 or 2 items center instead of
                    stretching awkwardly across a 3-column grid */}
                <div className="flex flex-wrap justify-center gap-5 sm:gap-6">
                  {content.thoughts.slice(0, 3).map((thought) => (
                    <div
                      key={thought._id}
                      className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)] max-w-sm bg-white rounded-2xl shadow-sm hover:shadow-lg p-6 border-l-4 border-blue-500 transition duration-300 hover:-translate-y-1"
                    >
                      <p className="text-gray-700 italic mb-4 leading-relaxed break-words">"{thought.content}"</p>
                      <p className="text-sm font-semibold text-blue-700">— {thought.author}</p>
                      <p className="text-xs text-gray-400 mt-1.5">
                        {new Date(thought.date || thought.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Announcements */}
          {content.announcements?.length > 0 && (
            <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 bg-amber-50">
              <div className="max-w-4xl mx-auto">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-3 text-gray-800">
                  Latest Announcements
                </h2>
                <div className="w-14 h-1 bg-amber-400 rounded-full mx-auto mb-10" />
                <div className="space-y-4">
                  {content.announcements.slice(0, 5).map((announcement) => (
                    <div
                      key={announcement._id}
                      className="bg-white rounded-xl shadow-sm hover:shadow-md p-5 sm:p-6 border-l-4 border-amber-400 transition"
                    >
                      <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2 break-words">
                        {announcement.title}
                      </h3>
                      <p className="text-gray-600 mb-3 leading-relaxed break-words">{announcement.content}</p>
                      <p className="text-xs text-gray-400">
                        Posted {new Date(announcement.date || announcement.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Videos */}
          {content.videos?.length > 0 && (
            <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
              <div className="max-w-7xl mx-auto">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-3 text-gray-800">
                  Motivational Videos
                </h2>
                <div className="w-14 h-1 bg-blue-500 rounded-full mx-auto mb-10" />
                {/* Same flex-wrap trick: a single video is centered at a natural
                    card width instead of being stretched full-bleed by a grid column */}
                <div className="flex flex-wrap justify-center gap-6 sm:gap-8">
                  {content.videos.map((video) => {
                    const videoId = getYouTubeVideoId(video.url);
                    return (
                      <div
                        key={video._id}
                        className="w-full sm:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.34rem)] max-w-md bg-white rounded-2xl shadow-sm hover:shadow-lg overflow-hidden transition duration-300 hover:-translate-y-1"
                      >
                        <div className="relative aspect-video bg-gray-100">
                          {videoId ? (
                            <iframe
                              className="absolute inset-0 w-full h-full"
                              src={`https://www.youtube.com/embed/${videoId}`}
                              title={video.title}
                              frameBorder="0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              loading="lazy"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
                              Video unavailable
                            </div>
                          )}
                        </div>
                        <div className="p-4 sm:p-5">
                          <h3 className="font-bold text-gray-800 mb-1.5 break-words">{video.title}</h3>
                          <p className="text-sm text-gray-600 leading-relaxed break-words">{video.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Success Stories */}
          {content.successStories?.length > 0 && (
            <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 bg-emerald-50">
              <div className="max-w-7xl mx-auto">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-3 text-gray-800">
                  Success Stories
                </h2>
                <div className="w-14 h-1 bg-emerald-500 rounded-full mx-auto mb-10" />
                <div className="flex flex-wrap justify-center gap-6 sm:gap-8">
                  {content.successStories.map((story) => (
                    <div
                      key={story._id}
                      className="w-full lg:w-[calc(50%-1rem)] max-w-xl bg-white rounded-2xl shadow-sm hover:shadow-lg p-6 sm:p-8 transition"
                    >
                      <div className="flex items-start gap-4">
                        <div className="shrink-0">
                          {story.photo ? (
                            <img
                              src={story.photo}
                              alt={story.studentName}
                              loading="lazy"
                              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-4 border-emerald-500"
                            />
                          ) : (
                            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-emerald-500 flex items-center justify-center text-white text-xl sm:text-2xl font-bold">
                              {story.studentName.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-1 break-words">
                            {story.studentName}
                          </h3>
                          <p className="text-emerald-600 font-semibold text-sm mb-2.5">{story.achievement}</p>
                          <p className="text-gray-700 text-sm leading-relaxed mb-2.5 break-words">{story.story}</p>
                          <p className="text-xs text-gray-500">
                            Batch: {story.batch} &middot; {story.currentStatus}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {!hasContent && (
            <div className="py-10 text-center text-sm text-gray-400 px-4">
              More updates from the school will appear here soon.
            </div>
          )}
        </>
      )}

      {/* ── Features ───────────────────────────────────────────── */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-3 text-gray-800">
            Why Choose Our School?
          </h2>
          <div className="w-14 h-1 bg-blue-500 rounded-full mx-auto mb-12" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-6">
            {[
              { icon: '📚', title: 'Quality Education', desc: "Experienced teachers and a curriculum built for every child's holistic growth." },
              { icon: '🤝', title: 'Parent Involvement', desc: "Stay connected to your child's attendance, marks, and homework in real time." },
              { icon: '🏆', title: 'Proven Results', desc: 'A track record of student achievement, from the classroom to the future.' }
            ].map((f) => (
              <div key={f.title} className="text-center px-4">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center text-3xl mx-auto mb-4">
                  {f.icon}
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">{f.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="bg-[#0f1f3d] text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-10">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-sm shrink-0">🏫</div>
              <span className="font-bold">Godamgaon Vidya Vahini</span>
            </div>
            <p className="text-blue-200/70 text-sm leading-relaxed">
              Empowering education through technology and dedication.
            </p>
          </div>
          <div>
            <h3 className="font-bold mb-3 text-sm uppercase tracking-wide text-blue-100">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <button onClick={() => navigate('/login')} className="text-blue-200/70 hover:text-white text-sm transition">
                  Login
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/register')} className="text-blue-200/70 hover:text-white text-sm transition">
                  Register
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="font-bold mb-3 text-sm uppercase tracking-wide text-blue-100">Contact Us</h3>
            <p className="text-blue-200/70 text-sm leading-relaxed break-words">
              📧 info@school.com
              <br />
              📞 +91 00000 00000
              <br />
              📍 Godamgaon, Maharashtra
            </p>
          </div>
        </div>
        <div className="border-t border-white/10 mt-8 pt-6 text-center text-blue-200/50 text-xs">
          &copy; {new Date().getFullYear()} Godamgaon Vidya Vahini. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default HomePage;