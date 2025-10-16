const Storyboard = require('../models/Storyboard');
const { Joi } = require('../middleware/validate');

const idParam = Joi.string().hex().length(24).required();

const createSchema = {
  body: Joi.object({ projectId: idParam, note: Joi.string().allow(''), sequence: Joi.number().integer().min(0).default(0) }),
};

const updateSchema = {
  params: Joi.object({ id: idParam }),
  body: Joi.object({ note: Joi.string().allow(''), sequence: Joi.number().integer().min(0) }).min(1),
};

const deleteSchema = { params: Joi.object({ id: idParam }) };
const byProjectSchema = { params: Joi.object({ projectId: idParam }) };

async function createStoryboard(req, res, next) {
  try {
    const { projectId, note, sequence } = req.body;
    const imageUrl = req.file ? `/uploads/storyboards/${req.file.filename}` : undefined;
    if (!imageUrl) return res.status(400).json({ message: 'Image is required' });
    const s = await Storyboard.create({ project: projectId, note, sequence, imageUrl, uploader: req.user.id });
    res.status(201).json(s);
  } catch (err) { next(err); }
}

async function getByProject(req, res, next) {
  try {
    const items = await Storyboard.find({ project: req.params.projectId }).sort({ sequence: 1, createdAt: 1 });
    res.json(items);
  } catch (err) { next(err); }
}

async function updateStoryboard(req, res, next) {
  try {
    const s = await Storyboard.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!s) return res.status(404).json({ message: 'Not found' });
    res.json(s);
  } catch (err) { next(err); }
}

async function deleteStoryboard(req, res, next) {
  try {
    const s = await Storyboard.findByIdAndDelete(req.params.id);
    if (!s) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
}

module.exports = { createStoryboard, getByProject, updateStoryboard, deleteStoryboard, createSchema, updateSchema, deleteSchema, byProjectSchema };
