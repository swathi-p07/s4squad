const mongoose = require('mongoose');

const researchSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    type: { type: String, enum: ['pdf', 'image', 'note', 'url', 'text', 'other'], default: 'other' },
    fileUrl: { type: String },
    url: { type: String },
    note: { type: String },
    tags: [{ type: String, index: true }],
    originalName: { type: String },
    mimeType: { type: String },
    size: { type: Number },
    uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Research', researchSchema);
