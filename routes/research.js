const express = require('express');
const router = express.Router();
const {
  getResearchByProject,
  getResearchById,
  createResearch,
  uploadResearchFile,
  updateResearch,
  deleteResearch,
  getResearchStats
} = require('../controllers/researchController');
const { authenticateToken } = require('../middleware/auth');
const { validate, researchSchemas } = require('../middleware/validation');
const { uploadConfigs, handleUploadError } = require('../middleware/fileUpload');

// All routes are protected
router.use(authenticateToken);

// Get research by project
router.get('/:projectId', getResearchByProject);

// Get research by ID
router.get('/item/:id', getResearchById);

// Create research item
router.post('/', validate(researchSchemas.create), createResearch);

// Upload research file
router.post('/upload', uploadConfigs.research.single('file'), handleUploadError, uploadResearchFile);

// Update research item
router.put('/:id', updateResearch);

// Delete research item
router.delete('/:id', deleteResearch);

// Get research statistics
router.get('/stats/:projectId', getResearchStats);

module.exports = router;