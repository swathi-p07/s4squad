const mongoose = require('mongoose');

const scriptSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Script title is required'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  content: {
    text: String,
    format: {
      type: String,
      enum: ['fountain', 'final-draft', 'celtx', 'plain-text'],
      default: 'fountain'
    },
    version: {
      type: String,
      default: '1.0'
    }
  },
  structure: {
    acts: [{
      number: Number,
      title: String,
      description: String,
      startPage: Number,
      endPage: Number
    }],
    scenes: [{
      number: String,
      title: String,
      description: String,
      location: String,
      timeOfDay: String,
      characters: [String],
      page: Number
    }],
    characters: [{
      name: String,
      description: String,
      age: String,
      gender: String,
      role: String
    }]
  },
  status: {
    type: String,
    enum: ['draft', 'review', 'revision', 'approved', 'production-ready'],
    default: 'draft'
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  collaborators: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['writer', 'editor', 'reviewer'],
      default: 'editor'
    },
    permissions: {
      canEdit: { type: Boolean, default: true },
      canComment: { type: Boolean, default: true },
      canApprove: { type: Boolean, default: false }
    }
  }],
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true
  }],
  metadata: {
    wordCount: Number,
    pageCount: Number,
    estimatedDuration: Number, // in minutes
    lastModified: { type: Date, default: Date.now },
    revisionCount: { type: Number, default: 0 }
  },
  aiSuggestions: [{
    type: {
      type: String,
      enum: ['dialogue', 'structure', 'character', 'scene', 'description'],
      required: true
    },
    content: String,
    confidence: Number,
    context: String,
    accepted: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
  }],
  revisions: [{
    version: String,
    changes: String,
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true
});

// Index for better query performance
scriptSchema.index({ project: 1, status: 1 });
scriptSchema.index({ author: 1 });
scriptSchema.index({ 'collaborators.user': 1 });

// Virtual for estimated reading time
scriptSchema.virtual('readingTime').get(function() {
  if (this.metadata.wordCount) {
    return Math.ceil(this.metadata.wordCount / 200); // 200 words per minute
  }
  return 0;
});

// Method to add collaborator
scriptSchema.methods.addCollaborator = function(userId, role = 'editor', permissions = {}) {
  const collaborator = {
    user: userId,
    role,
    permissions: {
      canEdit: permissions.canEdit !== undefined ? permissions.canEdit : true,
      canComment: permissions.canComment !== undefined ? permissions.canComment : true,
      canApprove: permissions.canApprove || false
    }
  };
  
  // Check if user is already a collaborator
  const existingIndex = this.collaborators.findIndex(c => c.user.toString() === userId.toString());
  if (existingIndex >= 0) {
    this.collaborators[existingIndex] = collaborator;
  } else {
    this.collaborators.push(collaborator);
  }
  
  return collaborator;
};

// Method to check if user can edit
scriptSchema.methods.canUserEdit = function(userId) {
  if (this.author.toString() === userId.toString()) return true;
  
  const collaborator = this.collaborators.find(c => c.user.toString() === userId.toString());
  return collaborator && collaborator.permissions.canEdit;
};

// Method to add AI suggestion
scriptSchema.methods.addAISuggestion = function(suggestionData) {
  const suggestion = {
    type: suggestionData.type,
    content: suggestionData.content,
    confidence: suggestionData.confidence || 0.8,
    context: suggestionData.context || '',
    accepted: false
  };
  
  this.aiSuggestions.push(suggestion);
  return suggestion;
};

// Method to update metadata
scriptSchema.methods.updateMetadata = function() {
  if (this.content.text) {
    this.metadata.wordCount = this.content.text.split(/\s+/).length;
    this.metadata.pageCount = Math.ceil(this.metadata.wordCount / 250); // ~250 words per page
    this.metadata.estimatedDuration = Math.ceil(this.metadata.wordCount / 100); // ~100 words per minute
  }
  
  this.metadata.lastModified = new Date();
  this.metadata.revisionCount = this.revisions.length;
};

module.exports = mongoose.model('Script', scriptSchema);