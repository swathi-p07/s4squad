const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { uploadResearch } = require('../utils/upload');
const { uploadResearch: upload, getByProject, removeResearch, uploadResearchSchema, byProjectSchema, deleteSchema } = require('../controllers/researchController');

router.post('/upload', protect, uploadResearch.single('file'), validate(uploadResearchSchema), upload);
router.get('/:projectId', protect, validate(byProjectSchema), getByProject);
router.delete('/:id', protect, validate(deleteSchema), removeResearch);

module.exports = router;
