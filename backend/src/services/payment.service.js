/**
 * Payment Service
 * Stripe integration for subscriptions
 */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Subscription = require('../models/Subscription.model');
const User = require('../models/User.model');
const { ApiError } = require('../middleware/error.middleware');

// Price IDs from Stripe Dashboard
const PRICE_IDS = {
    adventurer: process.env.STRIPE_PRICE_ADVENTURER,
    champion: process.env.STRIPE_PRICE_CHAMPION,
    legend: process.env.STRIPE_PRICE_LEGEND,
};

const paymentService = {
    /**
     * Get or create Stripe customer
     */
    getOrCreateCustomer: async (userId) => {
        const user = await User.findById(userId);
        if (!user) throw new ApiError(404, 'User not found!');

        let subscription = await Subscription.findOne({ user: userId });

        if (subscription?.stripeCustomerId) {
            return subscription.stripeCustomerId;
        }

        // Create Stripe customer
        const customer = await stripe.customers.create({
            email: user.email,
            name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username,
            metadata: {
                userId: userId.toString(),
                username: user.username,
            },
        });

        // Update or create subscription record
        if (subscription) {
            subscription.stripeCustomerId = customer.id;
            await subscription.save();
        } else {
            subscription = await Subscription.create({
                user: userId,
                stripeCustomerId: customer.id,
                tier: 'free',
            });
        }

        return customer.id;
    },

    /**
     * Create checkout session
     */
    createCheckoutSession: async (userId, tier) => {
        if (!PRICE_IDS[tier]) {
            throw new ApiError(400, 'Invalid subscription tier!');
        }

        const customerId = await paymentService.getOrCreateCustomer(userId);

        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            payment_method_types: ['card'],
            line_items: [
                {
                    price: PRICE_IDS[tier],
                    quantity: 1,
                },
            ],
            mode: 'subscription',
            success_url: `${process.env.FRONTEND_URL}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.FRONTEND_URL}/subscription/cancel`,
            metadata: {
                userId: userId.toString(),
                tier,
            },
        });

        return {
            sessionId: session.id,
            url: session.url,
        };
    },

    /**
     * Create billing portal session
     */
    createPortalSession: async (userId) => {
        const subscription = await Subscription.findOne({ user: userId });
        if (!subscription?.stripeCustomerId) {
            throw new ApiError(400, 'No subscription found!');
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: subscription.stripeCustomerId,
            return_url: `${process.env.FRONTEND_URL}/profile`,
        });

        return { url: session.url };
    },

    /**
     * Handle webhook events
     */
    handleWebhook: async (event) => {
        switch (event.type) {
            case 'checkout.session.completed':
                await handleCheckoutComplete(event.data.object);
                break;
            case 'customer.subscription.updated':
                await handleSubscriptionUpdate(event.data.object);
                break;
            case 'customer.subscription.deleted':
                await handleSubscriptionDeleted(event.data.object);
                break;
            case 'invoice.paid':
                await handleInvoicePaid(event.data.object);
                break;
            case 'invoice.payment_failed':
                await handlePaymentFailed(event.data.object);
                break;
        }
    },

    /**
     * Get subscription status
     */
    getSubscriptionStatus: async (userId) => {
        let subscription = await Subscription.findOne({ user: userId });

        if (!subscription) {
            subscription = await Subscription.create({
                user: userId,
                tier: 'free',
            });
        }

        const tierConfig = Subscription.TIER_CONFIG[subscription.tier];

        return {
            tier: subscription.tier,
            tierDisplay: tierConfig.displayName,
            status: subscription.status,
            features: subscription.features,
            retroPerks: subscription.retroPerks,
            currentPeriodEnd: subscription.currentPeriodEnd,
            cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        };
    },

    /**
     * Get available plans
     */
    getPlans: async () => {
        const plans = Object.entries(Subscription.TIER_CONFIG).map(([key, config]) => ({
            id: key,
            name: config.displayName,
            price: config.price,
            priceDisplay: key === 'free' ? 'Free' : `$${config.price / 100}/mo`,
            features: [
                key === 'free' ? '5 saved workouts' : config.maxWorkoutSaves === -1 ? 'Unlimited saved workouts' : `${config.maxWorkoutSaves} saved workouts`,
                config.customWorkouts ? '✓ Custom workouts' : '× Custom workouts',
                config.advancedAnalytics ? '✓ Advanced analytics' : '× Advanced analytics',
                config.noAds ? '✓ No ads' : '× Ads shown',
                config.exclusiveContent ? '✓ Exclusive quests' : '× Exclusive quests',
                config.trainerAccess ? '✓ 1-on-1 trainer' : '× 1-on-1 trainer',
                `${config.bonusXPMultiplier}x XP bonus`,
            ],
            popular: key === 'champion',
        }));

        return plans;
    },

    /**
     * Cancel subscription
     */
    cancelSubscription: async (userId) => {
        const subscription = await Subscription.findOne({ user: userId });
        if (!subscription?.stripeSubscriptionId) {
            throw new ApiError(400, 'No active subscription!');
        }

        await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
            cancel_at_period_end: true,
        });

        subscription.cancelAtPeriodEnd = true;
        await subscription.save();

        return {
            message: 'Subscription will be canceled at the end of the billing period',
            cancelDate: subscription.currentPeriodEnd,
        };
    },
};

// Helper functions for webhook handling
async function handleCheckoutComplete(session) {
    const { userId, tier } = session.metadata;
    const subscriptionId = session.subscription;

    const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);

    await Subscription.findOneAndUpdate(
        { user: userId },
        {
            tier,
            stripeSubscriptionId: subscriptionId,
            stripePriceId: stripeSubscription.items.data[0].price.id,
            status: 'active',
            currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
            currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
        },
        { upsert: true }
    );

    // Update user tier
    await User.findByIdAndUpdate(userId, { subscriptionTier: tier });
}

async function handleSubscriptionUpdate(stripeSubscription) {
    const subscription = await Subscription.findOne({ stripeSubscriptionId: stripeSubscription.id });
    if (!subscription) return;

    subscription.status = stripeSubscription.status;
    subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
    subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;
    await subscription.save();
}

async function handleSubscriptionDeleted(stripeSubscription) {
    const subscription = await Subscription.findOne({ stripeSubscriptionId: stripeSubscription.id });
    if (!subscription) return;

    subscription.tier = 'free';
    subscription.status = 'canceled';
    subscription.stripeSubscriptionId = null;
    await subscription.save();

    await User.findByIdAndUpdate(subscription.user, { subscriptionTier: 'free' });
}

async function handleInvoicePaid(invoice) {
    const subscription = await Subscription.findOne({ stripeCustomerId: invoice.customer });
    if (!subscription) return;

    subscription.payments.push({
        stripePaymentId: invoice.payment_intent,
        amount: invoice.amount_paid,
        currency: invoice.currency,
        status: 'succeeded',
    });
    await subscription.save();
}

async function handlePaymentFailed(invoice) {
    const subscription = await Subscription.findOne({ stripeCustomerId: invoice.customer });
    if (!subscription) return;

    subscription.status = 'past_due';
    await subscription.save();
}

module.exports = paymentService;
