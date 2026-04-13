/**
 * ExerciseDemo Component
 * Displays an exercise demonstration GIF with lazy loading and fallback
 */

import React, { useState } from 'react';
import './ExerciseDemo.css';

const ExerciseDemo = ({ exerciseId, exerciseName, gifUrl, autoplay = true, size = 'medium', onClick }) => {
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(false);

    // Determine display icon based on exercise name patterns
    const getFallbackEmoji = (name) => {
        if (!name) return '🏋️';
        const lower = name.toLowerCase();
        if (lower.includes('push')) return '💪';
        if (lower.includes('squat')) return '🦵';
        if (lower.includes('pull')) return '🧗';
        if (lower.includes('curl')) return '💪';
        if (lower.includes('press')) return '🏋️';
        if (lower.includes('run') || lower.includes('jog')) return '🏃';
        if (lower.includes('plank')) return '📏';
        if (lower.includes('jump')) return '🦘';
        if (lower.includes('stretch') || lower.includes('yoga')) return '🧘';
        return '🏋️';
    };

    if (!gifUrl || error) {
        return (
            <div
                className={`exercise-demo exercise-demo--${size} exercise-demo--fallback`}
                onClick={onClick}
                role="img"
                aria-label={`${exerciseName || 'Exercise'} demonstration`}
            >
                <div className="exercise-demo__emoji">
                    {getFallbackEmoji(exerciseName)}
                </div>
                <span className="exercise-demo__label">{exerciseName || 'Exercise'}</span>
            </div>
        );
    }

    return (
        <div
            className={`exercise-demo exercise-demo--${size}`}
            onClick={onClick}
            role="img"
            aria-label={`${exerciseName} demonstration`}
        >
            {/* Loading skeleton */}
            {!loaded && (
                <div className="exercise-demo__skeleton">
                    <div className="exercise-demo__skeleton-pulse"></div>
                </div>
            )}

            {/* GIF */}
            <img
                src={gifUrl}
                alt={`${exerciseName} exercise demonstration`}
                className={`exercise-demo__gif ${loaded ? 'exercise-demo__gif--loaded' : ''}`}
                onLoad={() => setLoaded(true)}
                onError={() => setError(true)}
                loading="lazy"
            />

            {/* Name overlay */}
            <div className="exercise-demo__overlay">
                <span className="exercise-demo__name">{exerciseName}</span>
            </div>
        </div>
    );
};

export default ExerciseDemo;
