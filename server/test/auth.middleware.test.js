/**
 * JWT Authentication Middleware Tests
 * Tests token validation, expiry, and error handling
 */

const jwt = require('jsonwebtoken');

// Mock User model
jest.mock('../models/User', () => {
  const mockFindById = jest.fn();
  return { findById: mockFindById };
});

const User = require('../models/User');
const auth = require('../middleware/auth');

// Set JWT secret for tests
process.env.JWT_SECRET = 'test_secret_key_for_unit_tests';

describe('JWT Auth Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      headers: {},
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  // ── Missing Token ──

  test('should return 401 if no Authorization header', async () => {
    await auth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('No token'),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test('should return 401 if Authorization header does not start with Bearer', async () => {
    req.headers.authorization = 'Basic some_token';

    await auth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('should return 401 if Bearer token is empty', async () => {
    req.headers.authorization = 'Bearer ';

    await auth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  // ── Invalid Token ──

  test('should return 401 for an invalid JWT token', async () => {
    req.headers.authorization = 'Bearer invalid_token_string';

    await auth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('Invalid token'),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  // ── Expired Token ──

  test('should return 401 for an expired JWT token', async () => {
    // Create a token that expired 1 hour ago
    const expiredToken = jwt.sign(
      { id: 'user123' },
      process.env.JWT_SECRET,
      { expiresIn: '-1h' }
    );
    req.headers.authorization = `Bearer ${expiredToken}`;

    await auth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('expired'),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  // ── User Not Found ──

  test('should return 401 if token is valid but user does not exist', async () => {
    const validToken = jwt.sign(
      { id: 'nonexistent_user_id' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    req.headers.authorization = `Bearer ${validToken}`;
    User.findById.mockResolvedValue(null);

    await auth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('no longer exists'),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  // ── Successful Authentication ──

  test('should call next() and attach user to req on valid token', async () => {
    const mockUser = {
      _id: 'user_abc_123',
      username: 'testuser',
      email: 'test@example.com',
    };

    const validToken = jwt.sign(
      { id: mockUser._id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    req.headers.authorization = `Bearer ${validToken}`;
    User.findById.mockResolvedValue(mockUser);

    await auth(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual(mockUser);
    expect(res.status).not.toHaveBeenCalled();
  });
});
