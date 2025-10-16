const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { uploadTranscript: uploadHandler, getByProject, updateTranscript, uploadSchema, updateSchema, byProjectSchema } = require('../controllers/transcriptController');
const { uploadTranscript } = require('../utils/upload');

router.post('/upload', protect, uploadTranscript.single('file'), validate(uploadSchema), uploadHandler);
router.get('/:projectId', protect, validate(byProjectSchema), getByProject);
router.put('/:id', protect, validate(updateSchema), updateTranscript);

module.exports = router;
