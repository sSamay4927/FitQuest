/**
 * HydrationTracker Component
 * Compact visual water glass tracker with retro gaming theme
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './HydrationTracker.css';

const HydrationTracker = ({ onWaterLog, compact = false }) => {
    const [currentWater, setCurrentWater] = useState(0);
    const [dailyGoal, setDailyGoal] = useState(3000); // Default 3L (3000ml)
    const [addAmount, setAddAmount] = useState(250); // Default 250ml
    const [showSuccess, setShowSuccess] = useState(false);

    const percentage = Math.min((currentWater / dailyGoal) * 100, 100);
    const isGoalMet = currentWater >= dailyGoal;

    // Load saved progress from localStorage
    useEffect(() => {
        const today = new Date().toDateString();
        const saved = localStorage.getItem('hydration_data');
        if (saved) {
            const data = JSON.parse(saved);
            if (data.date === today) {
                setCurrentWater(data.amount);
            } else {
                localStorage.setItem('hydration_data', JSON.stringify({ date: today, amount: 0 }));
            }
        }
    }, []);

    // Save progress
    useEffect(() => {
        const today = new Date().toDateString();
        localStorage.setItem('hydration_data', JSON.stringify({ date: today, amount: currentWater }));
    }, [currentWater]);

    const handleAddWater = () => {
        const newAmount = Math.min(currentWater + addAmount, dailyGoal + 1000);
        setCurrentWater(newAmount);

        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 1000);

        if (onWaterLog) {
            onWaterLog(addAmount);
        }
    };

    const handleReset = () => {
        if (window.confirm("⚔️ Reset your hydration progress?")) {
            setCurrentWater(0);
        }
    };

    const decreaseAmount = () => setAddAmount(Math.max(50, addAmount - 50));
    const increaseAmount = () => setAddAmount(Math.min(1000, addAmount + 50));

    const getWaterLevel = () => {
        if (percentage >= 100) return 'hydration__water--full';
        if (percentage >= 75) return 'hydration__water--high';
        if (percentage >= 50) return 'hydration__water--medium';
        return 'hydration__water--low';
    };

    return (
        <div className={`hydration pixel-card ${compact ? 'hydration--compact' : ''}`}>
            {/* Header */}
            <div className="hydration__header">
                <h3 className="hydration__title">
                    <span className="hydration__icon">💧</span>
                    HYDRATION
                </h3>
            </div>

            <div className="hydration__content">
                {/* Glass Visual */}
                <div className="hydration__glass-container">
                    <div className="hydration__glass">
                        {/* Water Level */}
                        <motion.div
                            className={`hydration__water ${getWaterLevel()}`}
                            initial={{ height: 0 }}
                            animate={{ height: `${Math.min(percentage, 100)}%` }}
                            transition={{ duration: 0.7, ease: 'easeOut' }}
                        >
                            {/* Wave Effect */}
                            <div className="hydration__wave"></div>

                            {percentage > 15 && (
                                <span className="hydration__water-percent">
                                    {Math.round(percentage)}%
                                </span>
                            )}
                        </motion.div>

                        {/* Glass Reflection */}
                        <div className="hydration__reflection"></div>
                    </div>

                    {/* Goal Met Badge */}
                    <AnimatePresence>
                        {isGoalMet && (
                            <motion.div
                                className="hydration__goal-badge"
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0 }}
                            >
                                🏆
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Success Animation */}
                    <AnimatePresence>
                        {showSuccess && (
                            <motion.div
                                className="hydration__success"
                                initial={{ opacity: 0, y: 0 }}
                                animate={{ opacity: 1, y: -20 }}
                                exit={{ opacity: 0 }}
                            >
                                +{addAmount}ml
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Stats & Controls */}
                <div className="hydration__controls">
                    <div className="hydration__stats">
                        <div className="hydration__stats-value">
                            {currentWater}
                            <span className="hydration__stats-unit">ml</span>
                        </div>
                        <div className="hydration__stats-goal">
                            / {dailyGoal}ml
                        </div>
                    </div>

                    {/* Amount Selector */}
                    <div className="hydration__amount-selector">
                        <button className="hydration__amount-btn" onClick={decreaseAmount} disabled={addAmount <= 50}>
                            −
                        </button>
                        <span className="hydration__amount-display">+{addAmount}ml</span>
                        <button className="hydration__amount-btn" onClick={increaseAmount} disabled={addAmount >= 1000}>
                            +
                        </button>
                    </div>

                    {/* Add Button */}
                    <motion.button
                        className="hydration__add-btn"
                        onClick={handleAddWater}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        💧 DRINK
                    </motion.button>

                    {/* Reset */}
                    <button className="hydration__reset-btn" onClick={handleReset}>
                        🔄 Reset
                    </button>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="hydration__footer">
                <div className="hydration__progress-bar">
                    <motion.div
                        className="hydration__progress-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 1 }}
                    />
                </div>
            </div>
        </div>
    );
};

export default HydrationTracker;
