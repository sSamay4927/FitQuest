/**
 * Food Model
 * Individual food items for nutrition tracking
 */

const mongoose = require('mongoose');

const foodSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Food name is required'],
            trim: true,
        },
        brand: {
            type: String,
            trim: true,
        },
        // Nutrition per serving
        calories: {
            type: Number,
            required: true,
            min: 0,
        },
        protein: {
            type: Number,
            default: 0,
            min: 0,
        },
        carbs: {
            type: Number,
            default: 0,
            min: 0,
        },
        fat: {
            type: Number,
            default: 0,
            min: 0,
        },
        fiber: {
            type: Number,
            default: 0,
            min: 0,
        },
        sugar: {
            type: Number,
            default: 0,
            min: 0,
        },
        sodium: {
            type: Number,
            default: 0,
            min: 0,
        },
        // Serving info
        servingSize: {
            type: Number,
            default: 100,
        },
        servingUnit: {
            type: String,
            default: 'g',
            enum: ['g', 'ml', 'oz', 'cup', 'tbsp', 'tsp', 'piece', 'serving'],
        },
        // Categorization
        category: {
            type: String,
            enum: [
                'Protein',
                'Carbs',
                'Vegetables',
                'Fruits',
                'Dairy',
                'Fats',
                'Snacks',
                'Beverages',
                'Other',
            ],
            default: 'Other',
        },
        // Retro theme
        retroPowerUp: {
            type: String,
            default: '🍎',
        },
        statBoost: {
            type: String,
            enum: ['STR', 'DEX', 'END', 'VIT', null],
            default: null,
        },
        // Metadata
        isVerified: {
            type: Boolean,
            default: false,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
        isPublic: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

// Indexes
foodSchema.index({ name: 'text', brand: 'text' });
foodSchema.index({ category: 1 });
foodSchema.index({ calories: 1 });

module.exports = mongoose.model('Food', foodSchema);
