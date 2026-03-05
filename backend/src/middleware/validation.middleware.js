/**
 * Validation Middleware
 * Joi schema validation wrapper
 */

const { HTTP_STATUS } = require('../utils/constants');

/**
 * Validate request body against a Joi schema
 * @param {Object} schema - Joi validation schema
 */
const validateBody = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, {
            abortEarly: false, // Return all errors, not just the first
            stripUnknown: true, // Remove unknown fields
        });

        if (error) {
            const errorMessages = error.details.map((detail) => ({
                field: detail.path.join('.'),
                message: detail.message.replace(/"/g, ''),
            }));

            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                error: '⚠️ Validation failed! Check your input.',
                details: errorMessages,
            });
        }

        // Replace body with validated value (with stripped unknown fields)
        req.body = value;
        next();
    };
};

/**
 * Validate request query parameters
 * @param {Object} schema - Joi validation schema
 */
const validateQuery = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.query, {
            abortEarly: false,
            stripUnknown: true,
        });

        if (error) {
            const errorMessages = error.details.map((detail) => ({
                field: detail.path.join('.'),
                message: detail.message.replace(/"/g, ''),
            }));

            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                error: '⚠️ Invalid query parameters.',
                details: errorMessages,
            });
        }

        req.query = value;
        next();
    };
};

/**
 * Validate request params
 * @param {Object} schema - Joi validation schema
 */
const validateParams = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.params, {
            abortEarly: false,
        });

        if (error) {
            const errorMessages = error.details.map((detail) => ({
                field: detail.path.join('.'),
                message: detail.message.replace(/"/g, ''),
            }));

            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                error: '⚠️ Invalid URL parameters.',
                details: errorMessages,
            });
        }

        req.params = value;
        next();
    };
};

module.exports = {
    validateBody,
    validateQuery,
    validateParams,
};
