/**
 * Login Page
 * Retro-styled login form
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import './AuthPage.css';

const LoginPage = () => {
    const { login, loading, error } = useAuth();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        await login(formData.email, formData.password);
    };

    return (
        <div className="auth-page">
            <div className="container">
                <motion.div
                    className="auth-card pixel-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <div className="auth-header">
                        <span className="auth-icon">🔐</span>
                        <h1 className="auth-title">CONTINUE QUEST</h1>
                        <p className="auth-subtitle">Welcome back, warrior!</p>
                    </div>

                    <form className="auth-form" onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="email">
                                📧 Email
                            </label>
                            <input
                                type="email"
                                id="email"
                                name="email"
                                className="form-input"
                                placeholder="hero@fitquest.com"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="password">
                                🔑 Password
                            </label>
                            <input
                                type="password"
                                id="password"
                                name="password"
                                className="form-input"
                                placeholder="••••••••"
                                value={formData.password}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {error && (
                            <div className="auth-error">
                                ❌ {error}
                            </div>
                        )}

                        <PixelButton
                            type="submit"
                            variant="success"
                            size="large"
                            fullWidth
                            loading={loading}
                            icon="⚔️"
                        >
                            {loading ? 'Entering...' : 'Enter Game'}
                        </PixelButton>
                    </form>

                    <div className="auth-footer">
                        <Link to="/forgot-password" className="auth-link">
                            Forgot password?
                        </Link>
                        <div className="auth-divider" />
                        <p className="auth-switch">
                            New hero?{' '}
                            <Link to="/register" className="auth-link auth-link--primary">
                                Create Character
                            </Link>
                        </p>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default LoginPage;
