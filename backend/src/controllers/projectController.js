const Project = require('../models/Project');
const { Joi } = require('../middleware/validate');
const { emitToProject } = require('../realtime/socket');

const idParam = Joi.string().hex().length(24).required();

const createProjectSchema = {
  body: Joi.object({
    title: Joi.string().min(2).max(200).required(),
    description: Joi.string().allow(''),
    teamMembers: Joi.array().items(Joi.string().hex().length(24)).default([]),
    status: Joi.string().valid('planning', 'research', 'writing', 'storyboarding', 'done').optional(),
  }),
};

const updateProjectSchema = {
  params: Joi.object({ id: idParam }),
  body: Joi.object({
    title: Joi.string().min(2).max(200),
    description: Joi.string().allow(''),
    teamMembers: Joi.array().items(Joi.string().hex().length(24)),
    status: Joi.string().valid('planning', 'research', 'writing', 'storyboarding', 'done'),
  }).min(1),
};

const getOrDeleteProjectSchema = { params: Joi.object({ id: idParam }) };

async function createProject(req, res, next) {
  try {
    const { title, description, teamMembers, status } = req.body;
    const project = await Project.create({ title, description, owner: req.user.id, teamMembers, status });
    res.status(201).json(project);
  } catch (err) { next(err); }
}

async function getProjects(req, res, next) {
  try {
    const userId = req.user.id;
    const projects = await Project.find({ $or: [{ owner: userId }, { teamMembers: userId }] }).sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) { next(err); }
}

async function getProjectById(req, res, next) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json(project);
  } catch (err) { next(err); }
}

async function updateProject(req, res, next) {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!project) return res.status(404).json({ message: 'Project not found' });
    emitToProject(project._id.toString(), 'projectUpdated', project);
    res.json(project);
  } catch (err) { next(err); }
}

async function deleteProject(req, res, next) {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json({ message: 'Project deleted' });
  } catch (err) { next(err); }
}

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  createProjectSchema,
  updateProjectSchema,
  getOrDeleteProjectSchema,
};
