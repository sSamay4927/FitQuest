/**
 * Challenge Controller
 * HTTP handlers for challenge endpoints
 */

const challengeService = require('../services/challenge.service');
const { asyncHandler } = require('../middleware/error.middleware');
const { HTTP_STATUS } = require('../utils/constants');

/**
 * @desc    Get available challenges
 * @route   GET /api/challenges
 * @access  Public
 */
const getChallenges = asyncHandler(async (req, res) => {
    const { status, type, metric } = req.query;

    const challenges = await challengeService.getAvailableChallenges({
        status,
        type,
        metric,
    });

    res.status(HTTP_STATUS.OK).json({
        success: true,
        data: challenges,
        count: challenges.length,
    });
});

/**
 * @desc    Get single challenge
 * @route   GET /api/challenges/:id
 * @access  Public
 */
const getChallenge = asyncHandler(async (req, res) => {
    const challenge = await challengeService.getChallengeById(req.params.id);

    res.status(HTTP_STATUS.OK).json({
        success: true,
        data: challenge,
    });
});

/**
 * @desc    Create a challenge
 * @route   POST /api/challenges
 * @access  Private
 */
const createChallenge = asyncHandler(async (req, res) => {
    const challenge = await challengeService.createChallenge(req.body, req.user._id);

    res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: '⚔️ Challenge created! Gather your warriors!',
        data: challenge,
    });
});

/**
 * @desc    Join a challenge
 * @route   POST /api/challenges/:id/join
 * @access  Private
 */
const joinChallenge = asyncHandler(async (req, res) => {
    const challenge = await challengeService.joinChallenge(req.params.id, req.user._id);

    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: '⚔️ You have entered the arena!',
        data: {
            challengeId: challenge._id,
            participantCount: challenge.participantCount,
        },
    });
});

/**
 * @desc    Leave a challenge
 * @route   POST /api/challenges/:id/leave
 * @access  Private
 */
const leaveChallenge = asyncHandler(async (req, res) => {
    const result = await challengeService.leaveChallenge(req.params.id, req.user._id);

    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: result.message,
    });
});

/**
 * @desc    Get my active challenges
 * @route   GET /api/challenges/my
 * @access  Private
 */
const getMyChallenges = asyncHandler(async (req, res) => {
    const challenges = await challengeService.getUserChallenges(req.user._id);

    res.status(HTTP_STATUS.OK).json({
        success: true,
        data: challenges,
        count: challenges.length,
    });
});

/**
 * @desc    Get challenge leaderboard
 * @route   GET /api/challenges/:id/leaderboard
 * @access  Public
 */
const getLeaderboard = asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20;
    const leaderboard = await challengeService.getChallengeLeaderboard(req.params.id, limit);

    res.status(HTTP_STATUS.OK).json({
        success: true,
        data: leaderboard,
    });
});

/**
 * @desc    Update my score in a challenge (for testing)
 * @route   POST /api/challenges/:id/score
 * @access  Private
 */
const updateScore = asyncHandler(async (req, res) => {
    const result = await challengeService.updateParticipantScore(
        req.params.id,
        req.user._id,
        req.body
    );

    if (!result) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
            success: false,
            error: 'Not in this challenge or challenge not active',
        });
    }

    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: result.rankChanged
            ? `Rank changed: #${result.oldRank} → #${result.newRank}`
            : 'Score updated',
        data: result,
    });
});

/**
 * @desc    Create quick sprint challenge
 * @route   POST /api/challenges/sprint
 * @access  Private (Admin or system)
 */
const createSprint = asyncHandler(async (req, res) => {
    const { metric, duration } = req.body;

    const challenge = await challengeService.createSprintChallenge(
        metric || 'calories',
        duration || 15
    );

    res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: '⚡ Sprint challenge started!',
        data: challenge,
    });
});

module.exports = {
    getChallenges,
    getChallenge,
    createChallenge,
    joinChallenge,
    leaveChallenge,
    getMyChallenges,
    getLeaderboard,
    updateScore,
    createSprint,
};
