/**
 * Socket.IO Manager
 * Real-time communication for challenges, leaderboards, and live updates
 */

const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

let io = null;

// Active rooms tracking
const activeRooms = {
    challenges: new Map(), // challengeId -> Set of userIds
    leagues: new Map(),    // leagueId -> Set of userIds
    spectators: new Map(), // challengeId -> Set of userIds (watching)
};

/**
 * Initialize Socket.IO server
 */
const initializeSocket = (server) => {
    io = socketIO(server, {
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:5173',
            methods: ['GET', 'POST'],
            credentials: true,
        },
        pingTimeout: 60000,
        pingInterval: 25000,
    });

    // Authentication middleware
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.query.token;
            
            if (!token) {
                return next(new Error('Authentication required'));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.id;
            socket.user = { id: decoded.id, email: decoded.email };
            next();
        } catch (error) {
            next(new Error('Invalid token'));
        }
    });

    // Connection handler
    io.on('connection', (socket) => {
        logger.info(`⚡ User connected: ${socket.userId}`);

        // Join user's personal room for direct notifications
        socket.join(`user:${socket.userId}`);

        // --- CHALLENGE EVENTS ---

        // Join a challenge room
        socket.on('challenge:join', (challengeId) => {
            socket.join(`challenge:${challengeId}`);
            
            if (!activeRooms.challenges.has(challengeId)) {
                activeRooms.challenges.set(challengeId, new Set());
            }
            activeRooms.challenges.get(challengeId).add(socket.userId);
            
            logger.debug(`User ${socket.userId} joined challenge ${challengeId}`);
            
            // Notify others in the challenge
            socket.to(`challenge:${challengeId}`).emit('challenge:user-joined', {
                userId: socket.userId,
                timestamp: new Date(),
            });
        });

        // Leave a challenge room
        socket.on('challenge:leave', (challengeId) => {
            socket.leave(`challenge:${challengeId}`);
            activeRooms.challenges.get(challengeId)?.delete(socket.userId);
            logger.debug(`User ${socket.userId} left challenge ${challengeId}`);
        });

        // Spectate a challenge
        socket.on('challenge:spectate', (challengeId) => {
            socket.join(`challenge:${challengeId}:spectators`);
            
            if (!activeRooms.spectators.has(challengeId)) {
                activeRooms.spectators.set(challengeId, new Set());
            }
            activeRooms.spectators.get(challengeId).add(socket.userId);
            
            logger.debug(`User ${socket.userId} spectating challenge ${challengeId}`);
        });

        // Send reaction (spectators)
        socket.on('challenge:reaction', ({ challengeId, reaction, targetUserId }) => {
            io.to(`challenge:${challengeId}`).emit('challenge:reaction-received', {
                fromUserId: socket.userId,
                targetUserId,
                reaction, // 🔥 💧 ⚡ 💪
                timestamp: new Date(),
            });
        });

        // --- LEAGUE EVENTS ---

        socket.on('league:join', (leagueId) => {
            socket.join(`league:${leagueId}`);
            
            if (!activeRooms.leagues.has(leagueId)) {
                activeRooms.leagues.set(leagueId, new Set());
            }
            activeRooms.leagues.get(leagueId).add(socket.userId);
            
            logger.debug(`User ${socket.userId} joined league room ${leagueId}`);
        });

        socket.on('league:leave', (leagueId) => {
            socket.leave(`league:${leagueId}`);
            activeRooms.leagues.get(leagueId)?.delete(socket.userId);
        });

        // --- ACTIVITY FEED ---

        socket.on('feed:subscribe', () => {
            socket.join('global:feed');
            logger.debug(`User ${socket.userId} subscribed to global feed`);
        });

        socket.on('feed:unsubscribe', () => {
            socket.leave('global:feed');
        });

        // --- DISCONNECT ---

        socket.on('disconnect', (reason) => {
            logger.info(`⚡ User disconnected: ${socket.userId} (${reason})`);
            
            // Clean up from all active rooms
            activeRooms.challenges.forEach((users, challengeId) => {
                if (users.has(socket.userId)) {
                    users.delete(socket.userId);
                    socket.to(`challenge:${challengeId}`).emit('challenge:user-left', {
                        userId: socket.userId,
                    });
                }
            });
            
            activeRooms.leagues.forEach((users) => users.delete(socket.userId));
            activeRooms.spectators.forEach((users) => users.delete(socket.userId));
        });

        // --- ERROR HANDLING ---

        socket.on('error', (error) => {
            logger.error(`Socket error for user ${socket.userId}: ${error.message}`);
        });
    });

    logger.info('⚡ Socket.IO server initialized');
    return io;
};

/**
 * Get Socket.IO instance
 */
const getIO = () => {
    if (!io) {
        throw new Error('Socket.IO not initialized. Call initializeSocket first.');
    }
    return io;
};

// --- EMIT HELPER FUNCTIONS ---

/**
 * Emit to a specific user
 */
const emitToUser = (userId, event, data) => {
    if (io) {
        io.to(`user:${userId}`).emit(event, data);
    }
};

/**
 * Emit to all participants in a challenge
 */
const emitToChallenge = (challengeId, event, data) => {
    if (io) {
        io.to(`challenge:${challengeId}`).emit(event, data);
    }
};

/**
 * Emit leaderboard update to a challenge
 */
const emitLeaderboardUpdate = (challengeId, leaderboard) => {
    if (io) {
        io.to(`challenge:${challengeId}`).emit('challenge:leaderboard-update', {
            challengeId,
            leaderboard,
            timestamp: new Date(),
        });
        
        // Also send to spectators
        io.to(`challenge:${challengeId}:spectators`).emit('challenge:leaderboard-update', {
            challengeId,
            leaderboard,
            timestamp: new Date(),
        });
    }
};

/**
 * Emit rank change notification
 */
const emitRankChange = (userId, challengeId, oldRank, newRank) => {
    if (io) {
        const direction = newRank < oldRank ? 'up' : 'down';
        io.to(`user:${userId}`).emit('challenge:rank-change', {
            challengeId,
            oldRank,
            newRank,
            direction,
            timestamp: new Date(),
        });
    }
};

/**
 * Emit to league members
 */
const emitToLeague = (leagueId, event, data) => {
    if (io) {
        io.to(`league:${leagueId}`).emit(event, data);
    }
};

/**
 * Emit to global activity feed
 */
const emitToFeed = (event, data) => {
    if (io) {
        io.to('global:feed').emit('feed:activity', {
            type: event,
            data,
            timestamp: new Date(),
        });
    }
};

module.exports = {
    initializeSocket,
    getIO,
    emitToUser,
    emitToChallenge,
    emitLeaderboardUpdate,
    emitRankChange,
    emitToLeague,
    emitToFeed,
    activeRooms,
};
