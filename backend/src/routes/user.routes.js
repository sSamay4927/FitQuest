/**
 * User Routes
 * API endpoints for user management
 */

const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');
const { validateBody } = require('../middleware/validation.middleware');
const { uploadSingleImage } = require('../middleware/upload.middleware');
const { profileUpdateSchema } = require('../utils/validators');

// All routes require authentication
router.use(protect);

// Profile routes
router.get('/me', userController.getMe);
router.patch('/me', validateBody(profileUpdateSchema), userController.updateProfile);
router.post('/me/avatar', uploadSingleImage('avatar'), userController.updateAvatar);
router.patch('/me/class', userController.updateCharacterClass);
router.get('/me/stats', userController.getMyStats);

// Public user routes
router.get('/leaderboard', userController.getLeaderboard);
router.get('/:id', userController.getUserById);

module.exports = router;
