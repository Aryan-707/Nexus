const Chat = require('../models/Chat');

/**
 * @route   POST /api/chat
 * @desc    Create or get a chat between two users
 * @access  Private
 */
exports.createChat = async (req, res) => {
  try {
    const { receiverId } = req.body;

    // Check if chat already exists
    let chat = await Chat.findOne({
      members: { $all: [req.user._id, receiverId] },
    }).populate('members', 'username profilePic');

    if (chat) {
      return res.status(200).json({ success: true, chat });
    }

    chat = await Chat.create({
      members: [req.user._id, receiverId],
    });

    const populated = await chat.populate('members', 'username profilePic');

    res.status(201).json({ success: true, chat: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * @route   GET /api/chat
 * @desc    Get all chats for current user
 * @access  Private
 */
exports.getUserChats = async (req, res) => {
  try {
    const chats = await Chat.find({
      members: { $in: [req.user._id] },
    })
      .populate('members', 'username profilePic')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });

    res.status(200).json({ success: true, chats });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
