const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    section: { type: String, enum: ['project', 'research', 'transcripts', 'scripts', 'storyboards'], default: 'project' },
    sectionRef: { type: mongoose.Schema.Types.ObjectId },
    body: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Comment', commentSchema);
