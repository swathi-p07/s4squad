const express = require('express');
const router = express.Router();
const {
  getComments,
  getCommentById,
  createComment,
  updateComment,
  deleteComment,
  addReaction,
  removeReaction,
  getCommentStats
} = require('../controllers/commentController');
const { authenticateToken } = require('../middleware/auth');
const { validate, commentSchemas } = require('../middleware/validation');

// All routes are protected
router.use(authenticateToken);

// Get comments for a target
router.get('/:targetType/:targetId', getComments);

// Get comment by ID
router.get('/item/:id', getCommentById);

// Create comment
router.post('/', validate(commentSchemas.create), createComment);

// Update comment
router.put('/:id', validate(commentSchemas.update), updateComment);

// Delete comment
router.delete('/:id', deleteComment);

// Add reaction
router.post('/:id/reactions', addReaction);

// Remove reaction
router.delete('/:id/reactions', removeReaction);

// Get comment statistics
router.get('/stats/:projectId', getCommentStats);

module.exports = router;