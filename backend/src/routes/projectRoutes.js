const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  createProjectSchema,
  updateProjectSchema,
  getOrDeleteProjectSchema,
} = require('../controllers/projectController');

router.post('/', protect, validate(createProjectSchema), createProject);
router.get('/', protect, getProjects);
router.get('/:id', protect, validate(getOrDeleteProjectSchema), getProjectById);
router.put('/:id', protect, validate(updateProjectSchema), updateProject);
router.delete('/:id', protect, validate(getOrDeleteProjectSchema), deleteProject);

module.exports = router;
