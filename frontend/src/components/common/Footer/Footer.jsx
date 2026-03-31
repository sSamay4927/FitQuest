/**
 * Footer Component
 * Retro-styled site footer
 */

import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="footer">
            <div className="container">
                <div className="footer__grid">
                    {/* Brand */}
                    <div className="footer__brand">
                        <div className="footer__logo">
                            <span className="footer__logo-icon">⚔️</span>
                            <span className="footer__logo-text">FIT QUEST</span>
                        </div>
                        <p className="footer__tagline">
                            Level up your fitness with retro gaming vibes!
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div className="footer__section">
                        <h4 className="footer__heading">Quest Log</h4>
                        <ul className="footer__links">
                            <li><Link to="/workouts">💪 Workouts</Link></li>
                            <li><Link to="/nutrition">🍎 Nutrition</Link></li>
                            <li><Link to="/progress">📊 Progress</Link></li>
                            <li><Link to="/community">👥 Guild Hall</Link></li>
                        </ul>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="footer__bottom">
                    <p className="footer__copyright">
                        © {currentYear} FIT QUEST. All rights reserved.
                        <span className="footer__pixel-art">  ♥ ♥ ♥</span>
                    </p>
                    <p className="footer__credits">
                        Made with 🎮 for fitness warriors everywhere
                    </p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
