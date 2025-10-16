const mongoose = require('mongoose');

const researchSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Research title is required'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    maxlength: [2000, 'Description cannot be more than 2000 characters']
  },
  type: {
    type: String,
    enum: ['pdf', 'document', 'url', 'note', 'image', 'video', 'audio', 'other'],
    required: true
  },
  content: {
    // For text notes
    text: String,
    // For URLs
    url: String,
    // For file uploads
    filePath: String,
    fileName: String,
    fileSize: Number,
    mimeType: String
  },
  category: {
    type: String,
    enum: ['reference', 'inspiration', 'technical', 'legal', 'financial', 'location', 'character', 'other'],
    default: 'reference'
  },
  tags: [{
    type: String,
    trim: true
  }],
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['draft', 'review', 'approved', 'archived'],
    default: 'draft'
  },
  metadata: {
    wordCount: Number,
    readingTime: Number, // in minutes
    lastAccessed: { type: Date, default: Date.now },
    accessCount: { type: Number, default: 0 }
  },
  aiAnalysis: {
    summary: String,
    keyPoints: [String],
    sentiment: String,
    confidence: Number
  }
}, {
  timestamps: true
});

// Index for better query performance
researchSchema.index({ project: 1, type: 1 });
researchSchema.index({ project: 1, category: 1 });
researchSchema.index({ author: 1 });
researchSchema.index({ tags: 1 });

// Virtual for file extension
researchSchema.virtual('fileExtension').get(function() {
  if (this.content.fileName) {
    return this.content.fileName.split('.').pop().toLowerCase();
  }
  return null;
});

// Method to increment access count
researchSchema.methods.incrementAccess = function() {
  this.metadata.accessCount += 1;
  this.metadata.lastAccessed = new Date();
  return this.save();
};

module.exports = mongoose.model('Research', researchSchema);