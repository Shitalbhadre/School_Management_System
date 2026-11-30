// src/pages/admin/ManageContent.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../../components/Navbar';
import API from '../../../utils/api';

const ManageContent = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [activeTab, setActiveTab] = useState('thoughts');
  const [loading, setLoading] = useState(false);

  // Form states
  const [thoughtForm, setThoughtForm] = useState({ content: '', author: '' });
  const [videoForm, setVideoForm] = useState({ title: '', url: '', description: '' });
  const [storyForm, setStoryForm] = useState({
    studentName: '',
    batch: '',
    achievement: '',
    story: '',
    currentStatus: '',
    photo: ''
  });
  const [announcementForm, setAnnouncementForm] = useState({ title: '', content: '' });

  // Content lists
  const [thoughts, setThoughts] = useState([]);
  const [videos, setVideos] = useState([]);
  const [stories, setStories] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    fetchAllContent();
  }, []);

  const fetchAllContent = async () => {
    try {
      const [thoughtsRes, videosRes, storiesRes, announcementsRes] = await Promise.all([
        API.get('/content/thoughts'),
        API.get('/content/videos'),
        API.get('/content/success-stories'),
        API.get('/content/announcements')
      ]);
      setThoughts(thoughtsRes.data.data);
      setVideos(videosRes.data.data);
      setStories(storiesRes.data.data);
      setAnnouncements(announcementsRes.data.data);
    } catch (error) {
      console.error('Failed to fetch content:', error);
    }
  };

  const handleAddThought = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/content/thoughts', thoughtForm);
      alert('Thought added successfully!');
      setThoughtForm({ content: '', author: '' });
      fetchAllContent();
    } catch (error) {
      alert('Failed to add thought');
    } finally {
      setLoading(false);
    }
  };

  const handleAddVideo = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/content/videos', videoForm);
      alert('Video added successfully!');
      setVideoForm({ title: '', url: '', description: '' });
      fetchAllContent();
    } catch (error) {
      alert('Failed to add video');
    } finally {
      setLoading(false);
    }
  };

  const handleAddStory = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/content/success-stories', storyForm);
      alert('Success story added!');
      setStoryForm({
        studentName: '',
        batch: '',
        achievement: '',
        story: '',
        currentStatus: '',
        photo: ''
      });
      fetchAllContent();
    } catch (error) {
      alert('Failed to add story');
    } finally {
      setLoading(false);
    }
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/content/announcements', announcementForm);
      alert('Announcement added successfully!');
      setAnnouncementForm({ title: '', content: '' });
      fetchAllContent();
    } catch (error) {
      alert('Failed to add announcement');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (type, id) => {
    if (!window.confirm('Are you sure you want to delete this?')) return;
    try {
      await API.delete(`/content/${type}/${id}`);
      alert('Deleted successfully!');
      fetchAllContent();
    } catch (error) {
      alert('Failed to delete');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar title="Manage Homepage Content" user={user} />

      <div className="max-w-7xl mx-auto p-8">
        <button
          onClick={() => navigate('/admin/dashboard')}
          className="mb-6 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
        >
          ← Back to Dashboard
        </button>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-lg mb-8">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab('thoughts')}
              className={`flex-1 py-4 px-6 font-semibold ${
                activeTab === 'thoughts'
                  ? 'border-b-4 border-blue-500 text-blue-600'
                  : 'text-gray-600'
              }`}
            >
              💭 Daily Thoughts
            </button>
            <button
              onClick={() => setActiveTab('videos')}
              className={`flex-1 py-4 px-6 font-semibold ${
                activeTab === 'videos'
                  ? 'border-b-4 border-blue-500 text-blue-600'
                  : 'text-gray-600'
              }`}
            >
              🎬 Videos
            </button>
            <button
              onClick={() => setActiveTab('stories')}
              className={`flex-1 py-4 px-6 font-semibold ${
                activeTab === 'stories'
                  ? 'border-b-4 border-blue-500 text-blue-600'
                  : 'text-gray-600'
              }`}
            >
              🌟 Success Stories
            </button>
            <button
              onClick={() => setActiveTab('announcements')}
              className={`flex-1 py-4 px-6 font-semibold ${
                activeTab === 'announcements'
                  ? 'border-b-4 border-blue-500 text-blue-600'
                  : 'text-gray-600'
              }`}
            >
              📢 Announcements
            </button>
          </div>

          {/* Daily Thoughts Tab */}
          {activeTab === 'thoughts' && (
            <div className="p-8">
              <h2 className="text-2xl font-bold mb-6">Add Daily Thought</h2>
              <form onSubmit={handleAddThought} className="space-y-4 mb-8">
                <textarea
                  placeholder="Enter thought/quote"
                  value={thoughtForm.content}
                  onChange={(e) => setThoughtForm({ ...thoughtForm, content: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  rows="3"
                  required
                />
                <input
                  type="text"
                  placeholder="Author name"
                  value={thoughtForm.author}
                  onChange={(e) => setThoughtForm({ ...thoughtForm, author: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {loading ? 'Adding...' : 'Add Thought'}
                </button>
              </form>

              <h3 className="text-xl font-bold mb-4">Existing Thoughts</h3>
              <div className="space-y-4">
                {thoughts.map((thought) => (
                  <div key={thought._id} className="bg-gray-50 p-4 rounded-lg flex justify-between items-start">
                    <div>
                      <p className="italic">"{thought.content}"</p>
                      <p className="text-sm text-gray-600 mt-2">- {thought.author}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(thought.date).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete('thoughts', thought._id)}
                      className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Videos Tab */}
          {activeTab === 'videos' && (
            <div className="p-8">
              <h2 className="text-2xl font-bold mb-6">Add Motivational Video</h2>
              <form onSubmit={handleAddVideo} className="space-y-4 mb-8">
                <input
                  type="text"
                  placeholder="Video title"
                  value={videoForm.title}
                  onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  required
                />
                <input
                  type="url"
                  placeholder="YouTube URL"
                  value={videoForm.url}
                  onChange={(e) => setVideoForm({ ...videoForm, url: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  required
                />
                <textarea
                  placeholder="Description"
                  value={videoForm.description}
                  onChange={(e) => setVideoForm({ ...videoForm, description: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  rows="2"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {loading ? 'Adding...' : 'Add Video'}
                </button>
              </form>

              <h3 className="text-xl font-bold mb-4">Existing Videos</h3>
              <div className="space-y-4">
                {videos.map((video) => (
                  <div key={video._id} className="bg-gray-50 p-4 rounded-lg flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{video.title}</h4>
                      <p className="text-sm text-gray-600">{video.description}</p>
                      <a href={video.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm">
                        {video.url}
                      </a>
                    </div>
                    <button
                      onClick={() => handleDelete('videos', video._id)}
                      className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Success Stories Tab */}
          {activeTab === 'stories' && (
            <div className="p-8">
              <h2 className="text-2xl font-bold mb-6">Add Success Story</h2>
              <form onSubmit={handleAddStory} className="space-y-4 mb-8">
                <input
                  type="text"
                  placeholder="Student name"
                  value={storyForm.studentName}
                  onChange={(e) => setStoryForm({ ...storyForm, studentName: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  required
                />
                <input
                  type="text"
                  placeholder="Batch (e.g., 2020-2024)"
                  value={storyForm.batch}
                  onChange={(e) => setStoryForm({ ...storyForm, batch: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  required
                />
                <input
                  type="text"
                  placeholder="Achievement (e.g., IIT JEE AIR 100)"
                  value={storyForm.achievement}
                  onChange={(e) => setStoryForm({ ...storyForm, achievement: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  required
                />
                <textarea
                  placeholder="Success story"
                  value={storyForm.story}
                  onChange={(e) => setStoryForm({ ...storyForm, story: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  rows="4"
                  required
                />
                <input
                  type="text"
                  placeholder="Current status (e.g., Student at IIT Delhi)"
                  value={storyForm.currentStatus}
                  onChange={(e) => setStoryForm({ ...storyForm, currentStatus: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  required
                />
                <input
                  type="url"
                  placeholder="Photo URL (optional)"
                  value={storyForm.photo}
                  onChange={(e) => setStoryForm({ ...storyForm, photo: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {loading ? 'Adding...' : 'Add Story'}
                </button>
              </form>

              <h3 className="text-xl font-bold mb-4">Existing Stories</h3>
              <div className="space-y-4">
                {stories.map((story) => (
                  <div key={story._id} className="bg-gray-50 p-4 rounded-lg flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-lg">{story.studentName}</h4>
                      <p className="text-green-600 font-medium">{story.achievement}</p>
                      <p className="text-sm text-gray-600 mt-2">{story.story}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        Batch: {story.batch} | {story.currentStatus}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete('success-stories', story._id)}
                      className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Announcements Tab */}
          {activeTab === 'announcements' && (
            <div className="p-8">
              <h2 className="text-2xl font-bold mb-6">Add Announcement</h2>
              <form onSubmit={handleAddAnnouncement} className="space-y-4 mb-8">
                <input
                  type="text"
                  placeholder="Announcement title"
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  required
                />
                <textarea
                  placeholder="Announcement content"
                  value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                  className="w-full p-3 border rounded-lg"
                  rows="4"
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {loading ? 'Adding...' : 'Add Announcement'}
                </button>
              </form>

              <h3 className="text-xl font-bold mb-4">Existing Announcements</h3>
              <div className="space-y-4">
                {announcements.map((announcement) => (
                  <div key={announcement._id} className="bg-gray-50 p-4 rounded-lg flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-lg">{announcement.title}</h4>
                      <p className="text-gray-600 mt-2">{announcement.content}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(announcement.date).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete('announcements', announcement._id)}
                      className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageContent;