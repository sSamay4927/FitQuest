/**
 * Dashboard Page
 * Main user dashboard with stats and quick actions
 */

import React from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import './DashboardPage.css';

const DashboardPage = () => {
    const { user } = useAuth();
    const retroProfile = user?.retroProfile || {};

    const stats = [
        { label: 'Level', value: retroProfile.level || 1, icon: '⭐', color: 'var(--color-xp-yellow)' },
        { label: 'XP', value: retroProfile.xp || 0, icon: '✨', color: 'var(--color-xp-gold)' },
        { label: 'Streak', value: user?.currentStreak || 0, icon: '🔥', color: 'var(--color-retro-orange)' },
        { label: 'Workouts', value: retroProfile.totalWorkoutsCompleted || 0, icon: '💪', color: 'var(--color-stamina-green)' },
    ];

    const quickActions = [
        { label: 'Start Workout', icon: '⚔️', path: '/workouts', variant: 'success' },
        { label: 'Log Meal', icon: '🍎', path: '/nutrition', variant: 'warning' },
        { label: 'Check Progress', icon: '📊', path: '/progress', variant: 'primary' },
        { label: 'Guild Hall', icon: '👥', path: '/community', variant: 'secondary' },
    ];

    const xpProgress = retroProfile.xpToNextLevel
        ? Math.round((retroProfile.xp / retroProfile.xpToNextLevel) * 100)
        : 0;

    return (
        <div className="dashboard">
            <div className="container">
                {/* Welcome Header */}
                <motion.div
                    className="dashboard__header"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <div className="dashboard__welcome">
                        <h1 className="dashboard__title">
                            Welcome, <span className="dashboard__username">{user?.username}</span>!
                        </h1>
                        <p className="dashboard__subtitle">Ready to continue your adventure?</p>
                    </div>
                    <div className="dashboard__character">
                        <span className="dashboard__character-icon">
                            {retroProfile.characterClass === 'Warrior' && '⚔️'}
                            {retroProfile.characterClass === 'Ninja' && '🥷'}
                            {retroProfile.characterClass === 'Monk' && '🧘'}
                            {retroProfile.characterClass === 'Mage' && '🧙'}
                            {!retroProfile.characterClass && '🦸'}
                        </span>
                        <span className="dashboard__character-class">{retroProfile.characterClass || 'Hero'}</span>
                    </div>
                </motion.div>

                {/* XP Bar */}
                <motion.div
                    className="dashboard__xp-section pixel-card"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 }}
                >
                    <div className="dashboard__xp-header">
                        <span className="dashboard__level-badge">LVL {retroProfile.level || 1}</span>
                        <span className="dashboard__xp-text">
                            {retroProfile.xp || 0} / {retroProfile.xpToNextLevel || 100} XP
                        </span>
                    </div>
                    <div className="dashboard__xp-bar">
                        <motion.div
                            className="dashboard__xp-fill"
                            initial={{ width: 0 }}
                            animate={{ width: `${xpProgress}%` }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                        />
                    </div>
                </motion.div>

                {/* Stats Grid */}
                <div className="dashboard__stats-grid">
                    {stats.map((stat, index) => (
                        <motion.div
                            key={stat.label}
                            className="dashboard__stat-card pixel-card"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 + index * 0.1 }}
                            style={{ '--stat-color': stat.color }}
                        >
                            <span className="dashboard__stat-icon">{stat.icon}</span>
                            <span className="dashboard__stat-value">{stat.value}</span>
                            <span className="dashboard__stat-label">{stat.label}</span>
                        </motion.div>
                    ))}
                </div>

                {/* Character Stats */}
                {retroProfile.stats && (
                    <motion.div
                        className="dashboard__character-stats pixel-card"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                    >
                        <h3 className="dashboard__section-title">⚔️ Character Stats</h3>
                        <div className="dashboard__stats-bars">
                            {Object.entries(retroProfile.stats).map(([stat, value]) => (
                                <div key={stat} className="dashboard__stat-row">
                                    <span className="dashboard__stat-name">{stat}</span>
                                    <div className="dashboard__stat-bar-container">
                                        <motion.div
                                            className="dashboard__stat-bar-fill"
                                            data-stat={stat}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${Math.min(value * 2, 100)}%` }}
                                            transition={{ duration: 0.8 }}
                                        />
                                    </div>
                                    <span className="dashboard__stat-number">{value}</span>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                {/* Quick Actions */}
                <motion.div
                    className="dashboard__actions"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                >
                    <h3 className="dashboard__section-title">🎮 Quick Actions</h3>
                    <div className="dashboard__actions-grid">
                        {quickActions.map((action) => (
                            <PixelButton
                                key={action.label}
                                variant={action.variant}
                                icon={action.icon}
                                onClick={() => (window.location.href = action.path)}
                            >
                                {action.label}
                            </PixelButton>
                        ))}
                    </div>
                </motion.div>

                {/* Daily Quest Placeholder */}
                <motion.div
                    className="dashboard__daily-quest pixel-card"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                >
                    <h3 className="dashboard__section-title">📜 Daily Quest</h3>
                    <div className="dashboard__quest-content">
                        <span className="dashboard__quest-icon">🏋️</span>
                        <div className="dashboard__quest-info">
                            <h4 className="dashboard__quest-title">Complete a Workout</h4>
                            <p className="dashboard__quest-desc">Finish any workout to earn bonus XP!</p>
                        </div>
                        <div className="dashboard__quest-reward">
                            <span className="dashboard__quest-xp">+100 XP</span>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default DashboardPage;
