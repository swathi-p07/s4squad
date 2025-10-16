const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  uploadAvatar,
  getUserStats
} = require('../controllers/userController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { validate, userSchemas } = require('../middleware/validation');
const { uploadConfigs, handleUploadError } = require('../middleware/fileUpload');

// All routes are protected
router.use(authenticateToken);

// Get all users (Admin only)
router.get('/', requireRole('admin'), getUsers);

// Get user by ID
router.get('/:id', getUserById);

// Update user
router.put('/:id', validate(userSchemas.updateProfile), updateUser);

// Delete user (Admin only)
router.delete('/:id', requireRole('admin'), deleteUser);

// Upload avatar
router.post('/:id/avatar', uploadConfigs.avatars.single('avatar'), handleUploadError, uploadAvatar);

// Get user statistics
router.get('/:id/stats', getUserStats);

module.exports = router;