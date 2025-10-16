const express = require('express');
const router = express.Router();
const {
  getScriptsByProject,
  getScriptById,
  createScript,
  updateScript,
  deleteScript,
  addCollaborator,
  getAISuggestions,
  acceptAISuggestion,
  getScriptStats
} = require('../controllers/scriptController');
const { authenticateToken } = require('../middleware/auth');
const { validate, scriptSchemas } = require('../middleware/validation');

// All routes are protected
router.use(authenticateToken);

// Get scripts by project
router.get('/:projectId', getScriptsByProject);

// Get script by ID
router.get('/item/:id', getScriptById);

// Create script
router.post('/', validate(scriptSchemas.create), createScript);

// Update script
router.put('/:id', validate(scriptSchemas.update), updateScript);

// Delete script
router.delete('/:id', deleteScript);

// Add collaborator
router.post('/:id/collaborators', addCollaborator);

// Get AI suggestions
router.post('/ai-suggest', getAISuggestions);

// Accept AI suggestion
router.put('/:id/suggestions/:suggestionId/accept', acceptAISuggestion);

// Get script statistics
router.get('/stats/:projectId', getScriptStats);

module.exports = router;