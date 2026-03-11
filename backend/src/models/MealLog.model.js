/**
 * Meal Log Model
 * Daily food tracking
 */

const mongoose = require('mongoose');

const mealLogSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        date: {
            type: Date,
            required: true,
            default: () => new Date().setHours(0, 0, 0, 0),
        },
        meals: [
            {
                type: {
                    type: String,
                    enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'],
                    required: true,
                },
                time: {
                    type: Date,
                    default: Date.now,
                },
                foods: [
                    {
                        food: {
                            type: mongoose.Schema.Types.ObjectId,
                            ref: 'Food',
                        },
                        // Custom entry if no food reference
                        customName: String,
                        customCalories: Number,
                        customProtein: Number,
                        customCarbs: Number,
                        customFat: Number,
                        // Serving info
                        servings: {
                            type: Number,
                            default: 1,
                            min: 0.1,
                        },
                        // Calculated nutrition for this entry
                        calories: Number,
                        protein: Number,
                        carbs: Number,
                        fat: Number,
                    },
                ],
                // Retro theme
                retroEmoji: {
                    type: String,
                    default: '🍽️',
                },
            },
        ],
        // Daily totals (calculated)
        totals: {
            calories: { type: Number, default: 0 },
            protein: { type: Number, default: 0 },
            carbs: { type: Number, default: 0 },
            fat: { type: Number, default: 0 },
            fiber: { type: Number, default: 0 },
        },
        // Daily goals
        goals: {
            calories: { type: Number, default: 2000 },
            protein: { type: Number, default: 150 },
            carbs: { type: Number, default: 250 },
            fat: { type: Number, default: 65 },
        },
        // XP for nutrition tracking
        xpEarned: {
            type: Number,
            default: 0,
        },
        // Water intake
        waterIntake: {
            glasses: { type: Number, default: 0 },
            goal: { type: Number, default: 8 },
        },
        // Notes
        notes: String,
    },
    { timestamps: true }
);

// Indexes
mealLogSchema.index({ user: 1, date: 1 }, { unique: true });

// Calculate totals before saving
mealLogSchema.pre('save', function (next) {
    let totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

    this.meals.forEach((meal) => {
        meal.foods.forEach((entry) => {
            totals.calories += entry.calories || 0;
            totals.protein += entry.protein || 0;
            totals.carbs += entry.carbs || 0;
            totals.fat += entry.fat || 0;
        });
    });

    this.totals = totals;

    // Award XP for logging meals
    const mealsLogged = this.meals.filter((m) => m.foods.length > 0).length;
    this.xpEarned = mealsLogged * 10;

    // Bonus XP for hitting goals
    if (totals.calories >= this.goals.calories * 0.9 && totals.calories <= this.goals.calories * 1.1) {
        this.xpEarned += 20; // Within 10% of calorie goal
    }
    if (totals.protein >= this.goals.protein) {
        this.xpEarned += 15; // Hit protein goal
    }

    next();
});

// Methods
mealLogSchema.methods.getProgress = function () {
    return {
        calories: Math.round((this.totals.calories / this.goals.calories) * 100),
        protein: Math.round((this.totals.protein / this.goals.protein) * 100),
        carbs: Math.round((this.totals.carbs / this.goals.carbs) * 100),
        fat: Math.round((this.totals.fat / this.goals.fat) * 100),
        water: Math.round((this.waterIntake.glasses / this.waterIntake.goal) * 100),
    };
};

module.exports = mongoose.model('MealLog', mealLogSchema);
