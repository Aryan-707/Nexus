/**
 * FriendSuggestions Component Tests
 * Tests rendering, API calls, fallback behavior, and user interactions
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import FriendSuggestions from '../components/FriendSuggestions/FriendSuggestions';

// Mock fetch globally
global.fetch = jest.fn();

describe('FriendSuggestions Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  // ── Loading State ──

  test('renders loading skeletons initially', () => {
    // Don't resolve the fetch immediately
    global.fetch.mockImplementation(() => new Promise(() => {}));
    localStorage.setItem('token', 'mock_token');

    render(<FriendSuggestions />);

    const skeletons = document.querySelectorAll('.suggestion-skeleton');
    expect(skeletons.length).toBe(3);
  });

  // ── Mock/Demo Mode (No Token) ──

  test('renders mock suggestions when no auth token exists', async () => {
    // No token in localStorage
    render(<FriendSuggestions />);

    await waitFor(() => {
      expect(screen.getByText('Demo')).toBeInTheDocument();
    });

    // Should show mock users
    await waitFor(() => {
      expect(screen.getByText('@alex_dev')).toBeInTheDocument();
      expect(screen.getByText('@sarah_designs')).toBeInTheDocument();
    });
  });

  test('renders the sidebar header', async () => {
    render(<FriendSuggestions />);

    await waitFor(() => {
      expect(screen.getByText('Suggested for You')).toBeInTheDocument();
    });
  });

  // ── API Success ──

  test('renders suggestions from API response', async () => {
    localStorage.setItem('token', 'valid_test_token');

    const apiResponse = {
      success: true,
      mode: 'mock',
      count: 2,
      suggestions: [
        {
          _id: 'user1',
          username: 'api_user_one',
          profilePic: '',
          bio: 'Test user one',
          mutualFollowers: 3,
          followerCount: 100,
        },
        {
          _id: 'user2',
          username: 'api_user_two',
          profilePic: '',
          bio: 'Test user two',
          mutualFollowers: 1,
          followerCount: 50,
        },
      ],
    };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => apiResponse,
    });

    render(<FriendSuggestions />);

    await waitFor(() => {
      expect(screen.getByText('@api_user_one')).toBeInTheDocument();
      expect(screen.getByText('@api_user_two')).toBeInTheDocument();
    });
  });

  // ── API Failure (Graceful Fallback) ──

  test('falls back to mock data on API error', async () => {
    localStorage.setItem('token', 'valid_test_token');

    global.fetch.mockRejectedValueOnce(new Error('Network error'));

    render(<FriendSuggestions />);

    // Should gracefully show mock data
    await waitFor(() => {
      expect(screen.getByText('@alex_dev')).toBeInTheDocument();
    });

    // Should NOT show an error message to the user
    expect(screen.queryByText('Network error')).not.toBeInTheDocument();
  });

  test('falls back to mock data on non-200 response', async () => {
    localStorage.setItem('token', 'valid_test_token');

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    render(<FriendSuggestions />);

    await waitFor(() => {
      expect(screen.getByText('@alex_dev')).toBeInTheDocument();
    });
  });

  // ── Follow Button ──

  test('toggles follow button state on click', async () => {
    render(<FriendSuggestions />);

    await waitFor(() => {
      expect(screen.getByText('@alex_dev')).toBeInTheDocument();
    });

    // Find and click a follow button
    const followButtons = screen.getAllByText('Follow');
    expect(followButtons.length).toBeGreaterThan(0);

    fireEvent.click(followButtons[0]);

    await waitFor(() => {
      const followingButtons = screen.getAllByText('Following');
      expect(followingButtons.length).toBeGreaterThan(0);
    });
  });

  // ── Refresh Button ──

  test('renders refresh button', async () => {
    render(<FriendSuggestions />);

    await waitFor(() => {
      const refreshBtn = document.getElementById('refresh-suggestions-btn');
      expect(refreshBtn).toBeInTheDocument();
    });
  });

  // ── See All Button ──

  test('renders "See All Suggestions" button', async () => {
    render(<FriendSuggestions />);

    await waitFor(() => {
      expect(screen.getByText('See All Suggestions')).toBeInTheDocument();
    });
  });

  // ── Bio Display ──

  test('displays user bios', async () => {
    render(<FriendSuggestions />);

    await waitFor(() => {
      expect(
        screen.getByText('Full-stack developer & open source enthusiast')
      ).toBeInTheDocument();
    });
  });

  // ── Follower Count ──

  test('displays follower counts', async () => {
    render(<FriendSuggestions />);

    await waitFor(() => {
      expect(screen.getByText(/142 followers/)).toBeInTheDocument();
    });
  });
});
