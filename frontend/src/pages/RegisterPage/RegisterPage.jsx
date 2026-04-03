/**
 * Register Page
 * Character creation styled registration
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import '../LoginPage/AuthPage.css';

const RegisterPage = () => {
    const { register, loading, error } = useAuth();
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        characterClass: 'Warrior',
    });
    const [passwordError, setPasswordError] = useState('');

    const characterClasses = [
        { name: 'Warrior', icon: '⚔️', stat: '+STR' },
        { name: 'Ninja', icon: '🥷', stat: '+DEX' },
        { name: 'Monk', icon: '🧘', stat: '+VIT' },
        { name: 'Mage', icon: '🧙', stat: '+END' },
    ];

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        if (e.target.name === 'confirmPassword' || e.target.name === 'password') {
            setPasswordError('');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (formData.password !== formData.confirmPassword) {
            setPasswordError('Passwords do not match!');
            return;
        }

        await register(formData);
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
                        <span className="auth-icon">🎮</span>
                        <h1 className="auth-title">CREATE HERO</h1>
                        <p className="auth-subtitle">Begin your fitness adventure!</p>
                    </div>

                    <form className="auth-form" onSubmit={handleSubmit}>
                        {/* Character Class Selection */}
                        <div className="form-group">
                            <label className="form-label">🎭 Choose Your Class</label>
                            <div className="character-select">
                                {characterClasses.map((cls) => (
                                    <label key={cls.name} className="character-option">
                                        <input
                                            type="radio"
                                            name="characterClass"
                                            value={cls.name}
                                            checked={formData.characterClass === cls.name}
                                            onChange={handleChange}
                                        />
                                        <div className="character-card">
                                            <span className="character-card__icon">{cls.icon}</span>
                                            <span className="character-card__name">{cls.name}</span>
                                            <span className="character-card__stat">{cls.stat}</span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="username">
                                🏷️ Hero Name
                            </label>
                            <input
                                type="text"
                                id="username"
                                name="username"
                                className="form-input"
                                placeholder="DragonSlayer99"
                                value={formData.username}
                                onChange={handleChange}
                                required
                                minLength={3}
                                maxLength={20}
                            />
                        </div>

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
                                placeholder="Min 8 chars with A-Z, a-z, 0-9"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                minLength={8}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="confirmPassword">
                                🔑 Confirm Password
                            </label>
                            <input
                                type="password"
                                id="confirmPassword"
                                name="confirmPassword"
                                className="form-input"
                                placeholder="Re-enter password"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {(error || passwordError) && (
                            <div className="auth-error">
                                ❌ {passwordError || error}
                            </div>
                        )}

                        <PixelButton
                            type="submit"
                            variant="success"
                            size="large"
                            fullWidth
                            loading={loading}
                            icon="🎮"
                        >
                            {loading ? 'Creating...' : 'Start Adventure'}
                        </PixelButton>
                    </form>

                    <div className="auth-footer">
                        <p className="auth-switch">
                            Already a hero?{' '}
                            <Link to="/login" className="auth-link auth-link--primary">
                                Continue Quest
                            </Link>
                        </p>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default RegisterPage;
