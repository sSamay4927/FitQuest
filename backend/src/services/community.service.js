/**
 * Community Service
 * Business logic for social features
 */

const SocialPost = require('../models/SocialPost.model');
const User = require('../models/User.model');
const { ApiError } = require('../middleware/error.middleware');

const communityService = {
    /**
     * Get social feed
     */
    getFeed: async (userId, filters = {}) => {
        const { page = 1, limit = 20, type } = filters;

        // Get user's following list
        const user = await User.findById(userId).select('following');
        const followingIds = user?.following || [];

        // Include own posts and following posts
        const query = {
            isPublic: true,
            $or: [{ user: userId }, { user: { $in: followingIds } }],
        };

        if (type) query.type = type;

        const [posts, total] = await Promise.all([
            SocialPost.find(query)
                .populate('user', 'username avatar retroProfile.level retroProfile.characterClass')
                .populate('comments.user', 'username avatar')
                .sort('-createdAt')
                .skip((page - 1) * limit)
                .limit(limit),
            SocialPost.countDocuments(query),
        ]);

        return {
            posts: posts.map((post) => ({
                ...post.toJSON(),
                isLiked: post.likes.some((id) => id.toString() === userId.toString()),
            })),
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit),
            },
        };
    },

    /**
     * Create post
     */
    createPost: async (userId, postData) => {
        const post = new SocialPost({
            ...postData,
            user: userId,
        });

        await post.save();
        await post.populate('user', 'username avatar retroProfile.level retroProfile.characterClass');

        return post;
    },

    /**
     * Create workout completion post (auto-generated)
     */
    createWorkoutPost: async (userId, workoutLog, workout) => {
        const post = new SocialPost({
            user: userId,
            type: 'workout_complete',
            content: `Just completed "${workout.retroTheme?.questName || workout.name}"! 💪`,
            metadata: {
                workoutId: workout._id,
                workoutLogId: workoutLog._id,
                xpEarned: workoutLog.xpEarned?.total || 0,
            },
            retroEmoji: '⚔️',
        });

        await post.save();
        return post;
    },

    /**
     * Like/unlike post
     */
    toggleLike: async (postId, userId) => {
        const post = await SocialPost.findById(postId);
        if (!post) throw new ApiError(404, 'Post not found!');

        const likeIndex = post.likes.findIndex((id) => id.toString() === userId.toString());
        let liked;

        if (likeIndex > -1) {
            post.likes.splice(likeIndex, 1);
            liked = false;
        } else {
            post.likes.push(userId);
            liked = true;
        }

        await post.save();

        return {
            liked,
            likeCount: post.likes.length,
            message: liked ? '❤️ Liked!' : 'Unliked',
        };
    },

    /**
     * Add comment
     */
    addComment: async (postId, userId, content) => {
        const post = await SocialPost.findById(postId);
        if (!post) throw new ApiError(404, 'Post not found!');

        post.comments.push({ user: userId, content });
        await post.save();

        // Get populated comment
        await post.populate('comments.user', 'username avatar');
        const newComment = post.comments[post.comments.length - 1];

        return {
            comment: newComment,
            commentCount: post.comments.length,
        };
    },

    /**
     * Delete post
     */
    deletePost: async (postId, userId) => {
        const post = await SocialPost.findById(postId);
        if (!post) throw new ApiError(404, 'Post not found!');

        if (post.user.toString() !== userId.toString()) {
            throw new ApiError(403, 'Not authorized to delete this post!');
        }

        await post.deleteOne();
        return { message: 'Post deleted' };
    },

    /**
     * Follow user
     */
    followUser: async (userId, targetUserId) => {
        if (userId.toString() === targetUserId.toString()) {
            throw new ApiError(400, 'Cannot follow yourself!');
        }

        const [user, targetUser] = await Promise.all([
            User.findById(userId),
            User.findById(targetUserId),
        ]);

        if (!targetUser) throw new ApiError(404, 'User not found!');

        const isFollowing = user.following.includes(targetUserId);

        if (isFollowing) {
            // Unfollow
            user.following = user.following.filter((id) => id.toString() !== targetUserId.toString());
            targetUser.followers = targetUser.followers.filter((id) => id.toString() !== userId.toString());
        } else {
            // Follow
            user.following.push(targetUserId);
            targetUser.followers.push(userId);
        }

        await Promise.all([user.save(), targetUser.save()]);

        return {
            isFollowing: !isFollowing,
            followersCount: targetUser.followers.length,
            message: isFollowing ? 'Unfollowed' : `Now following ${targetUser.username}!`,
        };
    },

    /**
     * Get leaderboard
     */
    getLeaderboard: async (type = 'xp', limit = 20) => {
        let sortField;
        switch (type) {
            case 'level':
                sortField = { 'retroProfile.level': -1, 'retroProfile.xp': -1 };
                break;
            case 'streak':
                sortField = { currentStreak: -1 };
                break;
            case 'workouts':
                sortField = { 'retroProfile.totalWorkoutsCompleted': -1 };
                break;
            default:
                sortField = { 'retroProfile.totalXPEarned': -1 };
        }

        const users = await User.find({ 'settings.privacy.showOnLeaderboard': { $ne: false } })
            .select('username avatar retroProfile.level retroProfile.totalXPEarned retroProfile.characterClass retroProfile.totalWorkoutsCompleted currentStreak')
            .sort(sortField)
            .limit(limit);

        return users.map((user, index) => ({
            rank: index + 1,
            userId: user._id,
            username: user.username,
            avatar: user.avatar,
            level: user.retroProfile?.level || 1,
            xp: user.retroProfile?.totalXPEarned || 0,
            characterClass: user.retroProfile?.characterClass || 'Hero',
            workouts: user.retroProfile?.totalWorkoutsCompleted || 0,
            streak: user.currentStreak || 0,
        }));
    },

    /**
     * Get user profile for community view
     */
    getUserProfile: async (userId, viewerId) => {
        const user = await User.findById(userId)
            .select('username avatar bio retroProfile currentStreak followers following createdAt')
            .populate('followers', 'username avatar')
            .populate('following', 'username avatar');

        if (!user) throw new ApiError(404, 'Hero not found!');

        const isFollowing = viewerId
            ? user.followers.some((f) => f._id.toString() === viewerId.toString())
            : false;

        // Get recent posts
        const recentPosts = await SocialPost.find({ user: userId, isPublic: true })
            .sort('-createdAt')
            .limit(5);

        return {
            user: {
                ...user.toJSON(),
                isFollowing,
                followersCount: user.followers.length,
                followingCount: user.following.length,
            },
            recentPosts,
        };
    },
};

module.exports = communityService;
