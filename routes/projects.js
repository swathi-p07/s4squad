const express = require('express');
const router = express.Router();
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addTeamMember,
  removeTeamMember,
  getProjectStats
} = require('../controllers/projectController');
const { authenticateToken } = require('../middleware/auth');
const { validate, projectSchemas } = require('../middleware/validation');

// All routes are protected
router.use(authenticateToken);

// Get all projects
router.get('/', getProjects);

// Get project by ID
router.get('/:id', getProjectById);

// Create new project
router.post('/', validate(projectSchemas.create), createProject);

// Update project
router.put('/:id', validate(projectSchemas.update), updateProject);

// Delete project
router.delete('/:id', deleteProject);

// Add team member
router.post('/:id/team', addTeamMember);

// Remove team member
router.delete('/:id/team/:memberId', removeTeamMember);

// Get project statistics
router.get('/:id/stats', getProjectStats);

module.exports = router;