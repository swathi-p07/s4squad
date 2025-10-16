const Task = require('../models/Task');
const { Joi } = require('../middleware/validate');

const idParam = Joi.string().hex().length(24).required();

const createSchema = {
  body: Joi.object({
    projectId: idParam,
    title: Joi.string().min(2).required(),
    description: Joi.string().allow(''),
    assignee: Joi.string().hex().length(24).optional(),
    dueDate: Joi.date().optional(),
  }),
};

const updateSchema = {
  params: Joi.object({ id: idParam }),
  body: Joi.object({
    title: Joi.string(),
    description: Joi.string().allow(''),
    assignee: Joi.string().hex().length(24).allow(null),
    dueDate: Joi.date().allow(null),
    status: Joi.string().valid('todo', 'in_progress', 'done'),
  }).min(1),
};

const byProjectSchema = { params: Joi.object({ projectId: idParam }) };
const deleteSchema = { params: Joi.object({ id: idParam }) };

async function createTask(req, res, next) {
  try {
    const { projectId, title, description, assignee, dueDate } = req.body;
    const t = await Task.create({ project: projectId, title, description, assignee, dueDate });
    res.status(201).json(t);
  } catch (err) { next(err); }
}

async function getByProject(req, res, next) {
  try {
    const items = await Task.find({ project: req.params.projectId }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { next(err); }
}

async function updateTask(req, res, next) {
  try {
    const t = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!t) return res.status(404).json({ message: 'Not found' });
    res.json(t);
  } catch (err) { next(err); }
}

async function deleteTask(req, res, next) {
  try {
    const t = await Task.findByIdAndDelete(req.params.id);
    if (!t) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
}

module.exports = { createTask, getByProject, updateTask, deleteTask, createSchema, updateSchema, byProjectSchema, deleteSchema };
