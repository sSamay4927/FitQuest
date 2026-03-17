/**
 * Challenge Service
 * Business logic for real-time challenges
 */

const Challenge = require('../models/Challenge.model');
const User = require('../models/User.model');
const { emitToChallenge, emitLeaderboardUpdate, emitRankChange, emitToFeed } = require('../config/socketManager');
const { ApiError } = require('../middleware/error.middleware');
const { HTTP_STATUS } = require('../utils/constants');
const logger = require('../utils/logger');

/**
 * Create a new challenge
 */
const createChallenge = async (challengeData, creatorId = null) => {
    const { name, description, type, metric, startTime, duration, maxParticipants, isPublic } = challengeData;

    // Calculate end time
    const start = new Date(startTime);
    const endTime = new Date(start.getTime() + duration * 60 * 1000);

    const challenge = new Challenge({
        name,
        description,
        type,
        metric,
        startTime: start,
        endTime,
        duration,
        maxParticipants: maxParticipants || 50,
        isPublic: isPublic !== false,
        createdBy: creatorId,
        status: start <= new Date() ? 'live' : 'scheduled',
    });

    await challenge.save();
    logger.info(`⚔️ Challenge created: ${name}`);

    return challenge;
};

/**
 * Get available challenges
 */
const getAvailableChallenges = async (filters = {}) => {
    const query = {};

    if (filters.status) {
        query.status = filters.status;
    } else {
        query.status = { $in: ['scheduled', 'live'] };
    }

    if (filters.type) {
        query.type = filters.type;
    }

    if (filters.metric) {
        query.metric = filters.metric;
    }

    const challenges = await Challenge.find(query)
        .populate('participants.user', 'username retroProfile.level retroProfile.characterClass')
        .sort({ startTime: 1 });

    return challenges;
};

/**
 * Get challenge by ID
 */
const getChallengeById = async (challengeId) => {
    const challenge = await Challenge.findById(challengeId)
        .populate('participants.user', 'username profilePicture retroProfile');

    if (!challenge) {
        throw new ApiError('Challenge not found', HTTP_STATUS.NOT_FOUND);
    }

    return challenge;
};

/**
 * Join a challenge
 */
const joinChallenge = async (challengeId, userId) => {
    const challenge = await Challenge.findById(challengeId);

    if (!challenge) {
        throw new ApiError('Challenge not found', HTTP_STATUS.NOT_FOUND);
    }

    if (challenge.status === 'completed') {
        throw new ApiError('This challenge has ended', HTTP_STATUS.BAD_REQUEST);
    }

    challenge.addParticipant(userId);
    await challenge.save();

    // Emit to challenge room
    emitToChallenge(challengeId, 'challenge:participant-joined', {
        userId,
        participantCount: challenge.participantCount,
    });

    // Emit to global feed
    const user = await User.findById(userId).select('username');
    emitToFeed('challenge_joined', {
        userId,
        username: user?.username,
        challengeName: challenge.name,
    });

    logger.info(`User ${userId} joined challenge ${challengeId}`);

    return challenge;
};

/**
 * Leave a challenge
 */
const leaveChallenge = async (challengeId, userId) => {
    const challenge = await Challenge.findById(challengeId);

    if (!challenge) {
        throw new ApiError('Challenge not found', HTTP_STATUS.NOT_FOUND);
    }

    if (challenge.status === 'live') {
        throw new ApiError('Cannot leave a live challenge', HTTP_STATUS.BAD_REQUEST);
    }

    challenge.participants = challenge.participants.filter(
        p => p.user.toString() !== userId.toString()
    );

    await challenge.save();

    return { message: 'Left challenge successfully' };
};

/**
 * Update participant score (called when user logs activity)
 */
const updateParticipantScore = async (challengeId, userId, scoreUpdate) => {
    const challenge = await Challenge.findById(challengeId);

    if (!challenge || challenge.status !== 'live') {
        return null;
    }

    const participant = challenge.participants.find(
        p => p.user.toString() === userId.toString()
    );

    if (!participant) {
        return null;
    }

    // Calculate new score based on metric type
    let newScore = participant.score;
    const metrics = {};

    switch (challenge.metric) {
        case 'calories':
            metrics.calories = (participant.metrics.calories || 0) + (scoreUpdate.calories || 0);
            newScore = metrics.calories;
            break;
        case 'hydration':
            metrics.hydrationScore = scoreUpdate.hydrationScore || participant.metrics.hydrationScore;
            newScore = metrics.hydrationScore;
            break;
        case 'protein':
            metrics.proteinGrams = (participant.metrics.proteinGrams || 0) + (scoreUpdate.protein || 0);
            newScore = metrics.proteinGrams;
            break;
        case 'workout_volume':
            metrics.setsCompleted = (participant.metrics.setsCompleted || 0) + (scoreUpdate.sets || 0);
            metrics.workoutMinutes = (participant.metrics.workoutMinutes || 0) + (scoreUpdate.minutes || 0);
            newScore = metrics.setsCompleted * 10 + metrics.workoutMinutes;
            break;
        default:
            newScore = participant.score + (scoreUpdate.points || 0);
    }

    const { oldRank, newRank, rankChanged } = challenge.updateScore(userId, newScore, metrics);

    await challenge.save();

    // Emit leaderboard update
    const leaderboard = challenge.getLeaderboard();
    emitLeaderboardUpdate(challengeId, leaderboard);

    // Emit rank change notification if applicable
    if (rankChanged) {
        emitRankChange(userId, challengeId, oldRank, newRank);
    }

    return { newScore, oldRank, newRank, rankChanged };
};

/**
 * Get user's active challenges
 */
const getUserChallenges = async (userId) => {
    const challenges = await Challenge.find({
        'participants.user': userId,
        status: { $in: ['scheduled', 'live'] },
    }).populate('participants.user', 'username retroProfile');

    return challenges.map(challenge => {
        const participant = challenge.participants.find(
            p => p.user._id.toString() === userId.toString()
        );
        return {
            ...challenge.toObject(),
            myRank: participant?.rank,
            myScore: participant?.score,
        };
    });
};

/**
 * Get challenge leaderboard
 */
const getChallengeLeaderboard = async (challengeId, limit = 20) => {
    const challenge = await Challenge.findById(challengeId)
        .populate('participants.user', 'username profilePicture retroProfile');

    if (!challenge) {
        throw new ApiError('Challenge not found', HTTP_STATUS.NOT_FOUND);
    }

    const leaderboard = challenge.participants
        .sort((a, b) => a.rank - b.rank)
        .slice(0, limit)
        .map(p => ({
            user: {
                id: p.user._id,
                username: p.user.username,
                profilePicture: p.user.profilePicture,
                level: p.user.retroProfile?.level,
                characterClass: p.user.retroProfile?.characterClass,
            },
            score: p.score,
            rank: p.rank,
            metrics: p.metrics,
        }));

    return {
        challengeId,
        name: challenge.name,
        metric: challenge.metric,
        timeRemaining: challenge.status === 'live' ? challenge.endTime - new Date() : null,
        leaderboard,
    };
};

/**
 * Complete a challenge and distribute rewards
 */
const completeChallenge = async (challengeId) => {
    const challenge = await Challenge.findById(challengeId);

    if (!challenge) {
        throw new ApiError('Challenge not found', HTTP_STATUS.NOT_FOUND);
    }

    const results = challenge.complete();
    await challenge.save();

    // Distribute XP rewards
    const rewards = challenge.xpReward;
    const topThree = results.topThree;

    for (let i = 0; i < topThree.length; i++) {
        const userId = topThree[i];
        const xp = i === 0 ? rewards.first : i === 1 ? rewards.second : rewards.third;

        const user = await User.findById(userId);
        if (user) {
            user.addXP(xp);
            await user.save();
        }
    }

    // Participation XP for others
    for (const participant of challenge.participants) {
        if (!topThree.includes(participant.user)) {
            const user = await User.findById(participant.user);
            if (user) {
                user.addXP(rewards.participation);
                await user.save();
            }
        }
    }

    // Emit completion event
    emitToChallenge(challengeId, 'challenge:completed', {
        results,
        rewards,
    });

    logger.info(`⚔️ Challenge completed: ${challenge.name}`);

    return results;
};

/**
 * Start scheduled challenges that are due
 */
const startDueChallenges = async () => {
    const challenges = await Challenge.startDueChallenges();

    for (const challenge of challenges) {
        emitToChallenge(challenge._id, 'challenge:started', {
            challengeId: challenge._id,
            name: challenge.name,
            endTime: challenge.endTime,
        });
    }

    return challenges;
};

/**
 * Complete ended challenges
 */
const completeEndedChallenges = async () => {
    const challenges = await Challenge.completeEndedChallenges();

    for (const challenge of challenges) {
        await completeChallenge(challenge._id);
    }

    return challenges;
};

/**
 * Create quick sprint challenge templates
 */
const createSprintChallenge = async (metric, durationMinutes = 15) => {
    const names = {
        calories: 'Calorie Burn Sprint',
        hydration: 'Hydration Race',
        protein: 'Protein Power Hour',
        workout_volume: 'Volume Blitz',
    };

    return createChallenge({
        name: names[metric] || 'Sprint Challenge',
        description: `${durationMinutes}-minute ${metric} challenge!`,
        type: 'sprint',
        metric,
        startTime: new Date(),
        duration: durationMinutes,
        maxParticipants: 30,
        isPublic: true,
    });
};

module.exports = {
    createChallenge,
    getAvailableChallenges,
    getChallengeById,
    joinChallenge,
    leaveChallenge,
    updateParticipantScore,
    getUserChallenges,
    getChallengeLeaderboard,
    completeChallenge,
    startDueChallenges,
    completeEndedChallenges,
    createSprintChallenge,
};
