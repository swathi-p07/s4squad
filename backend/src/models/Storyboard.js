const mongoose = require('mongoose');

const storyboardSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    imageUrl: { type: String, required: true },
    note: { type: String },
    sequence: { type: Number, default: 0, index: true },
    uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Storyboard', storyboardSchema);
