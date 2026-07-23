const User = require('../models/User');

// =====================================================================
// Friend Suggestions — MongoDB Aggregation Pipeline
// =====================================================================
// Eliminates N+1 queries by computing mutual-follower counts and
// sorting candidates entirely within a single aggregation pipeline.
// Stages: $match → $addFields ($setIntersection) → $sort → $limit → $project
// =====================================================================

/**
 * @route   GET /api/users/suggestions
 * @desc    Get friend suggestions ranked by mutual followers
 * @access  Private
 */
exports.getSuggestions = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    if (!currentUser) return res.status(404).json({ success: false, message: 'User not found.' });

    const excludeIds = [currentUser._id, ...currentUser.following];

    const suggestions = await User.aggregate([
      {
        $match: { _id: { $nin: excludeIds } },
      },
      {
        // Compute mutual-follower score without any application-side loops
        $addFields: {
          mutualFollowers: {
            $size: {
              $setIntersection: ['$followers', currentUser.following],
            },
          },
          followerCount: { $size: { $ifNull: ['$followers', []] } },
        },
      },
      {
        $sort: { mutualFollowers: -1, followerCount: -1 },
      },
      { $limit: 5 },
      {
        $project: {
          _id: 1,
          username: 1,
          avatar: 1,
          followerCount: 1,
          mutualFollowers: 1,
        },
      },
    ]);

    res.status(200).json({ success: true, count: suggestions.length, suggestions });
  } catch (error) {
    console.error('Suggestions error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * @route   GET /api/users/:id
 * @desc    Get user profile
 * @access  Private
 */
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('followers', 'username avatar')
      .populate('following', 'username avatar');

    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * @route   PUT /api/users/:id/follow
 * @desc    Follow or unfollow a user
 * @access  Private
 */
exports.followUser = async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user._id);

    if (!targetUser) return res.status(404).json({ success: false, message: 'User not found.' });

    if (targetUser._id.toString() === currentUser._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot follow yourself.' });
    }

    const isFollowing = currentUser.following.includes(targetUser._id);

    if (isFollowing) {
      currentUser.following = currentUser.following.filter((id) => id.toString() !== targetUser._id.toString());
      targetUser.followers = targetUser.followers.filter((id) => id.toString() !== currentUser._id.toString());
    } else {
      currentUser.following.push(targetUser._id);
      targetUser.followers.push(currentUser._id);
    }

    await currentUser.save();
    await targetUser.save();

    res.status(200).json({
      success: true,
      message: isFollowing ? 'Unfollowed.' : 'Followed.',
      isFollowing: !isFollowing,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
