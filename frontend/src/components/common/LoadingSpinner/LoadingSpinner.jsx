/**
 * LoadingSpinner Component  
 * Pixel-style loading animation
 */

import React from 'react';
import { motion } from 'framer-motion';
import './LoadingSpinner.css';

const LoadingSpinner = ({
    size = 'medium',
    message = 'Loading...',
    fullScreen = false
}) => {
    const containerClass = fullScreen
        ? 'loading-spinner loading-spinner--fullscreen'
        : 'loading-spinner';

    return (
        <div className={`${containerClass} loading-spinner--${size}`}>
            <motion.div
                className="loading-spinner__icon"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            >
                ⚔️
            </motion.div>
            <div className="loading-spinner__dots">
                <motion.span
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, delay: 0 }}
                >
                    ●
                </motion.span>
                <motion.span
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
                >
                    ●
                </motion.span>
                <motion.span
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, delay: 0.6 }}
                >
                    ●
                </motion.span>
            </div>
            {message && (
                <p className="loading-spinner__message font-pixel">{message}</p>
            )}
        </div>
    );
};

export default LoadingSpinner;
