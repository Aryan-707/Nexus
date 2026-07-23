const Story = require('../models/Story');

/**
 * @route   POST /api/stories
 * @desc    Create a story (emits story_created via Socket.io)
 * @access  Private
 */
exports.createStory = async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ success: false, message: 'Content is required.' });

    const story = await Story.create({ user: req.user._id, content });
    const populated = await story.populate('user', 'username avatar');

    // Broadcast to all connected clients
    req.app.get('io').emit('story_created', populated);

    res.status(201).json({ success: true, story: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * @route   GET /api/stories
 * @desc    Get all active stories (within TTL window)
 * @access  Private
 */
exports.getStories = async (req, res) => {
  try {
    const stories = await Story.find()
      .populate('user', 'username avatar')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, stories });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * @route   DELETE /api/stories/:id
 * @desc    Delete own story (emits story_deleted via Socket.io)
 * @access  Private
 */
exports.deleteStory = async (req, res) => {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ success: false, message: 'Story not found.' });

    if (story.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    await story.deleteOne();

    // Broadcast deletion to all connected clients
    req.app.get('io').emit('story_deleted', req.params.id);

    res.status(200).json({ success: true, message: 'Story deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
