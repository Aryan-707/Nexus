const mongoose = require('mongoose');

const storySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    imageURL: {
      type: String,
      required: true,
    },
    viewers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 86400, // TTL: Auto-delete after 24 hours (86400 seconds)
    },
  },
  {
    timestamps: false, // We manage createdAt manually for TTL
  }
);

storySchema.index({ user: 1 });

module.exports = mongoose.model('Story', storySchema);
