const mongoose = require('mongoose');

const storySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  content: {
    type: String,
    required: true,
    maxlength: [280, 'Story cannot exceed 280 characters'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 86400, // TTL: auto-delete after 24 hours
  },
});

storySchema.index({ user: 1 });

module.exports = mongoose.model('Story', storySchema);
