const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { uploadStoryboard } = require('../utils/upload');
const { createStoryboard, getByProject, updateStoryboard, deleteStoryboard, createSchema, updateSchema, deleteSchema, byProjectSchema } = require('../controllers/storyboardController');

router.post('/', protect, uploadStoryboard.single('image'), validate(createSchema), createStoryboard);
router.get('/:projectId', protect, validate(byProjectSchema), getByProject);
router.put('/:id', protect, validate(updateSchema), updateStoryboard);
router.delete('/:id', protect, validate(deleteSchema), deleteStoryboard);

module.exports = router;
