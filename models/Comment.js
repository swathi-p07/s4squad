const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  content: {
    type: String,
    required: [true, 'Comment content is required'],
    maxlength: [2000, 'Comment cannot be more than 2000 characters']
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  // Reference to the specific item being commented on
  target: {
    type: {
      type: String,
      enum: ['project', 'research', 'transcript', 'script', 'storyboard', 'scene', 'task'],
      required: true
    },
    id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    }
  },
  // For nested comments (replies)
  parentComment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null
  },
  // Thread of comments (for organization)
  threadId: {
    type: mongoose.Schema.Types.ObjectId,
    default: function() {
      return this.parentComment || new mongoose.Types.ObjectId();
    }
  },
  // Mentioned users
  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  // Comment status
  status: {
    type: String,
    enum: ['active', 'edited', 'deleted', 'hidden'],
    default: 'active'
  },
  // Edit history
  editHistory: [{
    content: String,
    editedAt: { type: Date, default: Date.now }
  }],
  // Reactions
  reactions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    type: {
      type: String,
      enum: ['like', 'love', 'laugh', 'wow', 'sad', 'angry'],
      required: true
    },
    createdAt: { type: Date, default: Date.now }
  }],
  // Visibility settings
  visibility: {
    type: String,
    enum: ['public', 'team', 'private'],
    default: 'team'
  },
  // AI analysis of comment sentiment
  aiAnalysis: {
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral', 'mixed']
    },
    confidence: Number,
    keyTopics: [String]
  }
}, {
  timestamps: true
});

// Index for better query performance
commentSchema.index({ project: 1, 'target.type': 1, 'target.id': 1 });
commentSchema.index({ author: 1 });
commentSchema.index({ threadId: 1 });
commentSchema.index({ createdAt: -1 });

// Virtual for reply count
commentSchema.virtual('replyCount', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'parentComment',
  count: true
});

// Virtual for reaction counts
commentSchema.virtual('reactionCounts').get(function() {
  const counts = {};
  this.reactions.forEach(reaction => {
    counts[reaction.type] = (counts[reaction.type] || 0) + 1;
  });
  return counts;
});

// Method to add reaction
commentSchema.methods.addReaction = function(userId, reactionType) {
  // Remove existing reaction from this user
  this.reactions = this.reactions.filter(r => r.user.toString() !== userId.toString());
  
  // Add new reaction
  this.reactions.push({
    user: userId,
    type: reactionType
  });
  
  return this.save();
};

// Method to remove reaction
commentSchema.methods.removeReaction = function(userId) {
  this.reactions = this.reactions.filter(r => r.user.toString() !== userId.toString());
  return this.save();
};

// Method to edit comment
commentSchema.methods.editComment = function(newContent) {
  // Save current content to edit history
  this.editHistory.push({
    content: this.content,
    editedAt: new Date()
  });
  
  // Update content
  this.content = newContent;
  this.status = 'edited';
  
  return this.save();
};

// Method to soft delete comment
commentSchema.methods.deleteComment = function() {
  this.status = 'deleted';
  this.content = '[This comment has been deleted]';
  return this.save();
};

// Method to get thread comments
commentSchema.statics.getThread = function(threadId) {
  return this.find({ threadId }).populate('author', 'name email avatar').sort({ createdAt: 1 });
};

module.exports = mongoose.model('Comment', commentSchema);