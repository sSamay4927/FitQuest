/**
 * Socket Service
 * Real-time WebSocket connection for challenges, leagues, and AI coach
 */

import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://127.0.0.1:5000';

let socket = null;
let listeners = new Map();

/**
 * Initialize socket connection
 */
export const initSocket = (token) => {
    if (socket?.connected) {
        return socket;
    }

    socket = io(SOCKET_URL, {
        auth: { token },
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        timeout: 10000,
    });

    socket.on('connect', () => {
        console.log('⚡ Socket connected');
    });

    socket.on('disconnect', (reason) => {
        console.log('⚡ Socket disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error.message);
    });

    return socket;
};

/**
 * Disconnect socket
 */
export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
        listeners.clear();
    }
};

/**
 * Get socket instance
 */
export const getSocket = () => socket;

/**
 * Subscribe to an event
 */
export const subscribe = (event, callback) => {
    if (!socket) {
        console.warn('Socket not initialized');
        return () => { };
    }

    socket.on(event, callback);

    // Store listener for cleanup
    if (!listeners.has(event)) {
        listeners.set(event, new Set());
    }
    listeners.get(event).add(callback);

    // Return unsubscribe function
    return () => {
        socket.off(event, callback);
        listeners.get(event)?.delete(callback);
    };
};

/**
 * Emit an event
 */
export const emit = (event, data) => {
    if (!socket?.connected) {
        console.warn('Socket not connected');
        return;
    }
    socket.emit(event, data);
};

// --- CHALLENGE EVENTS ---

export const joinChallengeRoom = (challengeId) => {
    emit('challenge:join', challengeId);
};

export const leaveChallengeRoom = (challengeId) => {
    emit('challenge:leave', challengeId);
};

export const spectateChallenge = (challengeId) => {
    emit('challenge:spectate', challengeId);
};

export const sendReaction = (challengeId, reaction, targetUserId) => {
    emit('challenge:reaction', { challengeId, reaction, targetUserId });
};

export const onLeaderboardUpdate = (callback) => {
    return subscribe('challenge:leaderboard-update', callback);
};

export const onRankChange = (callback) => {
    return subscribe('challenge:rank-change', callback);
};

export const onChallengeStarted = (callback) => {
    return subscribe('challenge:started', callback);
};

export const onChallengeCompleted = (callback) => {
    return subscribe('challenge:completed', callback);
};

export const onReactionReceived = (callback) => {
    return subscribe('challenge:reaction-received', callback);
};

// --- LEAGUE EVENTS ---

export const joinLeagueRoom = (leagueId) => {
    emit('league:join', leagueId);
};

export const leaveLeagueRoom = (leagueId) => {
    emit('league:leave', leagueId);
};

export const onLeagueLeaderboardUpdate = (callback) => {
    return subscribe('league:leaderboard-update', callback);
};

export const onWeekResult = (callback) => {
    return subscribe('league:week-result', callback);
};

// --- ACTIVITY FEED ---

export const subscribeToFeed = () => {
    emit('feed:subscribe');
};

export const unsubscribeFromFeed = () => {
    emit('feed:unsubscribe');
};

export const onFeedActivity = (callback) => {
    return subscribe('feed:activity', callback);
};

export default {
    initSocket,
    disconnectSocket,
    getSocket,
    subscribe,
    emit,
    // Challenge
    joinChallengeRoom,
    leaveChallengeRoom,
    spectateChallenge,
    sendReaction,
    onLeaderboardUpdate,
    onRankChange,
    onChallengeStarted,
    onChallengeCompleted,
    onReactionReceived,
    // League
    joinLeagueRoom,
    leaveLeagueRoom,
    onLeagueLeaderboardUpdate,
    onWeekResult,
    // Feed
    subscribeToFeed,
    unsubscribeFromFeed,
    onFeedActivity,
};
