/**
 * Quick Meal Log Component
 * 5-second meal logging with macro selection
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../services/api';
import './QuickMealLog.css';

const QuickMealLog = ({ onLogComplete, onClose }) => {
    const [step, setStep] = useState(1);
    const [mealData, setMealData] = useState({
        mealType: null,
        dominantMacro: null,
        portionSize: 'M',
    });
    const [loading, setLoading] = useState(false);

    const mealTypes = [
        { id: 'breakfast', icon: '🌅', label: 'Breakfast' },
        { id: 'lunch', icon: '☀️', label: 'Lunch' },
        { id: 'dinner', icon: '🌙', label: 'Dinner' },
        { id: 'snack', icon: '🍎', label: 'Snack' },
    ];

    const macroTypes = [
        { id: 'protein', icon: '🥩', label: 'Protein', color: '#ef4444' },
        { id: 'carb', icon: '🍚', label: 'Carbs', color: '#f59e0b' },
        { id: 'fat', icon: '🥑', label: 'Fats', color: '#22c55e' },
        { id: 'balanced', icon: '⚖️', label: 'Balanced', color: '#3b82f6' },
    ];

    const portionSizes = [
        { id: 'S', label: 'Small', multiplier: '0.5x' },
        { id: 'M', label: 'Medium', multiplier: '1x' },
        { id: 'L', label: 'Large', multiplier: '1.5x' },
    ];

    const handleMealSelect = (type) => {
        setMealData(prev => ({ ...prev, mealType: type }));
        setStep(2);
    };

    const handleMacroSelect = (macro) => {
        setMealData(prev => ({ ...prev, dominantMacro: macro }));
        setStep(3);
    };

    const handlePortionSelect = (size) => {
        setMealData(prev => ({ ...prev, portionSize: size }));
    };

    const handleSubmit = async () => {
        if (!mealData.mealType || !mealData.dominantMacro) {
            toast.error('Please complete all selections');
            return;
        }

        setLoading(true);
        try {
            const response = await api.post('/nutrition/quick-log', mealData);
            toast.success('🍽️ Meal logged!', {
                icon: '✅',
                duration: 2000,
            });
            onLogComplete?.(response.data.data);
            onClose?.();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to log meal');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="quick-meal-overlay">
            <motion.div
                className="quick-meal-modal pixel-card"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
            >
                <div className="quick-meal-header">
                    <h2>⚡ Quick Log</h2>
                    <button className="close-btn" onClick={onClose}>✕</button>
                </div>

                <div className="quick-meal-progress">
                    {[1, 2, 3].map(s => (
                        <div
                            key={s}
                            className={`progress-dot ${step >= s ? 'active' : ''}`}
                        />
                    ))}
                </div>

                <div className="quick-meal-content">
                    {/* Step 1: Meal Type */}
                    {step === 1 && (
                        <motion.div
                            className="step-content"
                            initial={{ x: 50, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                        >
                            <h3>What meal?</h3>
                            <div className="option-grid">
                                {mealTypes.map(type => (
                                    <button
                                        key={type.id}
                                        className={`option-btn ${mealData.mealType === type.id ? 'selected' : ''}`}
                                        onClick={() => handleMealSelect(type.id)}
                                    >
                                        <span className="option-icon">{type.icon}</span>
                                        <span className="option-label">{type.label}</span>
                                    </button>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* Step 2: Dominant Macro */}
                    {step === 2 && (
                        <motion.div
                            className="step-content"
                            initial={{ x: 50, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                        >
                            <h3>Main macro?</h3>
                            <div className="option-grid">
                                {macroTypes.map(macro => (
                                    <button
                                        key={macro.id}
                                        className={`option-btn ${mealData.dominantMacro === macro.id ? 'selected' : ''}`}
                                        style={{ '--accent-color': macro.color }}
                                        onClick={() => handleMacroSelect(macro.id)}
                                    >
                                        <span className="option-icon">{macro.icon}</span>
                                        <span className="option-label">{macro.label}</span>
                                    </button>
                                ))}
                            </div>
                            <button className="back-btn" onClick={() => setStep(1)}>
                                ← Back
                            </button>
                        </motion.div>
                    )}

                    {/* Step 3: Portion Size */}
                    {step === 3 && (
                        <motion.div
                            className="step-content"
                            initial={{ x: 50, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                        >
                            <h3>Portion size?</h3>
                            <div className="portion-options">
                                {portionSizes.map(size => (
                                    <button
                                        key={size.id}
                                        className={`portion-btn ${mealData.portionSize === size.id ? 'selected' : ''}`}
                                        onClick={() => handlePortionSelect(size.id)}
                                    >
                                        <span className="portion-label">{size.label}</span>
                                        <span className="portion-mult">{size.multiplier}</span>
                                    </button>
                                ))}
                            </div>

                            <div className="quick-meal-summary">
                                <span>{mealTypes.find(m => m.id === mealData.mealType)?.icon}</span>
                                <span>{macroTypes.find(m => m.id === mealData.dominantMacro)?.icon}</span>
                                <span>{mealData.portionSize}</span>
                            </div>

                            <div className="action-buttons">
                                <button className="back-btn" onClick={() => setStep(2)}>
                                    ← Back
                                </button>
                                <button
                                    className="submit-btn pixel-btn"
                                    onClick={handleSubmit}
                                    disabled={loading}
                                >
                                    {loading ? 'Logging...' : '✓ Log Meal'}
                                </button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </motion.div>
        </div>
    );
};

export default QuickMealLog;
