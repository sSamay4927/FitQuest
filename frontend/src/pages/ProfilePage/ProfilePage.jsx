/**
 * Profile Page
 * User profile management with retro theme
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { useDispatch } from 'react-redux';
import { updateUser } from '../../store/slices/authSlice';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import api from '../../services/api';
import toast from 'react-hot-toast';
import './ProfilePage.css';

const ProfilePage = () => {
    const { user } = useAuth();
    const dispatch = useDispatch();
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        bio: user?.bio || '',
        height: user?.height || '',
        weight: user?.weight || '',
        fitnessLevel: user?.fitnessLevel || 'Beginner',
        fitnessGoals: user?.fitnessGoals || [],
    });

    const characterClasses = [
        { name: 'Warrior', icon: '⚔️', color: 'var(--color-health-red)' },
        { name: 'Ninja', icon: '🥷', color: 'var(--color-special-purple)' },
        { name: 'Monk', icon: '🧘', color: 'var(--color-stamina-green)' },
        { name: 'Mage', icon: '🧙', color: 'var(--color-energy-blue)' },
    ];

    const fitnessGoalOptions = [
        'Lose Weight', 'Build Muscle', 'Improve Endurance',
        'Increase Flexibility', 'Get Stronger', 'Stay Healthy'
    ];

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleGoalToggle = (goal) => {
        setFormData((prev) => ({
            ...prev,
            fitnessGoals: prev.fitnessGoals.includes(goal)
                ? prev.fitnessGoals.filter((g) => g !== goal)
                : [...prev.fitnessGoals, goal],
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const response = await api.patch('/users/me', formData);
            dispatch(updateUser(response.data.data.user));
            toast.success('⚔️ Profile updated!');
            setIsEditing(false);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    const handleClassChange = async (newClass) => {
        try {
            const response = await api.patch('/users/me/class', { characterClass: newClass });
            dispatch(updateUser({ retroProfile: response.data.data.retroProfile }));
            toast.success(`🎭 Class changed to ${newClass}!`);
        } catch (error) {
            toast.error('Failed to change class');
        }
    };

    const retroProfile = user?.retroProfile || {};

    return (
        <div className="profile-page">
            <div className="container">
                {/* Hero Section */}
                <motion.div
                    className="profile-hero pixel-card"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <div className="profile-hero__avatar">
                        <div className="profile-hero__avatar-img">
                            {user?.avatar ? (
                                <img src={user.avatar} alt={user.username} />
                            ) : (
                                <span className="profile-hero__avatar-icon">
                                    {characterClasses.find(c => c.name === retroProfile.characterClass)?.icon || '🦸'}
                                </span>
                            )}
                        </div>
                        <div className="profile-hero__level-badge">
                            LVL {retroProfile.level || 1}
                        </div>
                    </div>

                    <div className="profile-hero__info">
                        <h1 className="profile-hero__name">{user?.username}</h1>
                        <p className="profile-hero__class">{retroProfile.characterClass || 'Hero'}</p>
                        <p className="profile-hero__bio">{user?.bio || 'No bio yet...'}</p>

                        <div className="profile-hero__stats-row">
                            <div className="profile-hero__stat">
                                <span className="profile-hero__stat-value">{retroProfile.totalXPEarned || 0}</span>
                                <span className="profile-hero__stat-label">Total XP</span>
                            </div>
                            <div className="profile-hero__stat">
                                <span className="profile-hero__stat-value">{retroProfile.totalWorkoutsCompleted || 0}</span>
                                <span className="profile-hero__stat-label">Quests</span>
                            </div>
                            <div className="profile-hero__stat">
                                <span className="profile-hero__stat-value">{user?.currentStreak || 0}</span>
                                <span className="profile-hero__stat-label">🔥 Streak</span>
                            </div>
                        </div>
                    </div>

                    <PixelButton variant="ghost" onClick={() => setIsEditing(!isEditing)}>
                        {isEditing ? 'Cancel' : '✏️ Edit'}
                    </PixelButton>
                </motion.div>

                <div className="profile-grid">
                    {/* Character Stats */}
                    <motion.div
                        className="profile-section pixel-card"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <h3 className="profile-section__title">⚔️ Character Stats</h3>
                        <div className="profile-stats">
                            {retroProfile.stats && Object.entries(retroProfile.stats).map(([stat, value]) => (
                                <div key={stat} className="profile-stat-bar">
                                    <span className="profile-stat-bar__label">{stat}</span>
                                    <div className="profile-stat-bar__track">
                                        <motion.div
                                            className="profile-stat-bar__fill"
                                            data-stat={stat}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${Math.min(value * 2, 100)}%` }}
                                            transition={{ duration: 0.8 }}
                                        />
                                    </div>
                                    <span className="profile-stat-bar__value">{value}</span>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Class Selection */}
                    <motion.div
                        className="profile-section pixel-card"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                    >
                        <h3 className="profile-section__title">🎭 Character Class</h3>
                        <div className="profile-classes">
                            {characterClasses.map((cls) => (
                                <button
                                    key={cls.name}
                                    className={`profile-class-btn ${retroProfile.characterClass === cls.name ? 'profile-class-btn--active' : ''}`}
                                    style={{ '--class-color': cls.color }}
                                    onClick={() => handleClassChange(cls.name)}
                                >
                                    <span className="profile-class-btn__icon">{cls.icon}</span>
                                    <span className="profile-class-btn__name">{cls.name}</span>
                                </button>
                            ))}
                        </div>
                    </motion.div>

                    {/* Edit Form */}
                    {isEditing && (
                        <motion.div
                            className="profile-section pixel-card profile-edit"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <h3 className="profile-section__title">✏️ Edit Profile</h3>
                            <form className="profile-form" onSubmit={handleSubmit}>
                                <div className="profile-form__row">
                                    <div className="form-group">
                                        <label className="form-label">First Name</label>
                                        <input
                                            type="text"
                                            name="firstName"
                                            className="form-input"
                                            value={formData.firstName}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Last Name</label>
                                        <input
                                            type="text"
                                            name="lastName"
                                            className="form-input"
                                            value={formData.lastName}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Bio</label>
                                    <textarea
                                        name="bio"
                                        className="form-input"
                                        rows={3}
                                        value={formData.bio}
                                        onChange={handleChange}
                                        placeholder="Tell us about your quest..."
                                    />
                                </div>

                                <div className="profile-form__row">
                                    <div className="form-group">
                                        <label className="form-label">Height (cm)</label>
                                        <input
                                            type="number"
                                            name="height"
                                            className="form-input"
                                            value={formData.height}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Weight (kg)</label>
                                        <input
                                            type="number"
                                            name="weight"
                                            className="form-input"
                                            value={formData.weight}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Fitness Level</label>
                                    <select
                                        name="fitnessLevel"
                                        className="form-input"
                                        value={formData.fitnessLevel}
                                        onChange={handleChange}
                                    >
                                        <option value="Beginner">🌱 Beginner</option>
                                        <option value="Intermediate">⚡ Intermediate</option>
                                        <option value="Advanced">🔥 Advanced</option>
                                        <option value="Elite">👑 Elite</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Fitness Goals</label>
                                    <div className="profile-goals">
                                        {fitnessGoalOptions.map((goal) => (
                                            <button
                                                key={goal}
                                                type="button"
                                                className={`profile-goal-btn ${formData.fitnessGoals.includes(goal) ? 'profile-goal-btn--active' : ''}`}
                                                onClick={() => handleGoalToggle(goal)}
                                            >
                                                {goal}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <PixelButton type="submit" variant="success" loading={loading} fullWidth>
                                    💾 Save Changes
                                </PixelButton>
                            </form>
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
