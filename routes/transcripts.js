const express = require('express');
const router = express.Router();
const {
  getTranscriptsByProject,
  getTranscriptById,
  uploadTranscriptFile,
  updateTranscript,
  deleteTranscript,
  addSpeaker,
  getTranscriptStats
} = require('../controllers/transcriptController');
const { authenticateToken } = require('../middleware/auth');
const { validate, transcriptSchemas } = require('../middleware/validation');
const { uploadConfigs, handleUploadError } = require('../middleware/fileUpload');

// All routes are protected
router.use(authenticateToken);

// Get transcripts by project
router.get('/:projectId', getTranscriptsByProject);

// Get transcript by ID
router.get('/item/:id', getTranscriptById);

// Upload transcript file
router.post('/upload', uploadConfigs.transcripts.single('file'), handleUploadError, uploadTranscriptFile);

// Update transcript
router.put('/:id', validate(transcriptSchemas.update), updateTranscript);

// Delete transcript
router.delete('/:id', deleteTranscript);

// Add speaker to transcript
router.post('/:id/speakers', addSpeaker);

// Get transcript statistics
router.get('/stats/:projectId', getTranscriptStats);

module.exports = router;