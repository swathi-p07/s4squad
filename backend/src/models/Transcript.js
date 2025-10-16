const mongoose = require('mongoose');

const transcriptSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    fileUrl: { type: String },
    originalName: { type: String },
    mimeType: { type: String },
    size: { type: Number },
    text: { type: String },
    segments: [
      {
        start: Number,
        end: Number,
        text: String,
      },
    ],
    status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing' },
    uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transcript', transcriptSchema);
