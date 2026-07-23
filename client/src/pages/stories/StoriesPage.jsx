import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { storiesLoaded, storyAdded, storyRemoved } from '../../redux/storiesSlice';
import socket from '../../socket';
import './StoriesPage.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const StoriesPage = () => {
  const dispatch = useDispatch();
  const stories = useSelector((state) => state.stories.items);
  const [content, setContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');

  // Fetch active stories on mount and wire Socket.io for realtime sync
  useEffect(() => {
    const fetchStories = async () => {
      try {
        const res = await fetch(`${API_URL}/api/stories`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (data.success) dispatch(storiesLoaded(data.stories));
      } catch (_) {}
    };

    fetchStories();

    if (!socket.connected) socket.connect();

    // Realtime: another user posted a story
    socket.on('story_created', (story) => dispatch(storyAdded(story)));
    // Realtime: a story was deleted
    socket.on('story_deleted', (id) => dispatch(storyRemoved(id)));

    return () => {
      socket.off('story_created');
      socket.off('story_deleted');
    };
  }, [dispatch, token]);

  const handlePost = async () => {
    if (!content.trim()) return;
    setPosting(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/stories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: content.trim() }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      // Server broadcasts story_created via Socket.io — Redux updates automatically
      setContent('');
    } catch (err) {
      setError(err.message || 'Failed to post story.');
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (storyId) => {
    try {
      await fetch(`${API_URL}/api/stories/${storyId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      // Server broadcasts story_deleted via Socket.io — Redux updates automatically
    } catch (_) {}
  };

  const timeAgo = (dateStr) => {
    const diff = (Date.now() - new Date(dateStr)) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  };

  return (
    <div className="stories-page">
      <div className="stories-header">
        <h1>Stories</h1>
        <p className="stories-subtitle">Transient moments — auto-expire after 24 hours</p>
      </div>

      {/* Compose */}
      <div className="story-compose" id="story-compose">
        <textarea
          id="story-input"
          placeholder="Share a moment… (max 280 characters)"
          maxLength={280}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
        />
        <div className="compose-footer">
          <span className="char-count">{content.length}/280</span>
          {error && <span className="compose-error">{error}</span>}
          <button
            id="post-story-btn"
            onClick={handlePost}
            disabled={posting || !content.trim()}
          >
            {posting ? 'Posting…' : 'Post Story'}
          </button>
        </div>
      </div>

      {/* Stories feed */}
      <div className="stories-feed">
        {stories.length === 0 && (
          <div className="stories-empty">
            <p>No active stories. Be the first to share one!</p>
          </div>
        )}
        {stories.map((story) => (
          <div key={story._id} className="story-card" id={`story-${story._id}`}>
            <div className="story-card-header">
              <div className="story-card-avatar">
                {story.user?.username?.[0]?.toUpperCase() || '?'}
              </div>
              <div>
                <span className="story-card-author">@{story.user?.username}</span>
                <span className="story-card-time">{timeAgo(story.createdAt)}</span>
              </div>
              {story.user?._id === user._id && (
                <button
                  className="story-delete-btn"
                  id={`delete-story-${story._id}`}
                  onClick={() => handleDelete(story._id)}
                  title="Delete story"
                >
                  ✕
                </button>
              )}
            </div>
            <p className="story-card-content">{story.content}</p>
            <div className="story-ttl-badge">⏱ Expires in 24h</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StoriesPage;
