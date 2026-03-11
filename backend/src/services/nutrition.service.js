/**
 * Nutrition Service
 * Business logic for nutrition/meal tracking
 */

const Food = require('../models/Food.model');
const MealLog = require('../models/MealLog.model');
const { ApiError } = require('../middleware/error.middleware');

const nutritionService = {
    /**
     * Search foods
     */
    searchFoods: async (query, filters = {}) => {
        const { category, limit = 20 } = filters;
        const searchQuery = { isPublic: true };

        if (query) {
            searchQuery.$text = { $search: query };
        }
        if (category) {
            searchQuery.category = category;
        }

        const foods = await Food.find(searchQuery)
            .select('name brand category calories protein carbs fat servingSize servingUnit retroPowerUp')
            .limit(parseInt(limit))
            .sort({ isVerified: -1, name: 1 });

        return foods;
    },

    /**
     * Get food by ID
     */
    getFoodById: async (foodId) => {
        const food = await Food.findById(foodId);
        if (!food) {
            throw new ApiError(404, 'Food not found!');
        }
        return food;
    },

    /**
     * Create custom food
     */
    createFood: async (userId, foodData) => {
        const food = new Food({
            ...foodData,
            createdBy: userId,
            isVerified: false,
        });
        await food.save();
        return food;
    },

    /**
     * Get or create today's meal log
     */
    getTodayLog: async (userId) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let log = await MealLog.findOne({ user: userId, date: today })
            .populate('meals.foods.food', 'name calories protein carbs fat retroPowerUp');

        if (!log) {
            // Create new log with user's goals
            const User = require('../models/User.model');
            const user = await User.findById(userId).select('nutritionSettings');

            log = new MealLog({
                user: userId,
                date: today,
                meals: [],
                goals: {
                    calories: user?.nutritionSettings?.dailyCalorieTarget || 2000,
                    protein: user?.nutritionSettings?.macroTargets?.protein || 150,
                    carbs: user?.nutritionSettings?.macroTargets?.carbs || 250,
                    fat: user?.nutritionSettings?.macroTargets?.fat || 65,
                },
            });
            await log.save();
        }

        return log;
    },

    /**
     * Get meal log for specific date
     */
    getLogByDate: async (userId, date) => {
        const targetDate = new Date(date);
        targetDate.setHours(0, 0, 0, 0);

        const log = await MealLog.findOne({ user: userId, date: targetDate })
            .populate('meals.foods.food', 'name calories protein carbs fat retroPowerUp');

        return log;
    },

    /**
     * Add food to meal
     */
    addFoodToMeal: async (userId, mealType, foodEntry) => {
        const log = await nutritionService.getTodayLog(userId);

        // Find or create meal
        let meal = log.meals.find((m) => m.type === mealType);
        if (!meal) {
            meal = { type: mealType, foods: [], retroEmoji: getMealEmoji(mealType) };
            log.meals.push(meal);
            meal = log.meals[log.meals.length - 1];
        }

        // Calculate nutrition
        let nutrition;
        if (foodEntry.foodId) {
            const food = await Food.findById(foodEntry.foodId);
            if (!food) throw new ApiError(404, 'Food not found!');

            const multiplier = foodEntry.servings || 1;
            nutrition = {
                food: food._id,
                servings: multiplier,
                calories: Math.round(food.calories * multiplier),
                protein: Math.round(food.protein * multiplier),
                carbs: Math.round(food.carbs * multiplier),
                fat: Math.round(food.fat * multiplier),
            };
        } else {
            // Custom entry
            nutrition = {
                customName: foodEntry.name,
                servings: 1,
                calories: foodEntry.calories || 0,
                protein: foodEntry.protein || 0,
                carbs: foodEntry.carbs || 0,
                fat: foodEntry.fat || 0,
            };
        }

        meal.foods.push(nutrition);
        await log.save();

        return {
            log,
            message: `🍎 +${nutrition.calories} calories logged!`,
            addedFood: nutrition,
        };
    },

    /**
     * Remove food from meal
     */
    removeFoodFromMeal: async (userId, mealType, foodIndex) => {
        const log = await nutritionService.getTodayLog(userId);

        const meal = log.meals.find((m) => m.type === mealType);
        if (!meal || !meal.foods[foodIndex]) {
            throw new ApiError(404, 'Food entry not found!');
        }

        meal.foods.splice(foodIndex, 1);
        await log.save();

        return { log, message: 'Food removed' };
    },

    /**
     * Log water intake
     */
    logWater: async (userId, glasses = 1) => {
        const log = await nutritionService.getTodayLog(userId);
        log.waterIntake.glasses += glasses;
        await log.save();

        const progress = Math.round((log.waterIntake.glasses / log.waterIntake.goal) * 100);
        return {
            glasses: log.waterIntake.glasses,
            goal: log.waterIntake.goal,
            progress,
            message: progress >= 100 ? '💧 Hydration goal complete!' : `💧 ${log.waterIntake.glasses}/${log.waterIntake.goal} glasses`,
        };
    },

    /**
     * Get nutrition stats for period
     */
    getStats: async (userId, period = 'week') => {
        const now = new Date();
        let startDate;

        switch (period) {
            case 'month':
                startDate = new Date(now.setMonth(now.getMonth() - 1));
                break;
            default:
                startDate = new Date(now.setDate(now.getDate() - 7));
        }

        const logs = await MealLog.find({
            user: userId,
            date: { $gte: startDate },
        }).sort('date');

        // Calculate averages
        const totalDays = logs.length || 1;
        const totals = logs.reduce(
            (acc, log) => ({
                calories: acc.calories + log.totals.calories,
                protein: acc.protein + log.totals.protein,
                carbs: acc.carbs + log.totals.carbs,
                fat: acc.fat + log.totals.fat,
            }),
            { calories: 0, protein: 0, carbs: 0, fat: 0 }
        );

        return {
            period,
            daysTracked: logs.length,
            averages: {
                calories: Math.round(totals.calories / totalDays),
                protein: Math.round(totals.protein / totalDays),
                carbs: Math.round(totals.carbs / totalDays),
                fat: Math.round(totals.fat / totalDays),
            },
            daily: logs.map((log) => ({
                date: log.date,
                totals: log.totals,
                progress: log.getProgress(),
            })),
        };
    },

    /**
     * Get food categories
     */
    getCategories: async () => {
        return [
            { name: 'Protein', icon: '🥩', color: 'var(--color-health-red)' },
            { name: 'Carbs', icon: '🍞', color: 'var(--color-xp-yellow)' },
            { name: 'Vegetables', icon: '🥬', color: 'var(--color-stamina-green)' },
            { name: 'Fruits', icon: '🍎', color: 'var(--color-retro-orange)' },
            { name: 'Dairy', icon: '🥛', color: 'var(--color-white)' },
            { name: 'Fats', icon: '🥑', color: 'var(--color-stamina-green-dark)' },
            { name: 'Snacks', icon: '🍪', color: 'var(--color-retro-orange)' },
            { name: 'Beverages', icon: '☕', color: 'var(--color-energy-blue)' },
        ];
    },
};

// Helper
function getMealEmoji(mealType) {
    switch (mealType) {
        case 'Breakfast': return '🌅';
        case 'Lunch': return '🌞';
        case 'Dinner': return '🌙';
        case 'Snack': return '🍿';
        default: return '🍽️';
    }
}

module.exports = nutritionService;
