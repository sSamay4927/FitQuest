/**
 * Landing Page
 * Hero section with retro gaming theme
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import HeroAnimation from '../../components/landing/HeroAnimation/HeroAnimation';
import './LandingPage.css';

const LandingPage = () => {
    const features = [
        {
            icon: '⚔️',
            title: 'Quest-Based Workouts',
            description: 'Transform exercises into epic quests. Complete challenges to defeat bosses!',
        },
        {
            icon: '📈',
            title: 'Level Up System',
            description: 'Earn XP from every workout. Watch your character grow stronger!',
        },
        {
            icon: '🍎',
            title: 'Nutrition Tracking',
            description: 'Log meals as power-ups. Optimize your stats with proper nutrition!',
        },
        {
            icon: '👥',
            title: 'Guild Community',
            description: 'Join fellow warriors. Compete on leaderboards and share victories!',
        },
    ];

    const characterClasses = [
        { name: 'Warrior', icon: '⚔️', stat: 'STR', color: 'var(--color-health-red)' },
        { name: 'Ninja', icon: '🥷', stat: 'DEX', color: 'var(--color-special-purple)' },
        { name: 'Monk', icon: '🧘', stat: 'VIT', color: 'var(--color-stamina-green)' },
        { name: 'Mage', icon: '🧙', stat: 'END', color: 'var(--color-energy-blue)' },
    ];

    return (
        <div className="landing">
            {/* Hero Section */}
            <section className="landing__hero">
                <div className="container">
                    <motion.div
                        className="landing__hero-content"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                    >
                        <div className="landing__hero-text-wrapper" style={{ position: 'relative', padding: '2rem 3rem 2rem 2rem', borderRadius: '16px', overflow: 'hidden', marginBottom: '2rem' }}>
                            <HeroAnimation />
                            
                            <div style={{ position: 'relative', zIndex: 10 }}>
                                <h1 className="landing__title">
                                    <span className="landing__title-line">LEVEL UP</span>
                                    <span className="landing__title-line landing__title-line--accent">YOUR FITNESS</span>
                                </h1>
                                <p className="landing__subtitle" style={{ color: '#ffffff', textShadow: '1px 1px 3px rgba(0,0,0,0.8)' }}>
                                    Transform your workouts into an epic 8-bit adventure.
                                    Battle bosses, earn XP, collect achievements,
                                    and become the ultimate Fit Fighter!
                                </p>
                            </div>
                        </div>

                        <div className="landing__cta">
                            <Link to="/register">
                                <PixelButton variant="success" size="large" icon="🎮">
                                    Start Your Quest
                                </PixelButton>
                            </Link>
                            <Link to="/login">
                                <PixelButton variant="ghost" size="large">
                                    Continue Quest
                                </PixelButton>
                            </Link>
                        </div>
                    </motion.div>

                    {/* Animated Dumbbell Mascot */}
                    <div className="landing__hero-art">
                        <motion.img
                            src="/images/dumbbell-mascot.png"
                            alt="FIT QUEST Dumbbell"
                            className="landing__dumbbell-mascot"
                            animate={{
                                y: [0, -20, 0],
                                rotate: [0, 5, -5, 0]
                            }}
                            transition={{
                                duration: 3,
                                repeat: Infinity,
                                ease: 'easeInOut'
                            }}
                        />
                        <div className="landing__xp-bar">
                            <div className="landing__xp-fill" />
                            <span className="landing__xp-text">LVL 1 → ∞</span>
                        </div>
                    </div>
                </div>

                {/* Scanlines overlay (We keep this for consistent retro feel over the whole section) */}
                <div className="landing__scanlines" />
            </section>

            {/* Features Section */}
            <section className="landing__features">
                <div className="container">
                    <h2 className="landing__section-title">⚡ POWER-UPS ⚡</h2>
                    <div className="landing__features-grid">
                        {features.map((feature, index) => (
                            <motion.div
                                key={feature.title}
                                className="landing__feature-card pixel-card"
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <div className="landing__feature-icon">{feature.icon}</div>
                                <h3 className="landing__feature-title">{feature.title}</h3>
                                <p className="landing__feature-desc">{feature.description}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Character Classes */}
            <section className="landing__classes">
                <div className="container">
                    <h2 className="landing__section-title">🎭 CHOOSE YOUR CLASS 🎭</h2>
                    <div className="landing__classes-grid">
                        {characterClasses.map((cls, index) => (
                            <motion.div
                                key={cls.name}
                                className="landing__class-card"
                                style={{ '--class-color': cls.color }}
                                initial={{ opacity: 0, scale: 0.8 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.1 }}
                                whileHover={{ scale: 1.05 }}
                            >
                                <div className="landing__class-icon">{cls.icon}</div>
                                <h4 className="landing__class-name">{cls.name}</h4>
                                <span className="landing__class-stat">+{cls.stat}</span>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Stats Section */}
            <section className="landing__stats">
                <div className="container">
                    <div className="landing__stats-grid">
                        <div className="landing__stat">
                            <span className="landing__stat-value">50+</span>
                            <span className="landing__stat-label">Exercises</span>
                        </div>
                        <div className="landing__stat">
                            <span className="landing__stat-value">10+</span>
                            <span className="landing__stat-label">Quests</span>
                        </div>
                        <div className="landing__stat">
                            <span className="landing__stat-value">∞</span>
                            <span className="landing__stat-label">XP to Earn</span>
                        </div>
                        <div className="landing__stat">
                            <span className="landing__stat-value">4</span>
                            <span className="landing__stat-label">Classes</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="landing__bottom-cta">
                <div className="container">
                    <motion.div
                        className="landing__cta-box pixel-card"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                    >
                        <h2>🎮 Ready to Begin Your Adventure? 🎮</h2>
                        <p>Join thousands of heroes on their fitness journey!</p>
                        <Link to="/register">
                            <PixelButton variant="warning" size="large" icon="⚔️">
                                Create Your Hero
                            </PixelButton>
                        </Link>
                    </motion.div>
                </div>
            </section>
        </div>
    );
};

export default LandingPage;
