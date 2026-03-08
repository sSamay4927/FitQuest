/**
 * User Service
 * Business logic for user profile management
 */

const User = require('../models/User.model');
const { ApiError } = require('../middleware/error.middleware');
const { uploadImage, deleteImage } = require('../config/cloudinary');
const { calculateUserLevel, calculateBMI } = require('../utils/helpers');

const userService = {
    /**
     * Get user profile by ID
     */
    getProfile: async (userId) => {
        const user = await User.findById(userId)
            .select('-password -refreshToken')
            .populate('followers', 'username avatar retroProfile.level')
            .populate('following', 'username avatar retroProfile.level');

        if (!user) {
            throw new ApiError(404, 'Hero not found in the realm!');
        }

        return user;
    },

    /**
     * Update user profile
     */
    updateProfile: async (userId, updateData) => {
        const allowedFields = [
            'firstName',
            'lastName',
            'dateOfBirth',
            'gender',
            'height',
            'weight',
            'fitnessLevel',
            'fitnessGoals',
            'bio',
            'workoutPreferences',
            'nutritionSettings',
            'settings',
        ];

        // Filter to only allowed fields
        const filteredData = {};
        allowedFields.forEach((field) => {
            if (updateData[field] !== undefined) {
                filteredData[field] = updateData[field];
            }
        });

        // Calculate BMI if height and weight provided
        if (filteredData.height && filteredData.weight) {
            const bmi = calculateBMI(filteredData.weight, filteredData.height);
            // Add to body metrics history
            filteredData.$push = {
                bodyMetricsHistory: {
                    date: new Date(),
                    weight: filteredData.weight,
                    bmi,
                },
            };
        }

        const user = await User.findByIdAndUpdate(userId, filteredData, {
            new: true,
            runValidators: true,
        }).select('-password -refreshToken');

        if (!user) {
            throw new ApiError(404, 'Hero not found!');
        }

        return user;
    },

    /**
     * Update avatar
     */
    updateAvatar: async (userId, file) => {
        const user = await User.findById(userId);
        if (!user) {
            throw new ApiError(404, 'Hero not found!');
        }

        // Delete old avatar if exists
        if (user.avatarPublicId) {
            await deleteImage(user.avatarPublicId);
        }

        // Upload new avatar
        const result = await uploadImage(file.path, 'avatars');

        user.avatar = result.secure_url;
        user.avatarPublicId = result.public_id;
        await user.save();

        return {
            avatar: user.avatar,
            message: 'Avatar updated! Your hero looks great!',
        };
    },

    /**
     * Update character class
     */
    updateCharacterClass: async (userId, characterClass) => {
        const validClasses = ['Warrior', 'Ninja', 'Monk', 'Mage'];
        if (!validClasses.includes(characterClass)) {
            throw new ApiError(400, 'Invalid character class!');
        }

        const user = await User.findById(userId);
        if (!user) {
            throw new ApiError(404, 'Hero not found!');
        }

        user.retroProfile.characterClass = characterClass;
        user.initializeRetroProfile(); // Re-initialize stats based on class
        await user.save();

        return {
            retroProfile: user.retroProfile,
            message: `Class changed to ${characterClass}!`,
        };
    },

    /**
     * Get user stats summary
     */
    getStats: async (userId) => {
        const user = await User.findById(userId).select(
            'retroProfile currentStreak longestStreak totalWorkouts createdAt'
        );

        if (!user) {
            throw new ApiError(404, 'Hero not found!');
        }

        const daysSinceJoined = Math.floor(
            (Date.now() - user.createdAt) / (1000 * 60 * 60 * 24)
        );

        return {
            level: user.retroProfile.level,
            xp: user.retroProfile.xp,
            xpToNextLevel: user.retroProfile.xpToNextLevel,
            totalXPEarned: user.retroProfile.totalXPEarned,
            characterClass: user.retroProfile.characterClass,
            stats: user.retroProfile.stats,
            currentStreak: user.currentStreak,
            longestStreak: user.longestStreak,
            totalWorkouts: user.retroProfile.totalWorkoutsCompleted,
            daysSinceJoined,
            achievements: user.retroProfile.unlockedAchievements?.length || 0,
        };
    },

    /**
     * Add XP to user
     */
    addXP: async (userId, xpAmount, source = 'workout') => {
        const user = await User.findById(userId);
        if (!user) {
            throw new ApiError(404, 'Hero not found!');
        }

        const oldLevel = user.retroProfile.level;
        user.retroProfile.xp += xpAmount;
        user.retroProfile.totalXPEarned += xpAmount;

        // Check for level up
        const newLevel = calculateUserLevel(user.retroProfile.totalXPEarned);
        const leveledUp = newLevel > oldLevel;

        if (leveledUp) {
            user.retroProfile.level = newLevel;
            // Increase stats on level up
            const statBonus = Math.floor(newLevel / 5) + 1;
            user.retroProfile.stats.STR += statBonus;
            user.retroProfile.stats.DEX += statBonus;
            user.retroProfile.stats.END += statBonus;
            user.retroProfile.stats.VIT += statBonus;
        }

        // Update XP to next level
        const { XP_PER_LEVEL_BASE, XP_MULTIPLIER } = require('../utils/constants').RETRO_GAME;
        user.retroProfile.xpToNextLevel = Math.floor(
            XP_PER_LEVEL_BASE * Math.pow(XP_MULTIPLIER, newLevel)
        );

        await user.save();

        return {
            xpGained: xpAmount,
            source,
            currentXP: user.retroProfile.xp,
            level: user.retroProfile.level,
            leveledUp,
            xpToNextLevel: user.retroProfile.xpToNextLevel,
        };
    },

    /**
     * Get leaderboard
     */
    getLeaderboard: async (type = 'xp', limit = 10) => {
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

        const users = await User.find({ 'settings.privacy.showOnLeaderboard': true })
            .select('username avatar retroProfile.level retroProfile.totalXPEarned retroProfile.characterClass currentStreak')
            .sort(sortField)
            .limit(limit);

        return users.map((user, index) => ({
            rank: index + 1,
            username: user.username,
            avatar: user.avatar,
            level: user.retroProfile.level,
            xp: user.retroProfile.totalXPEarned,
            characterClass: user.retroProfile.characterClass,
            streak: user.currentStreak,
        }));
    },
};

module.exports = userService;
