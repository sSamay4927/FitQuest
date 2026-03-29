/**
 * Theme Context
 * Manages light/dark/retro theme switching
 */

import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(() => {
        // Check localStorage first
        const saved = localStorage.getItem('fitquest-theme');
        if (saved) return saved;

        // Default to dark (retro) theme
        return 'dark';
    });

    const [crtEffect, setCrtEffect] = useState(() => {
        const saved = localStorage.getItem('fitquest-crt');
        return saved === 'true';
    });

    useEffect(() => {
        // Apply theme to document
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('fitquest-theme', theme);
    }, [theme]);

    useEffect(() => {
        // Apply CRT effect
        if (crtEffect) {
            document.body.classList.add('crt-effect');
        } else {
            document.body.classList.remove('crt-effect');
        }
        localStorage.setItem('fitquest-crt', crtEffect.toString());
    }, [crtEffect]);

    const toggleTheme = () => {
        setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
    };

    const toggleCrtEffect = () => {
        setCrtEffect((prev) => !prev);
    };

    const value = {
        theme,
        setTheme,
        toggleTheme,
        crtEffect,
        setCrtEffect,
        toggleCrtEffect,
        isDark: theme === 'dark',
    };

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};

export default ThemeContext;
