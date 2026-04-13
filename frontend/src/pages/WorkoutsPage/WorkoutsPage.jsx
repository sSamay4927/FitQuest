/**
 * Workouts Page
 * Browse and filter workout quests
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../../services/api';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import './WorkoutsPage.css';

const WorkoutsPage = () => {
    const [workouts, setWorkouts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        category: '',
        difficulty: '',
        duration: '',
        search: '',
    });
    const [pagination, setPagination] = useState({ page: 1, pages: 1 });

    useEffect(() => {
        fetchCategories();
        fetchWorkouts();
    }, [filters]);

    const fetchCategories = async () => {
        try {
            const response = await api.get('/workouts/categories');
            setCategories(response.data.data.categories);
        } catch (error) {
            console.error('Failed to fetch categories:', error);
        }
    };

    const fetchWorkouts = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            Object.entries(filters).forEach(([key, value]) => {
                if (value) params.append(key, value);
            });
            params.append('page', pagination.page);

            const response = await api.get(`/workouts?${params.toString()}`);
            setWorkouts(response.data.data.workouts);
            setPagination(response.data.data.pagination);
        } catch (error) {
            console.error('Failed to fetch workouts:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPagination((prev) => ({ ...prev, page: 1 }));
    };

    const getDifficultyColor = (difficulty) => {
        switch (difficulty) {
            case 'Beginner': return 'var(--color-stamina-green)';
            case 'Intermediate': return 'var(--color-xp-yellow)';
            case 'Advanced': return 'var(--color-retro-orange)';
            case 'Elite': return 'var(--color-health-red)';
            default: return 'var(--text-muted)';
        }
    };

    return (
        <div className="workouts-page">
            <div className="container">
                {/* Header */}
                <div className="workouts-header">
                    <h1 className="workouts-title">⚔️ Quest Board</h1>
                    <p className="workouts-subtitle">Choose your next adventure</p>
                </div>

                {/* Filters */}
                <div className="workouts-filters pixel-card">
                    <div className="filter-group">
                        <label className="filter-label">🔍 Search</label>
                        <input
                            type="text"
                            className="form-input filter-input"
                            placeholder="Search quests..."
                            value={filters.search}
                            onChange={(e) => handleFilterChange('search', e.target.value)}
                        />
                    </div>

                    <div className="filter-group">
                        <label className="filter-label">📂 Category</label>
                        <select
                            className="form-input filter-select"
                            value={filters.category}
                            onChange={(e) => handleFilterChange('category', e.target.value)}
                        >
                            <option value="">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat.name} value={cat.name}>
                                    {cat.icon} {cat.name} ({cat.count})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label className="filter-label">⚡ Difficulty</label>
                        <select
                            className="form-input filter-select"
                            value={filters.difficulty}
                            onChange={(e) => handleFilterChange('difficulty', e.target.value)}
                        >
                            <option value="">All Levels</option>
                            <option value="Beginner">🌱 Beginner</option>
                            <option value="Intermediate">⚡ Intermediate</option>
                            <option value="Advanced">🔥 Advanced</option>
                            <option value="Elite">👑 Elite</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label className="filter-label">⏱️ Duration</label>
                        <select
                            className="form-input filter-select"
                            value={filters.duration}
                            onChange={(e) => handleFilterChange('duration', e.target.value)}
                        >
                            <option value="">Any Duration</option>
                            <option value="0-15">Quick (0-15 min)</option>
                            <option value="15-30">Short (15-30 min)</option>
                            <option value="30-45">Medium (30-45 min)</option>
                            <option value="45-120">Long (45+ min)</option>
                        </select>
                    </div>
                </div>

                {/* Workouts Grid */}
                {loading ? (
                    <LoadingSpinner message="Loading quests..." />
                ) : (
                    <>
                        <div className="workouts-grid">
                            {workouts.length === 0 ? (
                                <div className="workouts-empty">
                                    <span className="workouts-empty__icon">🗺️</span>
                                    <p>No quests found. Try different filters!</p>
                                </div>
                            ) : (
                                workouts.map((workout, index) => (
                                    <motion.div
                                        key={workout._id}
                                        className="workout-card pixel-card"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                    >
                                        <div className="workout-card__header">
                                            <span className="workout-card__category">
                                                {categories.find((c) => c.name === workout.category)?.icon || '🏋️'}
                                            </span>
                                            <span
                                                className="workout-card__difficulty"
                                                style={{ color: getDifficultyColor(workout.difficulty) }}
                                            >
                                                {workout.difficulty}
                                            </span>
                                        </div>

                                        <h3 className="workout-card__title">
                                            {workout.retroTheme?.questName || workout.name}
                                        </h3>

                                        <p className="workout-card__desc">
                                            {workout.description?.substring(0, 80)}...
                                        </p>

                                        <div className="workout-card__meta">
                                            <span>⏱️ {workout.estimatedDuration} min</span>
                                            <span>✨ {workout.xpReward || 100} XP</span>
                                        </div>

                                        <div className="workout-card__rating">
                                            {'⭐'.repeat(Math.round(workout.rating?.average || 0))}
                                            {'☆'.repeat(5 - Math.round(workout.rating?.average || 0))}
                                            <span className="workout-card__rating-count">
                                                ({workout.rating?.count || 0})
                                            </span>
                                        </div>

                                        <Link to={`/workouts/${workout._id}`}>
                                            <PixelButton variant="primary" size="small" fullWidth>
                                                View Quest
                                            </PixelButton>
                                        </Link>
                                    </motion.div>
                                ))
                            )}
                        </div>

                        {/* Pagination */}
                        {pagination.pages > 1 && (
                            <div className="workouts-pagination">
                                <PixelButton
                                    variant="ghost"
                                    size="small"
                                    disabled={pagination.page === 1}
                                    onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                                >
                                    ◀ Prev
                                </PixelButton>
                                <span className="pagination-info">
                                    Page {pagination.page} of {pagination.pages}
                                </span>
                                <PixelButton
                                    variant="ghost"
                                    size="small"
                                    disabled={pagination.page === pagination.pages}
                                    onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                                >
                                    Next ▶
                                </PixelButton>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default WorkoutsPage;
