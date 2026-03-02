/**
 * Cloudinary Configuration
 * For image and video uploads
 */

const cloudinary = require('cloudinary').v2;

const configureCloudinary = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    return cloudinary;
};

/**
 * Upload an image to Cloudinary
 * @param {string} filePath - Path to the file to upload
 * @param {Object} options - Upload options
 * @returns {Promise<Object>} Cloudinary upload result
 */
const uploadImage = async (filePath, options = {}) => {
    const defaultOptions = {
        folder: 'fitpro360',
        resource_type: 'image',
        transformation: [
            { width: 800, height: 800, crop: 'limit' },
            { quality: 'auto' },
            { fetch_format: 'auto' },
        ],
    };

    return cloudinary.uploader.upload(filePath, { ...defaultOptions, ...options });
};

/**
 * Delete an image from Cloudinary
 * @param {string} publicId - The public ID of the image to delete
 * @returns {Promise<Object>} Cloudinary deletion result
 */
const deleteImage = async (publicId) => {
    return cloudinary.uploader.destroy(publicId);
};

module.exports = {
    configureCloudinary,
    uploadImage,
    deleteImage,
    cloudinary,
};
