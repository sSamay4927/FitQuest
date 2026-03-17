/**
 * League Controller
 * HTTP handlers for league endpoints
 */

const leagueService = require('../services/league.service');
const { asyncHandler } = require('../middleware/error.middleware');
const { HTTP_STATUS } = require('../utils/constants');

/**
 * @desc    Get all active leagues
 * @route   GET /api/leagues
 * @access  Public
 */
const getLeagues = asyncHandler(async (req, res) => {
    const leagues = await leagueService.getAllLeagues();

    res.status(HTTP_STATUS.OK).json({
        success: true,
        data: leagues,
    });
});

/**
 * @desc    Get my current league
 * @route   GET /api/leagues/my
 * @access  Private
 */
const getMyLeague = asyncHandler(async (req, res) => {
    const league = await leagueService.getUserLeague(req.user._id);

    if (!league) {
        return res.status(HTTP_STATUS.OK).json({
            success: true,
            data: null,
            message: 'Not in a league yet. Join one to compete!',
        });
    }

    res.status(HTTP_STATUS.OK).json({
        success: true,
        data: league,
    });
});

/**
 * @desc    Join a league
 * @route   POST /api/leagues/join
 * @access  Private
 */
const joinLeague = asyncHandler(async (req, res) => {
    const league = await leagueService.joinLeague(req.user._id);

    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: `🏆 Welcome to ${league.league.tier} league!`,
        data: league,
    });
});

/**
 * @desc    Get league leaderboard
 * @route   GET /api/leagues/:id/leaderboard
 * @access  Public
 */
const getLeaderboard = asyncHandler(async (req, res) => {
    const leaderboard = await leagueService.getLeagueLeaderboard(req.params.id);

    res.status(HTTP_STATUS.OK).json({
        success: true,
        data: leaderboard,
    });
});

module.exports = {
    getLeagues,
    getMyLeague,
    joinLeague,
    getLeaderboard,
};
