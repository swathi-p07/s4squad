const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { createComment, getByProject, deleteComment, createSchema, byProjectSchema, deleteSchema } = require('../controllers/commentController');

router.post('/', protect, validate(createSchema), createComment);
router.get('/:projectId', protect, validate(byProjectSchema), getByProject);
router.delete('/:id', protect, validate(deleteSchema), deleteComment);

module.exports = router;
