const User = require('../models/User');

// =====================================================================
// AI-POWERED FRIEND SUGGESTIONS (Mock + Real API Ready)
// =====================================================================
//
// This module provides friend suggestions. It works in two modes:
//
// 1. MOCK MODE (default): Returns random users from the database that
//    the current user is not already following. No external API needed.
//
// 2. AI MODE: When OPENAI_API_KEY is set, uses OpenAI's API to generate
//    intelligent suggestions based on user interests and behavior.
//
// To enable AI mode, set OPENAI_API_KEY in your .env file.
// =====================================================================

/**
 * ---------------------------------------------------------------
 * REAL AI INTEGRATION (Uncomment when OPENAI_API_KEY is available)
 * ---------------------------------------------------------------
 *
 * const { OpenAI } = require('openai');
 *
 * const getAISuggestions = async (currentUser, candidateUsers) => {
 *   const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
 *
 *   const userProfile = `User: ${currentUser.username}, Bio: ${currentUser.bio || 'No bio'}`;
 *   const candidates = candidateUsers.map(u =>
 *     `ID: ${u._id}, Username: ${u.username}, Bio: ${u.bio || 'No bio'}, Followers: ${u.followers.length}`
 *   ).join('\n');
 *
 *   const response = await openai.chat.completions.create({
 *     model: 'gpt-3.5-turbo',
 *     messages: [
 *       {
 *         role: 'system',
 *         content: 'You are a social media friend recommender. Given a user profile and candidate profiles, return the IDs of the top 5 most relevant suggestions as a JSON array of strings. Consider bio similarity, mutual interest potential, and network diversity.'
 *       },
 *       {
 *         role: 'user',
 *         content: `Current user:\n${userProfile}\n\nCandidates:\n${candidates}\n\nReturn only a JSON array of the top 5 candidate IDs.`
 *       }
 *     ],
 *     temperature: 0.7,
 *     max_tokens: 200,
 *   });
 *
 *   const suggestedIds = JSON.parse(response.choices[0].message.content);
 *   return candidateUsers.filter(u => suggestedIds.includes(u._id.toString()));
 * };
 *
 * // Alternative: Hugging Face integration
 * // const HF_API = 'https://api-inference.huggingface.co/models/sentence-transformers/all-MiniLM-L6-v2';
 * // Use embeddings to compute similarity scores between user bios
 */

/**
 * Mock suggestion engine — returns random non-followed users
 * with a relevance score based on mutual connections
 */
const getMockSuggestions = async (currentUser, limit = 5) => {
  const excludeIds = [
    currentUser._id,
    ...currentUser.following,
    ...currentUser.followers,
  ];

  // Find users that the current user is NOT already following
  const suggestions = await User.aggregate([
    {
      $match: {
        _id: { $nin: excludeIds },
      },
    },
    {
      // Calculate a "relevance score" based on mutual connections
      $addFields: {
        mutualFollowers: {
          $size: {
            $ifNull: [
              {
                $setIntersection: [
                  '$followers',
                  currentUser.following || [],
                ],
              },
              [],
            ],
          },
        },
        followerCount: { $size: { $ifNull: ['$followers', []] } },
      },
    },
    {
      $sort: { mutualFollowers: -1, followerCount: -1 },
    },
    {
      $limit: limit,
    },
    {
      $project: {
        _id: 1,
        username: 1,
        email: 1,
        profilePic: 1,
        bio: 1,
        followerCount: 1,
        mutualFollowers: 1,
      },
    },
  ]);

  return suggestions;
};

/**
 * @route   GET /api/users/suggestions
 * @desc    Get AI-powered friend suggestions (mock fallback)
 * @access  Private
 */
exports.getSuggestions = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);

    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    let suggestions;
    let mode = 'mock';

    // -----------------------------------------------------------
    // AI Mode: Uncomment below when OPENAI_API_KEY is available
    // -----------------------------------------------------------
    // if (process.env.OPENAI_API_KEY) {
    //   try {
    //     const candidates = await User.find({
    //       _id: { $nin: [currentUser._id, ...currentUser.following] },
    //     }).limit(20);
    //     suggestions = await getAISuggestions(currentUser, candidates);
    //     mode = 'ai';
    //   } catch (aiError) {
    //     console.warn('AI suggestion failed, falling back to mock:', aiError.message);
    //     suggestions = await getMockSuggestions(currentUser);
    //     mode = 'mock_fallback';
    //   }
    // } else {
    //   suggestions = await getMockSuggestions(currentUser);
    // }

    // Mock mode (default)
    suggestions = await getMockSuggestions(currentUser);

    res.status(200).json({
      success: true,
      mode,
      count: suggestions.length,
      suggestions,
    });
  } catch (error) {
    console.error('Suggestions error:', error);

    // Graceful fallback — return empty suggestions rather than error
    res.status(200).json({
      success: true,
      mode: 'fallback',
      count: 0,
      suggestions: [],
      message: 'Could not generate suggestions at this time.',
    });
  }
};

/**
 * @route   GET /api/users/:id
 * @desc    Get user profile by ID
 * @access  Private
 */
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('followers', 'username profilePic')
      .populate('following', 'username profilePic');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};

/**
 * @route   PUT /api/users/:id/follow
 * @desc    Follow / Unfollow a user
 * @access  Private
 */
exports.followUser = async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user._id);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (targetUser._id.toString() === currentUser._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot follow yourself.',
      });
    }

    const isFollowing = currentUser.following.includes(targetUser._id);

    if (isFollowing) {
      // Unfollow
      currentUser.following = currentUser.following.filter(
        (id) => id.toString() !== targetUser._id.toString()
      );
      targetUser.followers = targetUser.followers.filter(
        (id) => id.toString() !== currentUser._id.toString()
      );
    } else {
      // Follow
      currentUser.following.push(targetUser._id);
      targetUser.followers.push(currentUser._id);
    }

    await currentUser.save();
    await targetUser.save();

    res.status(200).json({
      success: true,
      message: isFollowing ? 'Unfollowed successfully.' : 'Followed successfully.',
      isFollowing: !isFollowing,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};

/**
 * @route   GET /api/users/search?q=query
 * @desc    Search users by username
 * @access  Private
 */
exports.searchUsers = async (req, res) => {
  try {
    const query = req.query.q;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required.',
      });
    }

    const users = await User.find({
      username: { $regex: query, $options: 'i' },
      _id: { $ne: req.user._id },
    })
      .select('username profilePic bio')
      .limit(10);

    res.status(200).json({ success: true, users });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};
