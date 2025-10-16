const Transcript = require('../models/Transcript');
const { Joi } = require('../middleware/validate');
const { transcribeMock } = require('../services/transcriptionService');

const idParam = Joi.string().hex().length(24).required();

const uploadSchema = {
  body: Joi.object({ projectId: idParam }),
};

const updateSchema = {
  params: Joi.object({ id: idParam }),
  body: Joi.object({ text: Joi.string().allow(''), segments: Joi.array().items(Joi.object({ start: Joi.number(), end: Joi.number(), text: Joi.string() })) }),
};

const byProjectSchema = { params: Joi.object({ projectId: idParam }) };

async function uploadTranscript(req, res, next) {
  try {
    const { projectId } = req.body;
    const t = await Transcript.create({
      project: projectId,
      fileUrl: req.file ? `/uploads/transcripts/${req.file.filename}` : undefined,
      originalName: req.file?.originalname,
      mimeType: req.file?.mimetype,
      size: req.file?.size,
      status: 'processing',
      uploader: req.user.id,
    });

    // Mock async transcription
    const result = await transcribeMock(t.fileUrl);
    t.text = result.text;
    t.segments = result.segments;
    t.status = 'completed';
    await t.save();

    res.status(201).json(t);
  } catch (err) { next(err); }
}

async function getByProject(req, res, next) {
  try {
    const items = await Transcript.find({ project: req.params.projectId }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { next(err); }
}

async function updateTranscript(req, res, next) {
  try {
    const t = await Transcript.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!t) return res.status(404).json({ message: 'Not found' });
    res.json(t);
  } catch (err) { next(err); }
}

module.exports = { uploadTranscript, getByProject, updateTranscript, uploadSchema, updateSchema, byProjectSchema };
