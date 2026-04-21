/**
 * Challenges Page
 * Real-time competitive challenges with live leaderboards
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../services/api';
import {
    joinChallengeRoom,
    leaveChallengeRoom,
    onLeaderboardUpdate,
    onChallengeCompleted,
    sendReaction,
} from '../../services/socket';
import './ChallengesPage.css';

const ChallengesPage = () => {
    const [challenges, setChallenges] = useState([]);
    const [activeChallenge, setActiveChallenge] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);

    // Fetch challenges
    useEffect(() => {
        fetchChallenges();
    }, [filter]);

    // Subscribe to leaderboard updates
    useEffect(() => {
        if (!activeChallenge) return;

        joinChallengeRoom(activeChallenge._id);

        const unsubLeaderboard = onLeaderboardUpdate((data) => {
            if (data.challengeId === activeChallenge._id) {
                setLeaderboard(data.leaderboard);
            }
        });

        const unsubComplete = onChallengeCompleted((data) => {
            toast.success('🏆 Challenge completed!');
            fetchChallenges();
        });

        return () => {
            leaveChallengeRoom(activeChallenge._id);
            unsubLeaderboard();
            unsubComplete();
        };
    }, [activeChallenge?._id]);

    const fetchChallenges = async () => {
        try {
            const params = filter !== 'all' ? { type: filter } : {};
            const response = await api.get('/challenges', { params });
            setChallenges(response.data.data);
        } catch (error) {
            toast.error('Failed to load challenges');
        } finally {
            setLoading(false);
        }
    };

    const handleJoin = async (challengeId) => {
        try {
            await api.post(`/challenges/${challengeId}/join`);
            toast.success('⚔️ Joined the arena!');
            fetchChallenges();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to join');
        }
    };

    const handleViewChallenge = async (challenge) => {
        setActiveChallenge(challenge);
        try {
            const response = await api.get(`/challenges/${challenge._id}/leaderboard`);
            setLeaderboard(response.data.data.leaderboard);
        } catch (error) {
            console.error('Failed to load leaderboard');
        }
    };

    const handleReaction = (targetUserId, emoji) => {
        if (activeChallenge) {
            sendReaction(activeChallenge._id, emoji, targetUserId);
            toast(`${emoji} Sent!`, { duration: 1000 });
        }
    };

    const getTimeRemaining = (endTime) => {
        const diff = new Date(endTime) - new Date();
        if (diff <= 0) return 'Ended';

        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);

        if (mins >= 60) {
            return `${Math.floor(mins / 60)}h ${mins % 60}m`;
        }
        return `${mins}m ${secs}s`;
    };

    const getChallengeIcon = (type) => {
        const icons = {
            sprint: '⚡',
            hourly: '⏰',
            daily: '📅',
            weekly: '🏆',
        };
        return icons[type] || '🎯';
    };

    const getMetricIcon = (metric) => {
        const icons = {
            calories: '🔥',
            hydration: '💧',
            protein: '🥩',
            workout_volume: '💪',
        };
        return icons[metric] || '📊';
    };

    return (
        <div className="challenges-page">
            <div className="container">
                <header className="page-header">
                    <h1>⚔️ Arena</h1>
                    <p>Compete in real-time challenges</p>
                </header>

                {/* Filter Tabs */}
                <div className="challenge-filters">
                    {['all', 'sprint', 'hourly', 'daily', 'weekly'].map(f => (
                        <button
                            key={f}
                            className={`filter-btn ${filter === f ? 'active' : ''}`}
                            onClick={() => setFilter(f)}
                        >
                            {f === 'all' ? '🎯 All' : `${getChallengeIcon(f)} ${f}`}
                        </button>
                    ))}
                </div>

                <div className="challenges-layout">
                    {/* Challenge List */}
                    <div className="challenge-list">
                        <h2>Active Challenges</h2>

                        {loading ? (
                            <div className="loading-state">Loading...</div>
                        ) : challenges.length === 0 ? (
                            <div className="empty-state">
                                <span>🏟️</span>
                                <p>No active challenges</p>
                            </div>
                        ) : (
                            <div className="challenges-grid">
                                {challenges.map(challenge => (
                                    <motion.div
                                        key={challenge._id}
                                        className={`challenge-card ${challenge.status}`}
                                        whileHover={{ scale: 1.02 }}
                                        onClick={() => handleViewChallenge(challenge)}
                                    >
                                        <div className="challenge-header">
                                            <span className="challenge-type">
                                                {getChallengeIcon(challenge.type)}
                                            </span>
                                            <span className={`challenge-status ${challenge.status}`}>
                                                {challenge.status === 'live' ? '🔴 LIVE' : '⏳ Soon'}
                                            </span>
                                        </div>

                                        <h3 className="challenge-name">{challenge.name}</h3>

                                        <div className="challenge-meta">
                                            <span className="metric">
                                                {getMetricIcon(challenge.metric)} {challenge.metric}
                                            </span>
                                            <span className="participants">
                                                👥 {challenge.participants?.length || 0}
                                            </span>
                                        </div>

                                        <div className="challenge-timer">
                                            {challenge.status === 'live'
                                                ? `⏱️ ${getTimeRemaining(challenge.endTime)}`
                                                : `Starts: ${new Date(challenge.startTime).toLocaleTimeString()}`
                                            }
                                        </div>

                                        <button
                                            className="join-btn pixel-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleJoin(challenge._id);
                                            }}
                                        >
                                            ⚔️ Join Battle
                                        </button>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Active Challenge View */}
                    <AnimatePresence>
                        {activeChallenge && (
                            <motion.div
                                className="challenge-detail"
                                initial={{ opacity: 0, x: 50 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 50 }}
                            >
                                <div className="detail-header">
                                    <h2>{activeChallenge.name}</h2>
                                    <button
                                        className="close-detail"
                                        onClick={() => setActiveChallenge(null)}
                                    >
                                        ✕
                                    </button>
                                </div>

                                <div className="detail-timer">
                                    <span className="timer-label">Time Remaining</span>
                                    <span className="timer-value">
                                        {getTimeRemaining(activeChallenge.endTime)}
                                    </span>
                                </div>

                                <div className="leaderboard">
                                    <h3>🏆 Leaderboard</h3>

                                    <div className="leaderboard-list">
                                        {leaderboard.map((entry, index) => (
                                            <motion.div
                                                key={entry.userId || index}
                                                className={`leaderboard-entry rank-${entry.rank}`}
                                                initial={{ opacity: 0, y: 20 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: index * 0.05 }}
                                            >
                                                <span className="entry-rank">
                                                    {entry.rank <= 3 ? ['🥇', '🥈', '🥉'][entry.rank - 1] : `#${entry.rank}`}
                                                </span>
                                                <span className="entry-name">
                                                    {entry.user?.username || 'Player'}
                                                </span>
                                                <span className="entry-score">
                                                    {Math.round(entry.score)}
                                                </span>
                                                <div className="entry-reactions">
                                                    {['🔥', '💪', '⚡'].map(emoji => (
                                                        <button
                                                            key={emoji}
                                                            className="reaction-btn"
                                                            onClick={() => handleReaction(entry.userId, emoji)}
                                                        >
                                                            {emoji}
                                                        </button>
                                                    ))}
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default ChallengesPage;
