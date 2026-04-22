/**
 * Subscription/Pricing Page
 * Premium tier selection and checkout
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import toast from 'react-hot-toast';
import './PricingPage.css';

const PricingPage = () => {
    const { user } = useAuth();
    const [plans, setPlans] = useState([]);
    const [currentSubscription, setCurrentSubscription] = useState(null);
    const [loading, setLoading] = useState(true);
    const [processingTier, setProcessingTier] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [plansRes, subRes] = await Promise.all([
                api.get('/payments/plans'),
                user ? api.get('/payments/subscription') : Promise.resolve({ data: { data: { subscription: null } } }),
            ]);

            setPlans(plansRes.data.data.plans);
            setCurrentSubscription(subRes.data.data.subscription);
        } catch (error) {
            console.error('Failed to fetch plans:', error);
        } finally {
            setLoading(false);
        }
    };

    const selectPlan = async (tier) => {
        if (!user) {
            toast.error('Please login to subscribe!');
            return;
        }

        if (tier === 'free') {
            toast('You already have free access!');
            return;
        }

        if (currentSubscription?.tier === tier) {
            toast('You are already on this plan!');
            return;
        }

        setProcessingTier(tier);
        try {
            const response = await api.post('/payments/checkout', { tier });
            window.location.href = response.data.data.url;
        } catch (error) {
            toast.error('Failed to start checkout');
            setProcessingTier(null);
        }
    };

    const manageBilling = async () => {
        try {
            const response = await api.post('/payments/portal');
            window.location.href = response.data.data.url;
        } catch (error) {
            toast.error('Failed to open billing portal');
        }
    };

    if (loading) return <LoadingSpinner fullScreen message="Loading plans..." />;

    return (
        <div className="pricing-page">
            <div className="container">
                <div className="pricing-header">
                    <h1 className="pricing-title">⚔️ Choose Your Path</h1>
                    <p className="pricing-subtitle">Unlock premium quests and level up faster!</p>
                </div>

                {currentSubscription && currentSubscription.tier !== 'free' && (
                    <motion.div
                        className="current-plan pixel-card"
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <span className="current-plan__badge">Current Plan</span>
                        <h3 className="current-plan__name">{currentSubscription.tierDisplay}</h3>
                        <p className="current-plan__status">
                            Status: <span className={`status-${currentSubscription.status}`}>{currentSubscription.status}</span>
                        </p>
                        {currentSubscription.cancelAtPeriodEnd && (
                            <p className="current-plan__cancel">
                                ⚠️ Cancels on {new Date(currentSubscription.currentPeriodEnd).toLocaleDateString()}
                            </p>
                        )}
                        <PixelButton variant="ghost" onClick={manageBilling}>
                            Manage Billing
                        </PixelButton>
                    </motion.div>
                )}

                <div className="pricing-grid">
                    {plans.map((plan, index) => (
                        <motion.div
                            key={plan.id}
                            className={`pricing-card pixel-card ${plan.popular ? 'pricing-card--popular' : ''} ${currentSubscription?.tier === plan.id ? 'pricing-card--current' : ''}`}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            {plan.popular && <span className="popular-badge">⭐ Most Popular</span>}
                            {currentSubscription?.tier === plan.id && <span className="current-badge">✓ Current</span>}

                            <h2 className="pricing-card__name">{plan.name}</h2>
                            <div className="pricing-card__price">
                                <span className="price-amount">{plan.priceDisplay}</span>
                            </div>

                            <ul className="pricing-card__features">
                                {plan.features.map((feature, i) => (
                                    <li
                                        key={i}
                                        className={`feature ${feature.startsWith('✓') ? 'feature--included' : feature.startsWith('×') ? 'feature--excluded' : ''}`}
                                    >
                                        {feature}
                                    </li>
                                ))}
                            </ul>

                            <PixelButton
                                variant={plan.popular ? 'warning' : plan.id === 'free' ? 'ghost' : 'primary'}
                                fullWidth
                                loading={processingTier === plan.id}
                                disabled={currentSubscription?.tier === plan.id || (plan.id === 'free' && currentSubscription?.tier !== 'free')}
                                onClick={() => selectPlan(plan.id)}
                            >
                                {currentSubscription?.tier === plan.id
                                    ? 'Current Plan'
                                    : plan.id === 'free'
                                        ? 'Free Forever'
                                        : 'Select Plan'}
                            </PixelButton>
                        </motion.div>
                    ))}
                </div>

                <div className="pricing-faq pixel-card">
                    <h3>❓ Frequently Asked Questions</h3>
                    <div className="faq-grid">
                        <div className="faq-item">
                            <h4>Can I cancel anytime?</h4>
                            <p>Yes! Cancel anytime and keep access until the end of your billing period.</p>
                        </div>
                        <div className="faq-item">
                            <h4>What payment methods are accepted?</h4>
                            <p>We accept all major credit cards through Stripe's secure payment system.</p>
                        </div>
                        <div className="faq-item">
                            <h4>Do I keep my progress if I downgrade?</h4>
                            <p>Absolutely! Your XP, level, and workout history are always saved.</p>
                        </div>
                        <div className="faq-item">
                            <h4>Is there a free trial?</h4>
                            <p>The Free tier lets you try core features. Upgrade when you're ready!</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PricingPage;
