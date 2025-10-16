const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Project title is required'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  teamMembers: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'editor', 'viewer'],
      default: 'editor'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  status: {
    type: String,
    enum: ['planning', 'pre-production', 'production', 'post-production', 'completed', 'on-hold'],
    default: 'planning'
  },
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  tags: [{
    type: String,
    trim: true
  }],
  category: {
    type: String,
    enum: ['film', 'documentary', 'commercial', 'music-video', 'other'],
    default: 'film'
  },
  budget: {
    estimated: { type: Number, min: 0 },
    actual: { type: Number, min: 0 },
    currency: { type: String, default: 'USD' }
  },
  timeline: {
    startDate: Date,
    endDate: Date,
    milestones: [{
      title: String,
      dueDate: Date,
      completed: { type: Boolean, default: false }
    }]
  },
  settings: {
    isPublic: { type: Boolean, default: false },
    allowComments: { type: Boolean, default: true },
    allowFileUploads: { type: Boolean, default: true }
  },
  metadata: {
    totalFiles: { type: Number, default: 0 },
    totalSize: { type: Number, default: 0 }, // in bytes
    lastActivity: { type: Date, default: Date.now }
  }
}, {
  timestamps: true
});

// Index for better query performance
projectSchema.index({ owner: 1, status: 1 });
projectSchema.index({ 'teamMembers.user': 1 });
projectSchema.index({ tags: 1 });

// Virtual for team member count
projectSchema.virtual('teamSize').get(function() {
  return this.teamMembers.length;
});

// Method to check if user has access to project
projectSchema.methods.hasAccess = function(userId) {
  if (this.owner.toString() === userId.toString()) return true;
  return this.teamMembers.some(member => member.user.toString() === userId.toString());
};

// Method to get user role in project
projectSchema.methods.getUserRole = function(userId) {
  if (this.owner.toString() === userId.toString()) return 'owner';
  const member = this.teamMembers.find(member => member.user.toString() === userId.toString());
  return member ? member.role : null;
};

module.exports = mongoose.model('Project', projectSchema);