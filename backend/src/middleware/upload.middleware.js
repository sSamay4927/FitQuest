/**
 * File Upload Middleware
 * Multer configuration for handling file uploads
 */

const multer = require('multer');
const path = require('path');
const { ApiError } = require('./error.middleware');
const { HTTP_STATUS } = require('../utils/constants');

// Allowed file types
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

// File size limits (in bytes)
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB

// Storage configuration (memory storage for Cloudinary upload)
const storage = multer.memoryStorage();

// File filter function
const fileFilter = (req, file, cb) => {
    const allAllowedTypes = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES];

    if (allAllowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new ApiError(
                `📁 Invalid file type: ${file.mimetype}. Allowed: JPEG, PNG, GIF, WebP, MP4, WebM`,
                HTTP_STATUS.BAD_REQUEST,
                'INVALID_FILE_TYPE'
            ),
            false
        );
    }
};

// Image upload configuration
const uploadImage = multer({
    storage,
    limits: {
        fileSize: MAX_IMAGE_SIZE,
        files: 5,
    },
    fileFilter: (req, file, cb) => {
        if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(
                new ApiError(
                    '📁 Invalid image type. Allowed: JPEG, PNG, GIF, WebP',
                    HTTP_STATUS.BAD_REQUEST,
                    'INVALID_IMAGE_TYPE'
                ),
                false
            );
        }
    },
});

// Video upload configuration
const uploadVideo = multer({
    storage,
    limits: {
        fileSize: MAX_VIDEO_SIZE,
        files: 1,
    },
    fileFilter: (req, file, cb) => {
        if (ALLOWED_VIDEO_TYPES.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(
                new ApiError(
                    '📁 Invalid video type. Allowed: MP4, WebM, MOV',
                    HTTP_STATUS.BAD_REQUEST,
                    'INVALID_VIDEO_TYPE'
                ),
                false
            );
        }
    },
});

// Mixed upload (images and videos)
const uploadMixed = multer({
    storage,
    limits: {
        fileSize: MAX_VIDEO_SIZE,
        files: 5,
    },
    fileFilter,
});

// Export upload middleware functions
module.exports = {
    // Single image upload - returns middleware for given field name
    uploadSingleImage: (fieldName = 'image') => uploadImage.single(fieldName),

    // Multiple images (for progress photos, etc.)
    uploadMultipleImages: (fieldName = 'images', maxCount = 5) => uploadImage.array(fieldName, maxCount),

    // Profile picture upload
    uploadProfilePicture: uploadImage.single('profilePicture'),

    // Single video upload
    uploadSingleVideo: (fieldName = 'video') => uploadVideo.single(fieldName),

    // Mixed content upload (for posts)
    uploadPostMedia: uploadMixed.array('media', 5),

    // Field-specific uploads
    uploadFields: (fields) => uploadMixed.fields(fields),
};

