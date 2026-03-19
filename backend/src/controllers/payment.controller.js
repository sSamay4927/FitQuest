/**
 * Payment Controller
 * HTTP handlers for subscription management
 */

const paymentService = require('../services/payment.service');
const { asyncHandler } = require('../middleware/error.middleware');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const paymentController = {
    /**
     * Get available plans
     * GET /api/payments/plans
     */
    getPlans: asyncHandler(async (req, res) => {
        const plans = await paymentService.getPlans();

        res.json({
            success: true,
            data: { plans },
        });
    }),

    /**
     * Get subscription status
     * GET /api/payments/subscription
     */
    getSubscriptionStatus: asyncHandler(async (req, res) => {
        const status = await paymentService.getSubscriptionStatus(req.user._id);

        res.json({
            success: true,
            data: { subscription: status },
        });
    }),

    /**
     * Create checkout session
     * POST /api/payments/checkout
     */
    createCheckoutSession: asyncHandler(async (req, res) => {
        const { tier } = req.body;
        const result = await paymentService.createCheckoutSession(req.user._id, tier);

        res.json({
            success: true,
            data: result,
        });
    }),

    /**
     * Create billing portal session
     * POST /api/payments/portal
     */
    createPortalSession: asyncHandler(async (req, res) => {
        const result = await paymentService.createPortalSession(req.user._id);

        res.json({
            success: true,
            data: result,
        });
    }),

    /**
     * Cancel subscription
     * POST /api/payments/cancel
     */
    cancelSubscription: asyncHandler(async (req, res) => {
        const result = await paymentService.cancelSubscription(req.user._id);

        res.json({
            success: true,
            message: result.message,
            data: { cancelDate: result.cancelDate },
        });
    }),

    /**
     * Stripe webhook handler
     * POST /api/payments/webhook
     */
    handleWebhook: asyncHandler(async (req, res) => {
        const sig = req.headers['stripe-signature'];
        let event;

        try {
            event = stripe.webhooks.constructEvent(
                req.body,
                sig,
                process.env.STRIPE_WEBHOOK_SECRET
            );
        } catch (err) {
            console.error('Webhook signature verification failed:', err.message);
            return res.status(400).send(`Webhook Error: ${err.message}`);
        }

        await paymentService.handleWebhook(event);

        res.json({ received: true });
    }),
};

module.exports = paymentController;
