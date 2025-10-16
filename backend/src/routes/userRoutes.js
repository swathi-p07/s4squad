const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { getUser, updateUser, getUserSchema, updateUserSchema } = require('../controllers/userController');

router.get('/:id', protect, validate(getUserSchema), getUser);
router.put('/:id', protect, validate(updateUserSchema), updateUser);

module.exports = router;
