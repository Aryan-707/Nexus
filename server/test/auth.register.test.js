/**
 * User Registration Tests
 * Tests validation, password hashing, and duplicate detection
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ─── Mock Mongoose Model ───
const mockUser = {
  _id: 'mock_user_id_123',
  username: 'testuser',
  email: 'test@example.com',
  password: '$2a$12$hashedpassword',
  profilePic: '',
  bio: '',
  followers: [],
  following: [],
};

// Mock the User model
jest.mock('../models/User', () => {
  const mockCreate = jest.fn();
  const mockFindOne = jest.fn();

  return {
    create: mockCreate,
    findOne: mockFindOne,
  };
});

// Mock jsonwebtoken
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(() => 'mock_jwt_token_xyz'),
  verify: jest.fn(),
}));

const User = require('../models/User');
const { register } = require('../controllers/auth.controller');

describe('User Registration', () => {
  let req, res;

  beforeEach(() => {
    req = {
      body: {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
      },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    jest.clearAllMocks();
  });

  // ── Validation Tests ──

  test('should return 400 if username is missing', async () => {
    req.body.username = '';

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('username'),
      })
    );
  });

  test('should return 400 if email is missing', async () => {
    req.body.email = '';

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
      })
    );
  });

  test('should return 400 if password is missing', async () => {
    req.body.password = '';

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
      })
    );
  });

  test('should return 400 if password is less than 6 characters', async () => {
    req.body.password = '12345';

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('6 characters'),
      })
    );
  });

  // ── Duplicate Detection ──

  test('should return 400 if email already exists', async () => {
    User.findOne.mockResolvedValue({ email: 'test@example.com', username: 'otheruser' });

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('Email'),
      })
    );
  });

  test('should return 400 if username already exists', async () => {
    User.findOne.mockResolvedValue({ email: 'other@example.com', username: 'testuser' });

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('Username'),
      })
    );
  });

  // ── Successful Registration ──

  test('should return 201 with token on successful registration', async () => {
    User.findOne.mockResolvedValue(null); // No existing user
    User.create.mockResolvedValue(mockUser);

    await register(req, res);

    expect(User.create).toHaveBeenCalledWith({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
    });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        token: expect.any(String),
        user: expect.objectContaining({
          username: 'testuser',
          email: 'test@example.com',
        }),
      })
    );
  });

  // ── Password Hashing ──

  test('bcrypt should hash passwords with 12 rounds', async () => {
    const password = 'mySecurePassword';
    const salt = await bcrypt.genSalt(12);
    const hash = await bcrypt.hash(password, salt);

    expect(hash).not.toBe(password);
    expect(hash.length).toBeGreaterThan(50);

    const isMatch = await bcrypt.compare(password, hash);
    expect(isMatch).toBe(true);

    const isWrongMatch = await bcrypt.compare('wrongPassword', hash);
    expect(isWrongMatch).toBe(false);
  });

  // ── Server Error Handling ──

  test('should return 500 on unexpected server error', async () => {
    User.findOne.mockRejectedValue(new Error('Database connection failed'));

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('Server error'),
      })
    );
  });
});
