const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  // Reference to the specific item this task relates to
  target: {
    type: {
      type: String,
      enum: ['project', 'research', 'transcript', 'script', 'storyboard', 'scene'],
      required: true
    },
    id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    }
  },
  assignee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['todo', 'in-progress', 'review', 'completed', 'cancelled'],
    default: 'todo'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  // Task type/category
  category: {
    type: String,
    enum: ['research', 'writing', 'editing', 'review', 'upload', 'organization', 'other'],
    default: 'other'
  },
  // Due date
  dueDate: {
    type: Date,
    default: null
  },
  // Completion date
  completedAt: {
    type: Date,
    default: null
  },
  // Estimated time to complete (in hours)
  estimatedHours: {
    type: Number,
    min: 0,
    default: null
  },
  // Actual time spent (in hours)
  actualHours: {
    type: Number,
    min: 0,
    default: 0
  },
  // Task dependencies
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],
  // Subtasks
  subtasks: [{
    title: String,
    completed: { type: Boolean, default: false },
    completedAt: Date
  }],
  // Tags for organization
  tags: [{
    type: String,
    trim: true
  }],
  // Attachments
  attachments: [{
    fileName: String,
    filePath: String,
    fileSize: Number,
    mimeType: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  // Comments on the task
  comments: [{
    content: String,
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: { type: Date, default: Date.now }
  }],
  // Progress tracking
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  // AI suggestions for task completion
  aiSuggestions: [{
    suggestion: String,
    confidence: Number,
    createdAt: { type: Date, default: Date.now }
  }],
  // Notifications
  notifications: {
    reminder: {
      enabled: { type: Boolean, default: true },
      daysBefore: { type: Number, default: 1 }
    },
    overdue: {
      enabled: { type: Boolean, default: true },
      daysAfter: { type: Number, default: 1 }
    }
  }
}, {
  timestamps: true
});

// Index for better query performance
taskSchema.index({ project: 1, assignee: 1 });
taskSchema.index({ project: 1, status: 1 });
taskSchema.index({ assignee: 1, status: 1 });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ 'target.type': 1, 'target.id': 1 });

// Virtual for overdue status
taskSchema.virtual('isOverdue').get(function() {
  if (!this.dueDate || this.status === 'completed' || this.status === 'cancelled') {
    return false;
  }
  return new Date() > this.dueDate;
});

// Virtual for days until due
taskSchema.virtual('daysUntilDue').get(function() {
  if (!this.dueDate) return null;
  const now = new Date();
  const diffTime = this.dueDate - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Method to update status
taskSchema.methods.updateStatus = function(newStatus) {
  this.status = newStatus;
  
  if (newStatus === 'completed') {
    this.completedAt = new Date();
    this.progress = 100;
  } else if (newStatus === 'todo') {
    this.completedAt = null;
  }
  
  return this.save();
};

// Method to add subtask
taskSchema.methods.addSubtask = function(subtaskTitle) {
  const subtask = {
    title: subtaskTitle,
    completed: false
  };
  
  this.subtasks.push(subtask);
  return this.save();
};

// Method to complete subtask
taskSchema.methods.completeSubtask = function(subtaskIndex) {
  if (this.subtasks[subtaskIndex]) {
    this.subtasks[subtaskIndex].completed = true;
    this.subtasks[subtaskIndex].completedAt = new Date();
    
    // Update overall progress
    const completedSubtasks = this.subtasks.filter(st => st.completed).length;
    this.progress = Math.round((completedSubtasks / this.subtasks.length) * 100);
  }
  
  return this.save();
};

// Method to add comment
taskSchema.methods.addComment = function(content, authorId) {
  const comment = {
    content,
    author: authorId,
    createdAt: new Date()
  };
  
  this.comments.push(comment);
  return this.save();
};

// Method to add AI suggestion
taskSchema.methods.addAISuggestion = function(suggestion, confidence = 0.8) {
  const aiSuggestion = {
    suggestion,
    confidence,
    createdAt: new Date()
  };
  
  this.aiSuggestions.push(aiSuggestion);
  return this.save();
};

// Static method to get overdue tasks
taskSchema.statics.getOverdueTasks = function(userId = null) {
  const query = {
    dueDate: { $lt: new Date() },
    status: { $nin: ['completed', 'cancelled'] }
  };
  
  if (userId) {
    query.assignee = userId;
  }
  
  return this.find(query).populate('assignee', 'name email').populate('project', 'title');
};

// Static method to get tasks due soon
taskSchema.statics.getTasksDueSoon = function(userId = null, days = 7) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  const query = {
    dueDate: { $lte: futureDate, $gte: new Date() },
    status: { $nin: ['completed', 'cancelled'] }
  };
  
  if (userId) {
    query.assignee = userId;
  }
  
  return this.find(query).populate('assignee', 'name email').populate('project', 'title');
};

module.exports = mongoose.model('Task', taskSchema);