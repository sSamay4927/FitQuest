/**
 * League Service
 * Business logic for weekly leagues
 */

const League = require('../models/League.model');
const User = require('../models/User.model');
const { emitToLeague, emitToUser, emitToFeed } = require('../config/socketManager');
const { ApiError } = require('../middleware/error.middleware');
const { HTTP_STATUS } = require('../utils/constants');
const logger = require('../utils/logger');

/**
 * Get or create current week's leagues
 */
const getOrCreateWeeklyLeagues = async () => {
    let leagues = await League.getActiveLeagues();

    if (leagues.length === 0) {
        leagues = await League.createWeeklyLeagues();
        logger.info('📊 Created new weekly leagues');
    }

    return leagues;
};

/**
 * Get user's current league
 */
const getUserLeague = async (userId) => {
    const league = await League.getUserLeague(userId);

    if (!league) {
        return null;
    }

    const member = league.members.find(m => m.user.toString() === userId.toString());

    return {
        league: {
            id: league._id,
            name: league.name,
            tier: league.tier,
            week: league.week,
            startDate: league.startDate,
            endDate: league.endDate,
            memberCount: league.members.length,
            retroTheme: league.retroTheme,
        },
        myPosition: {
            rank: member?.rank,
            compositeScore: member?.compositeScore,
            scores: member?.scores,
            weeklyStats: member?.weeklyStats,
            weekResult: member?.weekResult,
        },
        zones: {
            promotionZone: league.settings.promotionZone,
            demotionZone: league.settings.demotionZone,
        },
    };
};

/**
 * Join a league (auto-assign to appropriate tier)
 */
const joinLeague = async (userId) => {
    // Check if already in a league
    const existing = await League.getUserLeague(userId);
    if (existing) {
        throw new ApiError('Already in a league this week', HTTP_STATUS.BAD_REQUEST);
    }

    // Get user's level to determine starting tier
    const user = await User.findById(userId);
    let startTier = 'bronze';

    if (user?.retroProfile?.level >= 20) {
        startTier = 'gold';
    } else if (user?.retroProfile?.level >= 10) {
        startTier = 'silver';
    }

    // Find an available league in that tier
    const leagues = await getOrCreateWeeklyLeagues();
    let targetLeague = leagues.find(
        l => l.tier === startTier && l.members.length < l.settings.maxMembers
    );

    // If tier is full, try lower tier
    if (!targetLeague) {
        const tierOrder = ['bronze', 'silver', 'gold', 'elite'];
        const startIdx = tierOrder.indexOf(startTier);

        for (let i = startIdx; i >= 0; i--) {
            targetLeague = leagues.find(
                l => l.tier === tierOrder[i] && l.members.length < l.settings.maxMembers
            );
            if (targetLeague) break;
        }
    }

    if (!targetLeague) {
        throw new ApiError('No available leagues', HTTP_STATUS.SERVICE_UNAVAILABLE);
    }

    targetLeague.addMember(userId);
    await targetLeague.save();

    // Emit events
    emitToLeague(targetLeague._id, 'league:member-joined', {
        userId,
        username: user?.username,
        memberCount: targetLeague.members.length,
    });

    emitToFeed('league_joined', {
        userId,
        username: user?.username,
        leagueTier: targetLeague.tier,
    });

    logger.info(`User ${userId} joined ${targetLeague.tier} league`);

    return getUserLeague(userId);
};

/**
 * Get league leaderboard
 */
const getLeagueLeaderboard = async (leagueId) => {
    const league = await League.findById(leagueId)
        .populate('members.user', 'username profilePicture retroProfile');

    if (!league) {
        throw new ApiError('League not found', HTTP_STATUS.NOT_FOUND);
    }

    const leaderboard = league.members
        .sort((a, b) => a.rank - b.rank)
        .map(m => ({
            user: {
                id: m.user._id,
                username: m.user.username,
                profilePicture: m.user.profilePicture,
                level: m.user.retroProfile?.level,
                characterClass: m.user.retroProfile?.characterClass,
            },
            rank: m.rank,
            compositeScore: m.compositeScore,
            scores: m.scores,
            weeklyStats: m.weeklyStats,
            weekResult: m.weekResult,
        }));

    return {
        league: {
            id: league._id,
            name: league.name,
            tier: league.tier,
            endDate: league.endDate,
            retroTheme: league.retroTheme,
        },
        promotionZone: league.settings.promotionZone,
        demotionZone: league.settings.demotionZone,
        leaderboard,
    };
};

/**
 * Update member activity in league
 */
const updateMemberActivity = async (userId, activityType, value = 1) => {
    const league = await League.getUserLeague(userId);

    if (!league) {
        return null;
    }

    const member = league.updateMemberActivity(userId, activityType, value);
    await league.save();

    // Emit leaderboard update
    const leaderboard = league.getLeaderboard();
    emitToLeague(league._id, 'league:leaderboard-update', {
        leaderboard,
    });

    return member;
};

/**
 * Complete all active leagues (called by scheduler)
 */
const completeActiveLeagues = async () => {
    const now = new Date();
    const leagues = await League.find({
        status: 'active',
        endDate: { $lte: now },
    });

    for (const league of leagues) {
        const results = league.complete();
        await league.save();

        // Notify all members
        for (const member of league.members) {
            let message;
            if (results.promoted.includes(member.user)) {
                message = `🎉 Promoted to ${getNextTier(league.tier)}! Great work this week!`;
            } else if (results.demoted.includes(member.user)) {
                message = `📉 Demoted to ${getPrevTier(league.tier)}. Come back stronger!`;
            } else {
                message = `📊 You stayed in ${league.tier}. Keep pushing!`;
            }

            emitToUser(member.user, 'league:week-result', {
                tier: league.tier,
                rank: member.rank,
                result: member.weekResult,
                message,
            });
        }

        logger.info(`📊 League completed: ${league.name}`);
    }

    return leagues;
};

/**
 * Get tier progression helpers
 */
const getNextTier = (tier) => {
    const tiers = ['bronze', 'silver', 'gold', 'elite'];
    const idx = tiers.indexOf(tier);
    return idx < tiers.length - 1 ? tiers[idx + 1] : tier;
};

const getPrevTier = (tier) => {
    const tiers = ['bronze', 'silver', 'gold', 'elite'];
    const idx = tiers.indexOf(tier);
    return idx > 0 ? tiers[idx - 1] : tier;
};

/**
 * Get all leagues with basic info
 */
const getAllLeagues = async () => {
    const leagues = await League.find({ status: 'active' })
        .select('name tier week memberCount settings.maxMembers retroTheme')
        .sort({ tierOrder: -1 });

    return leagues.map(l => ({
        id: l._id,
        name: l.name,
        tier: l.tier,
        memberCount: l.members?.length || 0,
        maxMembers: l.settings?.maxMembers || 20,
        retroTheme: l.retroTheme,
    }));
};

module.exports = {
    getOrCreateWeeklyLeagues,
    getUserLeague,
    joinLeague,
    getLeagueLeaderboard,
    updateMemberActivity,
    completeActiveLeagues,
    getAllLeagues,
};
