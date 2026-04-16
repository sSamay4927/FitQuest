/**
 * Progress Page
 * Workout history and progress charts
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import './ProgressPage.css';

const ProgressPage = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [history, setHistory] = useState([]);
    const [period, setPeriod] = useState('week');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, [period]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [statsRes, historyRes] = await Promise.all([
                api.get(`/workout-logs/stats?period=${period}`),
                api.get('/workout-logs/history?limit=10'),
            ]);

            setStats(statsRes.data.data.stats);
            setHistory(historyRes.data.data.logs);
        } catch (error) {
            console.error('Failed to fetch progress data:', error);
        } finally {
            setLoading(false);
        }
    };

    const retroProfile = user?.retroProfile || {};

    if (loading) return <LoadingSpinner fullScreen message="Loading progress..." />;

    const chartData = stats?.daily?.map((d) => ({
        date: d._id.slice(5), // MM-DD format
        xp: d.xp,
        workouts: d.workouts,
        calories: d.calories,
    })) || [];

    return (
        <div className="progress-page">
            <div className="container">
                <h1 className="progress-title">📊 Quest Progress</h1>

                {/* Period Selector */}
                <div className="period-selector">
                    {['week', 'month', 'year'].map((p) => (
                        <PixelButton
                            key={p}
                            variant={period === p ? 'primary' : 'ghost'}
                            size="small"
                            onClick={() => setPeriod(p)}
                        >
                            {p.charAt(0).toUpperCase() + p.slice(1)}
                        </PixelButton>
                    ))}
                </div>

                {/* Summary Stats */}
                <div className="progress-summary">
                    <motion.div
                        className="summary-card pixel-card"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <span className="summary-card__icon">⚔️</span>
                        <span className="summary-card__value">{stats?.summary?.totalWorkouts || 0}</span>
                        <span className="summary-card__label">Quests Completed</span>
                    </motion.div>

                    <motion.div
                        className="summary-card pixel-card"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <span className="summary-card__icon">✨</span>
                        <span className="summary-card__value">{stats?.summary?.totalXP || 0}</span>
                        <span className="summary-card__label">XP Earned</span>
                    </motion.div>

                    <motion.div
                        className="summary-card pixel-card"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                    >
                        <span className="summary-card__icon">🔥</span>
                        <span className="summary-card__value">{stats?.summary?.totalCalories || 0}</span>
                        <span className="summary-card__label">Calories Burned</span>
                    </motion.div>

                    <motion.div
                        className="summary-card pixel-card"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                    >
                        <span className="summary-card__icon">⏱️</span>
                        <span className="summary-card__value">{stats?.summary?.totalDuration || 0}</span>
                        <span className="summary-card__label">Minutes Active</span>
                    </motion.div>
                </div>

                {/* XP Chart */}
                <motion.div
                    className="chart-section pixel-card"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                >
                    <h3 className="chart-title">✨ XP Earned Over Time</h3>
                    {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={250}>
                            <LineChart data={chartData}>
                                <XAxis dataKey="date" stroke="var(--text-muted)" />
                                <YAxis stroke="var(--text-muted)" />
                                <Tooltip
                                    contentStyle={{
                                        background: 'var(--bg-card)',
                                        border: '2px solid var(--border-color)',
                                        fontFamily: 'var(--font-retro)',
                                    }}
                                />
                                <Line
                                    type="stepAfter"
                                    dataKey="xp"
                                    stroke="var(--color-xp-yellow)"
                                    strokeWidth={3}
                                    dot={{ fill: 'var(--color-xp-yellow)', strokeWidth: 0 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="chart-empty">No data for this period</div>
                    )}
                </motion.div>

                {/* Workouts Chart */}
                <motion.div
                    className="chart-section pixel-card"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                >
                    <h3 className="chart-title">🏋️ Daily Workouts</h3>
                    {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={chartData}>
                                <XAxis dataKey="date" stroke="var(--text-muted)" />
                                <YAxis stroke="var(--text-muted)" />
                                <Tooltip
                                    contentStyle={{
                                        background: 'var(--bg-card)',
                                        border: '2px solid var(--border-color)',
                                    }}
                                />
                                <Bar dataKey="workouts" fill="var(--color-stamina-green)" />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="chart-empty">No data for this period</div>
                    )}
                </motion.div>

                {/* Recent History */}
                <motion.div
                    className="history-section pixel-card"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                >
                    <h3 className="chart-title">📜 Recent Quests</h3>
                    {history.length > 0 ? (
                        <div className="history-list">
                            {history.map((log) => (
                                <div key={log._id} className="history-item">
                                    <div className="history-item__icon">⚔️</div>
                                    <div className="history-item__info">
                                        <span className="history-item__name">
                                            {log.workout?.retroTheme?.questName || log.workout?.name || 'Workout'}
                                        </span>
                                        <span className="history-item__date">
                                            {new Date(log.completionTime).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <div className="history-item__stats">
                                        <span className="history-item__xp">+{log.xpEarned?.total || 0} XP</span>
                                        <span className="history-item__duration">{log.duration} min</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="chart-empty">No workout history yet. Start your first quest!</div>
                    )}
                </motion.div>

                {/* Level Progress */}
                <motion.div
                    className="level-section pixel-card"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.7 }}
                >
                    <h3 className="chart-title">⭐ Level Progress</h3>
                    <div className="level-display">
                        <div className="level-current">
                            <span className="level-number">LVL {retroProfile.level || 1}</span>
                            <span className="level-class">{retroProfile.characterClass || 'Hero'}</span>
                        </div>
                        <div className="level-bar-container">
                            <div className="level-bar">
                                <motion.div
                                    className="level-bar__fill"
                                    initial={{ width: 0 }}
                                    animate={{
                                        width: `${((retroProfile.xp || 0) / (retroProfile.xpToNextLevel || 100)) * 100}%`,
                                    }}
                                />
                            </div>
                            <span className="level-xp">
                                {retroProfile.xp || 0} / {retroProfile.xpToNextLevel || 100} XP
                            </span>
                        </div>
                        <div className="level-next">
                            <span>NEXT</span>
                            <span className="level-number">LVL {(retroProfile.level || 1) + 1}</span>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default ProgressPage;
