/**
 * Leagues Page
 * Weekly competitive leagues with promotion/demotion
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../services/api';
import {
    joinLeagueRoom,
    onLeagueLeaderboardUpdate,
    onWeekResult,
} from '../../services/socket';
import './LeaguesPage.css';

const LeaguesPage = () => {
    const [myLeague, setMyLeague] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchMyLeague();
    }, []);

    useEffect(() => {
        if (!myLeague?.league?.id) return;

        joinLeagueRoom(myLeague.league.id);

        const unsubUpdate = onLeagueLeaderboardUpdate((data) => {
            setLeaderboard(data.leaderboard);
        });

        const unsubResult = onWeekResult((data) => {
            toast(data.message, {
                icon: data.result === 'promoted' ? '🎉' : data.result === 'demoted' ? '📉' : '📊',
                duration: 5000,
            });
        });

        return () => {
            unsubUpdate();
            unsubResult();
        };
    }, [myLeague?.league?.id]);

    const fetchMyLeague = async () => {
        try {
            const response = await api.get('/leagues/my');
            if (response.data.data) {
                setMyLeague(response.data.data);
                const lbResponse = await api.get(`/leagues/${response.data.data.league.id}/leaderboard`);
                setLeaderboard(lbResponse.data.data.leaderboard);
            }
        } catch (error) {
            console.error('Failed to fetch league');
        } finally {
            setLoading(false);
        }
    };

    const handleJoinLeague = async () => {
        try {
            const response = await api.post('/leagues/join');
            setMyLeague(response.data.data);
            toast.success(response.data.message);
            fetchMyLeague();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to join league');
        }
    };

    const getTierIcon = (tier) => {
        const icons = { bronze: '🥉', silver: '🥈', gold: '🥇', elite: '👑' };
        return icons[tier] || '🏆';
    };

    const getZoneStyle = (rank, zones) => {
        if (rank <= zones.promotionZone) return 'promotion';
        if (rank > leaderboard.length - zones.demotionZone) return 'demotion';
        return 'safe';
    };

    if (loading) {
        return <div className="leagues-page loading">Loading...</div>;
    }

    return (
        <div className="leagues-page">
            <div className="container">
                <header className="page-header">
                    <h1>🏆 Weekly Leagues</h1>
                    <p>Compete for promotion, avoid demotion</p>
                </header>

                {!myLeague ? (
                    <div className="join-league-prompt">
                        <div className="prompt-card pixel-card">
                            <span className="prompt-icon">🏟️</span>
                            <h2>Join a League</h2>
                            <p>Compete against 20 players weekly. Rise through the ranks!</p>

                            <div className="tier-preview">
                                {['bronze', 'silver', 'gold', 'elite'].map(tier => (
                                    <div key={tier} className={`tier-badge ${tier}`}>
                                        {getTierIcon(tier)} {tier}
                                    </div>
                                ))}
                            </div>

                            <button className="join-btn pixel-btn" onClick={handleJoinLeague}>
                                ⚔️ Enter Competition
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="league-content">
                        {/* League Info */}
                        <div className="league-info pixel-card">
                            <div className="league-tier">
                                <span className="tier-icon">{getTierIcon(myLeague.league.tier)}</span>
                                <span className="tier-name">{myLeague.league.tier} League</span>
                            </div>

                            <div className="my-position">
                                <span className="position-label">Your Rank</span>
                                <span className="position-value">#{myLeague.myPosition.rank}</span>
                            </div>

                            <div className="composite-score">
                                <span className="score-label">Score</span>
                                <span className="score-value">
                                    {Math.round(myLeague.myPosition.compositeScore)}
                                </span>
                            </div>

                            <div className="zone-indicator">
                                {myLeague.myPosition.rank <= myLeague.zones.promotionZone && (
                                    <span className="zone promotion">⬆️ Promotion Zone</span>
                                )}
                                {myLeague.myPosition.rank > leaderboard.length - myLeague.zones.demotionZone && (
                                    <span className="zone demotion">⬇️ Demotion Zone</span>
                                )}
                            </div>
                        </div>

                        {/* Score Breakdown */}
                        <div className="score-breakdown pixel-card">
                            <h3>📊 Score Breakdown</h3>
                            <div className="breakdown-bars">
                                {[
                                    { label: 'Workouts', value: myLeague.myPosition.scores?.workoutConsistency || 0, weight: '30%' },
                                    { label: 'Nutrition', value: myLeague.myPosition.scores?.nutritionAccuracy || 0, weight: '25%' },
                                    { label: 'Hydration', value: myLeague.myPosition.scores?.hydrationScore || 0, weight: '20%' },
                                    { label: 'Challenges', value: myLeague.myPosition.scores?.challengeWins || 0, weight: '15%' },
                                    { label: 'Streaks', value: myLeague.myPosition.scores?.streakIntegrity || 0, weight: '10%' },
                                ].map(item => (
                                    <div key={item.label} className="breakdown-item">
                                        <div className="breakdown-header">
                                            <span>{item.label}</span>
                                            <span className="weight">{item.weight}</span>
                                        </div>
                                        <div className="breakdown-bar">
                                            <motion.div
                                                className="bar-fill"
                                                initial={{ width: 0 }}
                                                animate={{ width: `${item.value}%` }}
                                            />
                                        </div>
                                        <span className="breakdown-value">{Math.round(item.value)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Leaderboard */}
                        <div className="league-leaderboard pixel-card">
                            <h3>📋 Leaderboard</h3>

                            <div className="zone-legend">
                                <span className="legend-item promotion">Top {myLeague.zones.promotionZone}: Promoted</span>
                                <span className="legend-item demotion">Bottom {myLeague.zones.demotionZone}: Demoted</span>
                            </div>

                            <div className="leaderboard-list">
                                {leaderboard.map((entry, index) => (
                                    <motion.div
                                        key={entry.userId || index}
                                        className={`leaderboard-entry ${getZoneStyle(entry.rank, myLeague.zones)}`}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.03 }}
                                    >
                                        <span className="entry-rank">#{entry.rank}</span>
                                        <span className="entry-name">
                                            {entry.user?.username || 'Player'}
                                        </span>
                                        <span className="entry-score">
                                            {Math.round(entry.compositeScore)}
                                        </span>
                                        <span className="entry-zone">
                                            {entry.rank <= myLeague.zones.promotionZone && '⬆️'}
                                            {entry.rank > leaderboard.length - myLeague.zones.demotionZone && '⬇️'}
                                        </span>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LeaguesPage;
