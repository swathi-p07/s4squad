const mongoose = require('mongoose');

const transcriptSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Transcript title is required'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  sourceFile: {
    fileName: String,
    filePath: String,
    fileSize: Number,
    mimeType: String,
    duration: Number // in seconds
  },
  transcript: {
    text: String,
    segments: [{
      startTime: Number, // in seconds
      endTime: Number,   // in seconds
      text: String,
      speaker: String,
      confidence: Number // AI confidence score
    }],
    speakers: [{
      id: String,
      name: String,
      color: String // for UI display
    }]
  },
  language: {
    type: String,
    default: 'en',
    maxlength: 5
  },
  status: {
    type: String,
    enum: ['processing', 'completed', 'failed', 'needs-review'],
    default: 'processing'
  },
  processingInfo: {
    startedAt: Date,
    completedAt: Date,
    processingTime: Number, // in seconds
    aiService: String,
    version: String
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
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
    characterCount: Number,
    averageConfidence: Number,
    lastModified: { type: Date, default: Date.now }
  },
  aiAnalysis: {
    summary: String,
    keyTopics: [String],
    sentiment: String,
    actionItems: [String],
    questions: [String]
  }
}, {
  timestamps: true
});

// Index for better query performance
transcriptSchema.index({ project: 1, status: 1 });
transcriptSchema.index({ author: 1 });
transcriptSchema.index({ 'transcript.speakers.id': 1 });

// Virtual for duration in minutes
transcriptSchema.virtual('durationMinutes').get(function() {
  return this.sourceFile.duration ? Math.round(this.sourceFile.duration / 60 * 100) / 100 : 0;
});

// Method to get speaker by ID
transcriptSchema.methods.getSpeaker = function(speakerId) {
  return this.transcript.speakers.find(speaker => speaker.id === speakerId);
};

// Method to add speaker
transcriptSchema.methods.addSpeaker = function(speakerData) {
  const speaker = {
    id: speakerData.id || new mongoose.Types.ObjectId().toString(),
    name: speakerData.name || `Speaker ${this.transcript.speakers.length + 1}`,
    color: speakerData.color || this.getRandomColor()
  };
  this.transcript.speakers.push(speaker);
  return speaker;
};

// Method to get random color for speaker
transcriptSchema.methods.getRandomColor = function() {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
  return colors[Math.floor(Math.random() * colors.length)];
};

// Method to update metadata
transcriptSchema.methods.updateMetadata = function() {
  if (this.transcript.text) {
    this.metadata.wordCount = this.transcript.text.split(/\s+/).length;
    this.metadata.characterCount = this.transcript.text.length;
  }
  
  if (this.transcript.segments.length > 0) {
    const totalConfidence = this.transcript.segments.reduce((sum, segment) => sum + (segment.confidence || 0), 0);
    this.metadata.averageConfidence = totalConfidence / this.transcript.segments.length;
  }
  
  this.metadata.lastModified = new Date();
};

module.exports = mongoose.model('Transcript', transcriptSchema);