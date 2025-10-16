const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { createTask, getByProject, updateTask, deleteTask, createSchema, updateSchema, byProjectSchema, deleteSchema } = require('../controllers/taskController');

router.post('/', protect, validate(createSchema), createTask);
router.get('/:projectId', protect, validate(byProjectSchema), getByProject);
router.put('/:id', protect, validate(updateSchema), updateTask);
router.delete('/:id', protect, validate(deleteSchema), deleteTask);

module.exports = router;
