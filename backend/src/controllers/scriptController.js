const Script = require('../models/Script');
const { Joi } = require('../middleware/validate');
const { suggestScriptImprovements } = require('../services/aiService');

const idParam = Joi.string().hex().length(24).required();

const createSchema = {
  body: Joi.object({
    projectId: idParam,
    title: Joi.string().min(2).max(200).required(),
    content: Joi.string().allow(''),
  }),
};

const updateSchema = {
  params: Joi.object({ id: idParam }),
  body: Joi.object({ title: Joi.string(), content: Joi.string() }).min(1),
};

const deleteSchema = { params: Joi.object({ id: idParam }) };
const byProjectSchema = { params: Joi.object({ projectId: idParam }) };

async function createScript(req, res, next) {
  try {
    const { projectId, title, content } = req.body;
    const s = await Script.create({ project: projectId, title, content, author: req.user.id });
    res.status(201).json(s);
  } catch (err) { next(err); }
}

async function getByProject(req, res, next) {
  try {
    const scripts = await Script.find({ project: req.params.projectId }).sort({ updatedAt: -1 });
    res.json(scripts);
  } catch (err) { next(err); }
}

async function updateScript(req, res, next) {
  try {
    const s = await Script.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!s) return res.status(404).json({ message: 'Not found' });
    res.json(s);
  } catch (err) { next(err); }
}

async function deleteScript(req, res, next) {
  try {
    const s = await Script.findByIdAndDelete(req.params.id);
    if (!s) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
}

async function aiSuggest(req, res, next) {
  try {
    const { content } = req.body;
    const result = await suggestScriptImprovements(content || '');
    res.json(result);
  } catch (err) { next(err); }
}

module.exports = { createScript, getByProject, updateScript, deleteScript, aiSuggest, createSchema, updateSchema, deleteSchema, byProjectSchema };
