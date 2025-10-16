const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { validate, Joi } = require('../middleware/validate');
const { createScript, getByProject, updateScript, deleteScript, aiSuggest, createSchema, updateSchema, deleteSchema, byProjectSchema } = require('../controllers/scriptController');

router.post('/', protect, validate(createSchema), createScript);
router.get('/:projectId', protect, validate(byProjectSchema), getByProject);
router.put('/:id', protect, validate(updateSchema), updateScript);
router.delete('/:id', protect, validate(deleteSchema), deleteScript);
router.post('/ai-suggest', protect, validate({ body: Joi.object({ content: Joi.string().allow('') }) }), aiSuggest);

module.exports = router;
