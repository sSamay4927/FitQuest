/**
 * FitPro 360 / FIT QUEST Backend Server
 * Express.js server entry point with Socket.IO
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const path = require('path');

const { connectDB } = require('./config/database');
const { configureCloudinary } = require('./config/cloudinary');
const { initializeSocket } = require('./config/socketManager');
const { notFound, errorHandler } = require('./middleware/error.middleware');
const logger = require('./utils/logger');

// Import routes
const routes = require('./routes');

// Initialize Express app
const app = express();

// Create HTTP server for Socket.IO
const server = http.createServer(app);

// Trust proxy for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// --- MIDDLEWARE ---

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    message: {
        success: false,
        error: 'Too many requests! Take a rest break, warrior. Try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api', limiter);

// Stricter rate limit for auth endpoints
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: {
        success: false,
        error: 'Too many authentication attempts. Please wait 15 minutes.',
    },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parsing
app.use(cookieParser());

// Compression
app.use(compression());

// Request logging in development
if (process.env.NODE_ENV === 'development') {
    app.use((req, res, next) => {
        logger.debug(`${req.method} ${req.path}`);
        next();
    });
}

// --- ROUTES ---

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'FIT QUEST server is online and ready for battle!',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
        realtime: true,
    });
});

// API routes - use centralized routes index
app.use('/api', routes);

// Welcome route
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Welcome to FIT QUEST API! Your fitness adventure awaits.',
        version: '2.0.0',
        features: ['real-time', 'challenges', 'leagues'],
        docs: '/api/docs',
    });
});

// --- ERROR HANDLING ---

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

// --- SERVER STARTUP ---

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // Connect to MongoDB
        await connectDB();

        // Configure Cloudinary
        configureCloudinary();

        // Initialize Socket.IO
        initializeSocket(server);

        // Start listening (use server instead of app for Socket.IO)
        server.listen(PORT, () => {
            logger.info('═══════════════════════════════════════════');
            logger.info('   ⚔️ FIT QUEST SERVER INITIALIZED ⚔️');
            logger.info('═══════════════════════════════════════════');
            logger.info(`Mode: ${process.env.NODE_ENV || 'development'}`);
            logger.info(`Port: ${PORT}`);
            logger.info(`URL: http://localhost:${PORT}`);
            logger.info(`WebSocket: Enabled`);
            logger.info('═══════════════════════════════════════════');
            logger.info('   Ready to accept quests from heroes!');
            logger.info('═══════════════════════════════════════════');
        });
    } catch (error) {
        logger.error(`Failed to start server: ${error.message}`);
        process.exit(1);
    }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    logger.error(`Uncaught Exception: ${err.message}`);
    process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    logger.info('SIGTERM received. Shutting down gracefully...');
    server.close(() => {
        logger.info('Server closed.');
        process.exit(0);
    });
});

// Start the server
startServer();

module.exports = { app, server };