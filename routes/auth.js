const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  deactivateAccount
} = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { validate, userSchemas } = require('../middleware/validation');

// Public routes
router.post('/register', validate(userSchemas.register), register);
router.post('/login', validate(userSchemas.login), login);

// Protected routes
router.get('/me', authenticateToken, getMe);
router.put('/profile', authenticateToken, validate(userSchemas.updateProfile), updateProfile);
router.put('/change-password', authenticateToken, changePassword);
router.delete('/deactivate', authenticateToken, deactivateAccount);

module.exports = router;