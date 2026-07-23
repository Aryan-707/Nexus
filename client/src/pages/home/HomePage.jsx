import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import FriendSuggestions from '../../components/FriendSuggestions/FriendSuggestions';
import socket from '../../socket';
import { presenceUpdated } from '../../redux/presenceSlice';
import { storyAdded, storyRemoved } from '../../redux/storiesSlice';
import { useDispatch } from 'react-redux';
import './HomePage.css';

const HomePage = () => {
  const dispatch = useDispatch();
  const onlineUsers = useSelector((state) => state.presence.onlineUsers);
  const stories = useSelector((state) => state.stories.items);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    if (!socket.connected) socket.connect();

    // Announce presence
    socket.emit('presence_update', user._id);

    // Listen for presence changes from other users
    socket.on('presence_update', (users) => dispatch(presenceUpdated(users)));

    // Listen for story events
    socket.on('story_created', (story) => dispatch(storyAdded(story)));
    socket.on('story_deleted', (id) => dispatch(storyRemoved(id)));

    return () => {
      socket.off('presence_update');
      socket.off('story_created');
      socket.off('story_deleted');
    };
  }, [dispatch, user._id]);

  return (
    <div className="home-layout">
      <main className="home-main">
        <div className="home-hero">
          <h1>Welcome back, <span className="username-highlight">{user.username || 'there'}</span></h1>
          <p className="home-subtitle">What's happening on Nexus today?</p>
        </div>

        <div className="home-stats">
          <div className="stat-card" id="online-users-stat">
            <div className="stat-dot online" />
            <span className="stat-value">{onlineUsers.length}</span>
            <span className="stat-label">Online now</span>
          </div>
          <div className="stat-card" id="active-stories-stat">
            <span className="stat-emoji">📖</span>
            <span className="stat-value">{stories.length}</span>
            <span className="stat-label">Active stories</span>
          </div>
        </div>

        <div className="home-actions">
          <Link to="/chat" className="action-card" id="open-chat-link">
            <span className="action-icon">💬</span>
            <div>
              <strong>Messages</strong>
              <p>Start a realtime conversation</p>
            </div>
          </Link>
          <Link to="/stories" className="action-card" id="open-stories-link">
            <span className="action-icon">✨</span>
            <div>
              <strong>Stories</strong>
              <p>Share a transient moment</p>
            </div>
          </Link>
        </div>

        {stories.length > 0 && (
          <div className="stories-strip">
            <h3>Active Stories</h3>
            <div className="stories-list">
              {stories.slice(0, 6).map((story) => (
                <div key={story._id} className="story-pill" id={`story-${story._id}`}>
                  <div className="story-avatar">{story.user?.username?.[0]?.toUpperCase() || '?'}</div>
                  <div className="story-preview">
                    <span className="story-author">@{story.user?.username}</span>
                    <span className="story-text">{story.content.slice(0, 60)}{story.content.length > 60 ? '…' : ''}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <aside className="home-sidebar">
        <FriendSuggestions />
      </aside>
    </div>
  );
};

export default HomePage;
