import React, { useState, useEffect, useCallback } from 'react';
import './FriendSuggestions.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Fallback mock data if API is unavailable
const MOCK_SUGGESTIONS = [
  {
    _id: 'mock1',
    username: 'alex_dev',
    profilePic: '',
    bio: 'Full-stack developer & open source enthusiast',
    mutualFollowers: 3,
    followerCount: 142,
  },
  {
    _id: 'mock2',
    username: 'sarah_designs',
    profilePic: '',
    bio: 'UI/UX designer crafting beautiful experiences',
    mutualFollowers: 2,
    followerCount: 89,
  },
  {
    _id: 'mock3',
    username: 'mike_codes',
    profilePic: '',
    bio: 'Backend engineer | Node.js | Go',
    mutualFollowers: 1,
    followerCount: 67,
  },
  {
    _id: 'mock4',
    username: 'priya_tech',
    profilePic: '',
    bio: 'Tech blogger and cloud architect',
    mutualFollowers: 1,
    followerCount: 203,
  },
  {
    _id: 'mock5',
    username: 'james_ml',
    profilePic: '',
    bio: 'Machine Learning Engineer @ startup',
    mutualFollowers: 0,
    followerCount: 54,
  },
];

/**
 * FriendSuggestions Sidebar Component
 *
 * Calls GET /api/users/suggestions and displays results.
 * Falls back to mock data if the API call fails.
 */
const FriendSuggestions = () => {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [followedUsers, setFollowedUsers] = useState(new Set());
  const [mode, setMode] = useState('loading');

  const fetchSuggestions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');

      if (!token) {
        // No token — use mock data
        setSuggestions(MOCK_SUGGESTIONS);
        setMode('demo');
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_URL}/api/users/suggestions`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data.success && data.suggestions.length > 0) {
        setSuggestions(data.suggestions);
        setMode(data.mode || 'api');
      } else {
        // API returned empty — fallback to mock
        setSuggestions(MOCK_SUGGESTIONS);
        setMode('demo');
      }
    } catch (err) {
      console.warn('Friend suggestions API unavailable, using mock data:', err.message);
      setSuggestions(MOCK_SUGGESTIONS);
      setMode('demo');
      setError(null); // Don't show error to user, graceful fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSuggestions();
  }, [fetchSuggestions]);

  const handleFollow = async (userId) => {
    try {
      const token = localStorage.getItem('token');

      if (token) {
        await fetch(`${API_URL}/api/users/${userId}/follow`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      }

      setFollowedUsers((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(userId)) {
          newSet.delete(userId);
        } else {
          newSet.add(userId);
        }
        return newSet;
      });
    } catch (err) {
      console.error('Follow action failed:', err);
    }
  };

  const getInitials = (username) => {
    return username
      .split('_')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getAvatarColor = (username) => {
    const colors = [
      '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
      '#f97316', '#eab308', '#22c55e', '#14b8a6',
      '#06b6d4', '#3b82f6',
    ];
    const index = username.charCodeAt(0) % colors.length;
    return colors[index];
  };

  if (loading) {
    return (
      <div className="suggestions-sidebar" id="friend-suggestions-sidebar">
        <div className="suggestions-header">
          <h3>Suggested for You</h3>
        </div>
        <div className="suggestions-loading">
          {[1, 2, 3].map((i) => (
            <div key={i} className="suggestion-skeleton">
              <div className="skeleton-avatar"></div>
              <div className="skeleton-text">
                <div className="skeleton-line"></div>
                <div className="skeleton-line short"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="suggestions-sidebar" id="friend-suggestions-sidebar">
      <div className="suggestions-header">
        <h3>
          <span className="suggestions-icon">✨</span>
          Suggested for You
        </h3>
        {mode === 'ai' && <span className="ai-badge">AI</span>}
        {mode === 'demo' && <span className="demo-badge">Demo</span>}
        <button
          className="suggestions-refresh"
          onClick={fetchSuggestions}
          title="Refresh suggestions"
          id="refresh-suggestions-btn"
        >
          ↻
        </button>
      </div>

      {error && (
        <div className="suggestions-error">
          <p>{error}</p>
        </div>
      )}

      <div className="suggestions-list">
        {suggestions.map((user) => (
          <div
            key={user._id}
            className={`suggestion-card ${followedUsers.has(user._id) ? 'followed' : ''}`}
            id={`suggestion-${user._id}`}
          >
            <div className="suggestion-avatar-wrapper">
              {user.profilePic ? (
                <img
                  src={user.profilePic}
                  alt={user.username}
                  className="suggestion-avatar"
                />
              ) : (
                <div
                  className="suggestion-avatar-placeholder"
                  style={{ backgroundColor: getAvatarColor(user.username) }}
                >
                  {getInitials(user.username)}
                </div>
              )}
              {user.mutualFollowers > 0 && (
                <span className="mutual-badge" title={`${user.mutualFollowers} mutual`}>
                  {user.mutualFollowers}
                </span>
              )}
            </div>

            <div className="suggestion-info">
              <span className="suggestion-username">@{user.username}</span>
              {user.bio && <p className="suggestion-bio">{user.bio}</p>}
              <span className="suggestion-followers">
                {user.followerCount || 0} followers
                {user.mutualFollowers > 0 && (
                  <> · {user.mutualFollowers} mutual</>
                )}
              </span>
            </div>

            <button
              className={`follow-btn ${followedUsers.has(user._id) ? 'following' : ''}`}
              onClick={() => handleFollow(user._id)}
              id={`follow-btn-${user._id}`}
            >
              {followedUsers.has(user._id) ? 'Following' : 'Follow'}
            </button>
          </div>
        ))}
      </div>

      <button className="see-all-btn" id="see-all-suggestions-btn">
        See All Suggestions
      </button>
    </div>
  );
};

export default FriendSuggestions;
