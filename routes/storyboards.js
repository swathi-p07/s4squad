const express = require('express');
const router = express.Router();
const {
  getStoryboardsByProject,
  getStoryboardById,
  createStoryboard,
  updateStoryboard,
  deleteStoryboard,
  addScene,
  updateScene,
  uploadSceneImage,
  reorderScenes,
  getStoryboardStats
} = require('../controllers/storyboardController');
const { authenticateToken } = require('../middleware/auth');
const { validate, storyboardSchemas } = require('../middleware/validation');
const { uploadConfigs, handleUploadError } = require('../middleware/fileUpload');

// All routes are protected
router.use(authenticateToken);

// Get storyboards by project
router.get('/:projectId', getStoryboardsByProject);

// Get storyboard by ID
router.get('/item/:id', getStoryboardById);

// Create storyboard
router.post('/', validate(storyboardSchemas.create), createStoryboard);

// Update storyboard
router.put('/:id', updateStoryboard);

// Delete storyboard
router.delete('/:id', deleteStoryboard);

// Add scene
router.post('/:id/scenes', validate(storyboardSchemas.addScene), addScene);

// Update scene
router.put('/:id/scenes/:sceneNumber', updateScene);

// Upload scene image
router.post('/:id/scenes/:sceneNumber/image', uploadConfigs.storyboards.single('image'), handleUploadError, uploadSceneImage);

// Reorder scenes
router.put('/:id/reorder', reorderScenes);

// Get storyboard statistics
router.get('/stats/:projectId', getStoryboardStats);

module.exports = router;