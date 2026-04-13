/**
 * ExerciseDemoModal Component
 * Fullscreen modal to view exercise GIF demo larger with details
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ExerciseDemo from '../ExerciseDemo/ExerciseDemo';
import ErrorBoundary from '../../common/ErrorBoundary/ErrorBoundary';
import './ExerciseDemoModal.css';

const ExerciseDemoModal = ({ isOpen, exercise, onClose }) => {
    // Close on escape key
    React.useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = '';
        };
    }, [isOpen, onClose]);

    const exerciseName = exercise?.name || 'Exercise';
    const gifUrl = exercise?.gifUrl || null;
    const instructions = exercise?.instructions || [];
    const tips = exercise?.tips || [];
    const muscleGroups = exercise?.muscleGroups || [];

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="demo-modal-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={(e) => {
                        if (e.target === e.currentTarget) onClose();
                    }}
                >
                    <motion.div
                        className="demo-modal-content"
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                    >
                        {/* Header */}
                        <div className="demo-modal-header">
                            <div className="demo-modal-header__icon">🎯</div>
                            <h2 className="demo-modal-header__title">{exerciseName}</h2>
                            <button className="demo-modal-close" onClick={onClose}>
                                ✕
                            </button>
                        </div>

                        {/* GIF Demo */}
                        <div className="demo-modal-body">
                            <ErrorBoundary>
                                <ExerciseDemo
                                    exerciseName={exerciseName}
                                    gifUrl={gifUrl}
                                    size="full"
                                />
                            </ErrorBoundary>
                        </div>

                        {/* Muscle Tags */}
                        {muscleGroups.length > 0 && (
                            <div className="demo-modal-muscles">
                                {muscleGroups.map((muscle, i) => (
                                    <span key={i} className="demo-modal-muscle-tag">
                                        {muscle.replace('_', ' ')}
                                    </span>
                                ))}
                            </div>
                        )}

                        {/* Instructions */}
                        {instructions.length > 0 && (
                            <div className="demo-modal-section">
                                <h3 className="demo-modal-section__title">📋 Instructions</h3>
                                <ol className="demo-modal-instructions">
                                    {instructions.map((inst, i) => (
                                        <li key={i}>{inst.text || inst}</li>
                                    ))}
                                </ol>
                            </div>
                        )}

                        {/* Tips */}
                        {tips.length > 0 && (
                            <div className="demo-modal-section">
                                <h3 className="demo-modal-section__title">💡 Tips</h3>
                                <ul className="demo-modal-tips">
                                    {tips.map((tip, i) => (
                                        <li key={i}>{tip}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Footer */}
                        <div className="demo-modal-footer">
                            <button className="demo-modal-footer__btn" onClick={onClose}>
                                Got it! ✨
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default ExerciseDemoModal;
