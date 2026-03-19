/**
 * Payment Routes
 * API endpoints for subscription management
 */

const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { protect } = require('../middleware/auth.middleware');

// Public routes
router.get('/plans', paymentController.getPlans);

// Webhook (needs raw body)
router.post(
    '/webhook',
    express.raw({ type: 'application/json' }),
    paymentController.handleWebhook
);

// Protected routes
router.use(protect);
router.get('/subscription', paymentController.getSubscriptionStatus);
router.post('/checkout', paymentController.createCheckoutSession);
router.post('/portal', paymentController.createPortalSession);
router.post('/cancel', paymentController.cancelSubscription);

module.exports = router;
