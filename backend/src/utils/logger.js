/**
 * Winston Logger Configuration
 * Provides structured logging with retro-themed messages
 */

const winston = require('winston');
const path = require('path');

// Custom format for console output with retro styling
const retroFormat = winston.format.printf(({ level, message, timestamp }) => {
    const levelIcons = {
        error: '💀',
        warn: '⚠️ ',
        info: '🎮',
        debug: '🔧',
    };
    const icon = levelIcons[level] || '📜';
    return `${timestamp} ${icon} [${level.toUpperCase()}]: ${message}`;
});

// Create logs directory path
const logsDir = path.join(__dirname, '../../logs');

const logger = winston.createLogger({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: 'fitpro360' },
    transports: [
        // Console transport with retro formatting
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.timestamp({ format: 'HH:mm:ss' }),
                retroFormat
            ),
        }),
    ],
});

// Add file transports in production
if (process.env.NODE_ENV === 'production') {
    logger.add(
        new winston.transports.File({
            filename: path.join(logsDir, 'error.log'),
            level: 'error',
            maxsize: 5242880, // 5MB
            maxFiles: 5,
        })
    );
    logger.add(
        new winston.transports.File({
            filename: path.join(logsDir, 'combined.log'),
            maxsize: 5242880,
            maxFiles: 5,
        })
    );
}

module.exports = logger;
