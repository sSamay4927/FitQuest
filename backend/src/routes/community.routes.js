/**
 * Community Routes
 * API endpoints for social features
 */

const express = require('express');
const router = express.Router();
const communityController = require('../controllers/community.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');

// Public routes
router.get('/leaderboard', communityController.getLeaderboard);
router.get('/users/:userId', optionalAuth, communityController.getUserProfile);

// Protected routes
router.use(protect);

// Feed
router.get('/feed', communityController.getFeed);

// Posts
router.post('/posts', communityController.createPost);
router.post('/posts/:postId/like', communityController.toggleLike);
router.post('/posts/:postId/comments', communityController.addComment);
router.delete('/posts/:postId', communityController.deletePost);

// Following
router.post('/users/:userId/follow', communityController.followUser);

module.exports = router;
