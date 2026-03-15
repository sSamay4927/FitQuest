/**
 * Community Controller
 * HTTP handlers for social features
 */

const communityService = require('../services/community.service');
const { asyncHandler } = require('../middleware/error.middleware');

const communityController = {
    /**
     * Get personal feed
     * GET /api/community/feed
     */
    getFeed: asyncHandler(async (req, res) => {
        const result = await communityService.getFeed(req.user._id, req.query);

        res.json({
            success: true,
            data: result,
        });
    }),

    /**
     * Create post
     * POST /api/community/posts
     */
    createPost: asyncHandler(async (req, res) => {
        const post = await communityService.createPost(req.user._id, req.body);

        res.status(201).json({
            success: true,
            message: '📝 Post created!',
            data: { post },
        });
    }),

    /**
     * Like/unlike post
     * POST /api/community/posts/:postId/like
     */
    toggleLike: asyncHandler(async (req, res) => {
        const result = await communityService.toggleLike(req.params.postId, req.user._id);

        res.json({
            success: true,
            message: result.message,
            data: {
                liked: result.liked,
                likeCount: result.likeCount,
            },
        });
    }),

    /**
     * Add comment
     * POST /api/community/posts/:postId/comments
     */
    addComment: asyncHandler(async (req, res) => {
        const { content } = req.body;
        const result = await communityService.addComment(req.params.postId, req.user._id, content);

        res.status(201).json({
            success: true,
            message: '💬 Comment added!',
            data: result,
        });
    }),

    /**
     * Delete post
     * DELETE /api/community/posts/:postId
     */
    deletePost: asyncHandler(async (req, res) => {
        await communityService.deletePost(req.params.postId, req.user._id);

        res.json({
            success: true,
            message: 'Post deleted',
        });
    }),

    /**
     * Follow/unfollow user
     * POST /api/community/users/:userId/follow
     */
    followUser: asyncHandler(async (req, res) => {
        const result = await communityService.followUser(req.user._id, req.params.userId);

        res.json({
            success: true,
            message: result.message,
            data: {
                isFollowing: result.isFollowing,
                followersCount: result.followersCount,
            },
        });
    }),

    /**
     * Get leaderboard
     * GET /api/community/leaderboard
     */
    getLeaderboard: asyncHandler(async (req, res) => {
        const { type = 'xp', limit = 20 } = req.query;
        const leaderboard = await communityService.getLeaderboard(type, parseInt(limit));

        res.json({
            success: true,
            data: { leaderboard },
        });
    }),

    /**
     * Get user profile
     * GET /api/community/users/:userId
     */
    getUserProfile: asyncHandler(async (req, res) => {
        const result = await communityService.getUserProfile(req.params.userId, req.user?._id);

        res.json({
            success: true,
            data: result,
        });
    }),
};

module.exports = communityController;
