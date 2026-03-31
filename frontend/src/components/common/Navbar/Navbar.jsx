/**
 * Navbar Component
 * Retro-styled navigation bar
 */

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../../contexts/AuthContext';
import { useTheme } from '../../../contexts/ThemeContext';
import './Navbar.css';

const Navbar = () => {
    const { user, isAuthenticated, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const location = useLocation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const navLinks = isAuthenticated
        ? [
            { path: '/dashboard', label: '🏠 Dashboard', icon: '🏠' },
            { path: '/workouts', label: '💪 Workouts', icon: '💪' },
            { path: '/nutrition', label: '🍎 Nutrition', icon: '🍎' },
            { path: '/progress', label: '📊 Progress', icon: '📊' },
            { path: '/community', label: '👥 Guild', icon: '👥' },
        ]
        : [];

    const isActive = (path) => location.pathname === path;

    return (
        <nav className="navbar">
            <div className="container">
                <div className="navbar__inner">
                    {/* Logo */}
                    <Link to="/" className="navbar__logo">
                        <img
                            src="/images/dumbbell-mascot.png"
                            alt="FIT QUEST"
                            className="navbar__logo-img"
                        />
                        <span className="navbar__logo-text">FIT QUEST</span>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="navbar__nav navbar__nav--desktop">
                        {navLinks.map((link) => (
                            <Link
                                key={link.path}
                                to={link.path}
                                className={`navbar__link ${isActive(link.path) ? 'navbar__link--active' : ''}`}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </div>

                    {/* Right Section */}
                    <div className="navbar__actions">
                        {/* Theme Toggle */}
                        <button
                            className="navbar__theme-toggle"
                            onClick={toggleTheme}
                            aria-label="Toggle theme"
                        >
                            {theme === 'dark' ? '☀️' : '🌙'}
                        </button>

                        {isAuthenticated ? (
                            <>
                                {/* User Info */}
                                <div className="navbar__user">
                                    <span className="navbar__user-level">
                                        Lv.{user?.retroProfile?.level || 1}
                                    </span>
                                    <span className="navbar__user-name">{user?.username}</span>
                                </div>
                                <button className="navbar__logout" onClick={logout}>
                                    🚪 Exit
                                </button>
                            </>
                        ) : (
                            <div className="navbar__auth">
                                <Link to="/login" className="navbar__auth-link">
                                    Login
                                </Link>
                                <Link to="/register" className="navbar__auth-link navbar__auth-link--primary">
                                    Start Quest
                                </Link>
                            </div>
                        )}

                        {/* Mobile Menu Toggle */}
                        <button
                            className="navbar__mobile-toggle"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            aria-label="Toggle menu"
                        >
                            {mobileMenuOpen ? '✕' : '☰'}
                        </button>
                    </div>
                </div>

                {/* Mobile Menu */}
                <AnimatePresence>
                    {mobileMenuOpen && (
                        <motion.div
                            className="navbar__mobile-menu"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                        >
                            {navLinks.map((link) => (
                                <Link
                                    key={link.path}
                                    to={link.path}
                                    className={`navbar__mobile-link ${isActive(link.path) ? 'navbar__mobile-link--active' : ''}`}
                                    onClick={() => setMobileMenuOpen(false)}
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </nav>
    );
};

export default Navbar;
