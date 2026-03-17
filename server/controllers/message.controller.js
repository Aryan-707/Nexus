const Message = require('../models/Message');
const Chat = require('../models/Chat');

/**
 * @route   POST /api/messages
 * @desc    Send a message
 * @access  Private
 */
exports.sendMessage = async (req, res) => {
  try {
    const { chatId, text, media } = req.body;

    const message = await Message.create({
      chatId,
      sender: req.user._id,
      text,
      media,
    });

    // Update last message in chat
    await Chat.findByIdAndUpdate(chatId, { lastMessage: message._id });

    const populated = await message.populate('sender', 'username profilePic');

    res.status(201).json({ success: true, message: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * @route   GET /api/messages/:chatId
 * @desc    Get all messages for a chat
 * @access  Private
 */
exports.getMessages = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const messages = await Message.find({ chatId: req.params.chatId })
      .populate('sender', 'username profilePic')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      messages: messages.reverse(), // Return in chronological order
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
