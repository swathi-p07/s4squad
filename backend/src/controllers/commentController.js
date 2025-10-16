const Comment = require('../models/Comment');
const { Joi } = require('../middleware/validate');

const idParam = Joi.string().hex().length(24).required();

const createSchema = {
  body: Joi.object({
    projectId: idParam,
    section: Joi.string().valid('project', 'research', 'transcripts', 'scripts', 'storyboards').default('project'),
    sectionRef: Joi.string().hex().length(24).optional(),
    body: Joi.string().min(1).required(),
  }),
};

const byProjectSchema = { params: Joi.object({ projectId: idParam }) };
const deleteSchema = { params: Joi.object({ id: idParam }) };

async function createComment(req, res, next) {
  try {
    const { projectId, section, sectionRef, body } = req.body;
    const c = await Comment.create({ project: projectId, section, sectionRef, body, author: req.user.id });
    res.status(201).json(c);
  } catch (err) { next(err); }
}

async function getByProject(req, res, next) {
  try {
    const items = await Comment.find({ project: req.params.projectId }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { next(err); }
}

async function deleteComment(req, res, next) {
  try {
    const c = await Comment.findByIdAndDelete(req.params.id);
    if (!c) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
}

module.exports = { createComment, getByProject, deleteComment, createSchema, byProjectSchema, deleteSchema };
