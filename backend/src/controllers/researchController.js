const Research = require('../models/Research');
const { Joi } = require('../middleware/validate');

const idParam = Joi.string().hex().length(24).required();

const uploadResearchSchema = {
  body: Joi.object({
    projectId: idParam,
    type: Joi.string().valid('pdf', 'image', 'note', 'url', 'text', 'other').optional(),
    note: Joi.string().allow(''),
    url: Joi.string().uri().optional(),
    tags: Joi.array().items(Joi.string()).default([]),
  }),
};

const byProjectSchema = { params: Joi.object({ projectId: idParam }) };
const deleteSchema = { params: Joi.object({ id: idParam }) };

async function uploadResearch(req, res, next) {
  try {
    const { projectId, type, note, url, tags } = req.body;
    let recordType = type;
    let fileUrl, originalName, mimeType, size;

    if (req.file) {
      fileUrl = `/uploads/research/${req.file.filename}`;
      originalName = req.file.originalname;
      mimeType = req.file.mimetype;
      size = req.file.size;
      if (!recordType) {
        if (mimeType === 'application/pdf') recordType = 'pdf';
        else if (mimeType?.startsWith('image/')) recordType = 'image';
        else recordType = 'other';
      }
    }

    const research = await Research.create({
      project: projectId,
      type: recordType || 'other',
      fileUrl,
      url,
      note,
      tags,
      originalName,
      mimeType,
      size,
      uploader: req.user.id,
    });
    res.status(201).json(research);
  } catch (err) { next(err); }
}

async function getByProject(req, res, next) {
  try {
    const items = await Research.find({ project: req.params.projectId }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { next(err); }
}

async function removeResearch(req, res, next) {
  try {
    const r = await Research.findByIdAndDelete(req.params.id);
    if (!r) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
}

module.exports = { uploadResearch, getByProject, removeResearch, uploadResearchSchema, byProjectSchema, deleteSchema };
