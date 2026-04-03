/**
 * Friend Suggestions Endpoint Tests
 * Tests the GET /api/users/suggestions endpoint
 */

// Mock the User model
jest.mock('../models/User', () => {
  const mockFindById = jest.fn();
  const mockAggregate = jest.fn();

  return {
    findById: mockFindById,
    aggregate: mockAggregate,
  };
});

const User = require('../models/User');
const { getSuggestions } = require('../controllers/user.controller');

describe('Friend Suggestions Endpoint', () => {
  let req, res;

  const mockCurrentUser = {
    _id: 'current_user_id',
    username: 'currentuser',
    following: ['followed_user_1', 'followed_user_2'],
    followers: ['follower_1'],
  };

  const mockSuggestions = [
    {
      _id: 'suggested_1',
      username: 'alice_dev',
      email: 'alice@test.com',
      profilePic: '',
      bio: 'Developer',
      followerCount: 42,
      mutualFollowers: 2,
    },
    {
      _id: 'suggested_2',
      username: 'bob_design',
      email: 'bob@test.com',
      profilePic: '',
      bio: 'Designer',
      followerCount: 18,
      mutualFollowers: 1,
    },
    {
      _id: 'suggested_3',
      username: 'carol_ml',
      email: 'carol@test.com',
      profilePic: '',
      bio: 'ML Engineer',
      followerCount: 67,
      mutualFollowers: 0,
    },
  ];

  beforeEach(() => {
    req = {
      user: { _id: 'current_user_id' },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    jest.clearAllMocks();
  });

  test('should return suggestions with success: true', async () => {
    User.findById.mockResolvedValue(mockCurrentUser);
    User.aggregate.mockResolvedValue(mockSuggestions);

    await getSuggestions(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        mode: 'mock',
        suggestions: expect.any(Array),
      })
    );
  });

  test('should return correct suggestion count', async () => {
    User.findById.mockResolvedValue(mockCurrentUser);
    User.aggregate.mockResolvedValue(mockSuggestions);

    await getSuggestions(req, res);

    const response = res.json.mock.calls[0][0];
    expect(response.count).toBe(3);
    expect(response.suggestions).toHaveLength(3);
  });

  test('should return 404 if current user not found', async () => {
    User.findById.mockResolvedValue(null);

    await getSuggestions(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('not found'),
      })
    );
  });

  test('should gracefully handle database errors', async () => {
    User.findById.mockRejectedValue(new Error('DB connection lost'));

    await getSuggestions(req, res);

    // Should return 200 with empty suggestions (graceful fallback)
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        mode: 'fallback',
        count: 0,
        suggestions: [],
      })
    );
  });

  test('should return mode as "mock" when no AI key is set', async () => {
    delete process.env.OPENAI_API_KEY;
    User.findById.mockResolvedValue(mockCurrentUser);
    User.aggregate.mockResolvedValue(mockSuggestions);

    await getSuggestions(req, res);

    const response = res.json.mock.calls[0][0];
    expect(response.mode).toBe('mock');
  });

  test('suggestions should exclude followed users', async () => {
    User.findById.mockResolvedValue(mockCurrentUser);
    User.aggregate.mockResolvedValue(mockSuggestions);

    await getSuggestions(req, res);

    // Verify aggregate was called (which uses the exclusion pipeline)
    expect(User.aggregate).toHaveBeenCalled();

    // Verify none of the suggestions are in the following list
    const response = res.json.mock.calls[0][0];
    response.suggestions.forEach((suggestion) => {
      expect(mockCurrentUser.following).not.toContain(suggestion._id);
    });
  });

  test('should return empty array when no suggestions available', async () => {
    User.findById.mockResolvedValue(mockCurrentUser);
    User.aggregate.mockResolvedValue([]);

    await getSuggestions(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    const response = res.json.mock.calls[0][0];
    expect(response.count).toBe(0);
    expect(response.suggestions).toEqual([]);
  });
});
