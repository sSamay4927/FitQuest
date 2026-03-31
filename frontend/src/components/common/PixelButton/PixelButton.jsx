/**
 * PixelButton Component
 * Retro 8-bit styled button with press animation
 */

import React from 'react';
import { motion } from 'framer-motion';
import './PixelButton.css';

const PixelButton = ({
    children,
    onClick,
    variant = 'primary',
    size = 'medium',
    disabled = false,
    loading = false,
    icon,
    fullWidth = false,
    type = 'button',
    className = '',
    ...props
}) => {
    const handleClick = (e) => {
        if (!disabled && !loading && onClick) {
            // Play click sound effect (optional)
            // playSound('click');
            onClick(e);
        }
    };

    return (
        <motion.button
            type={type}
            className={`pixel-button pixel-button--${variant} pixel-button--${size} ${fullWidth ? 'pixel-button--full' : ''
                } ${disabled ? 'pixel-button--disabled' : ''} ${className}`}
            onClick={handleClick}
            disabled={disabled || loading}
            whileTap={{ scale: disabled ? 1 : 0.95, y: disabled ? 0 : 2 }}
            whileHover={{ scale: disabled ? 1 : 1.02 }}
            {...props}
        >
            <span className="pixel-button__content">
                {loading ? (
                    <span className="pixel-button__loader">⏳</span>
                ) : (
                    <>
                        {icon && <span className="pixel-button__icon">{icon}</span>}
                        <span className="pixel-button__text">{children}</span>
                    </>
                )}
            </span>
            <span className="pixel-button__shadow" />
        </motion.button>
    );
};

export default PixelButton;
