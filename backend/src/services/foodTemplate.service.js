/**
 * Food Templates Service
 * Loads and serves prebuilt food templates from CSV
 */

const fs = require('fs');
const path = require('path');

class FoodTemplateService {
    constructor() {
        this.foods = [];
        this.loadFoods();
    }

    loadFoods() {
        try {
            const csvPath = path.join(__dirname, '../data/foods.csv');
            const csvContent = fs.readFileSync(csvPath, 'utf-8');
            const lines = csvContent.split('\n');

            // Skip header
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;

                // Parse CSV line (handle quoted fields)
                const parsed = this.parseCSVLine(line);
                if (parsed.length >= 6) {
                    this.foods.push({
                        id: i,
                        name: parsed[0],
                        cuisine: parsed[1],
                        calories: parseFloat(parsed[2]) || 0,
                        protein: parseFloat(parsed[3]) || 0,
                        carbs: parseFloat(parsed[4]) || 0,
                        fat: parseFloat(parsed[5]) || 0
                    });
                }
            }

            // Remove duplicates by name
            const uniqueMap = new Map();
            this.foods.forEach(food => {
                if (!uniqueMap.has(food.name)) {
                    uniqueMap.set(food.name, food);
                }
            });
            this.foods = Array.from(uniqueMap.values());

            console.log(`✅ Loaded ${this.foods.length} unique food templates`);
        } catch (error) {
            console.error('Failed to load food templates:', error);
            this.foods = [];
        }
    }

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        result.push(current.trim());

        return result;
    }

    // Search foods by name
    searchFoods(query, limit = 20) {
        if (!query || query.length < 2) {
            return [];
        }

        const lowerQuery = query.toLowerCase();
        return this.foods
            .filter(food => food.name.toLowerCase().includes(lowerQuery))
            .slice(0, limit);
    }

    // Get all unique food categories (base names without cooking method/size)
    getCategories() {
        const categories = new Set();
        this.foods.forEach(food => {
            // Extract base name (e.g., "Paneer" from "Paneer (roasted, medium)")
            const match = food.name.match(/^([^(]+)/);
            if (match) {
                categories.add(match[1].trim());
            }
        });
        return Array.from(categories).sort();
    }

    // Get foods by cuisine
    getFoodsByCuisine(cuisine) {
        return this.foods.filter(food =>
            food.cuisine.toLowerCase() === cuisine.toLowerCase()
        );
    }

    // Get all available cuisines
    getCuisines() {
        const cuisines = new Set();
        this.foods.forEach(food => cuisines.add(food.cuisine));
        return Array.from(cuisines).sort();
    }

    // Get a subset of popular/common foods for quick selection
    getPopularFoods(limit = 30) {
        const popularNames = [
            'Rice', 'Roti', 'Dal', 'Paneer', 'Chicken curry',
            'Biryani', 'Bread', 'Pasta', 'Pizza', 'Burger',
            'Cheese', 'Roast chicken'
        ];

        const popular = [];
        popularNames.forEach(name => {
            const food = this.foods.find(f =>
                f.name.toLowerCase().includes(name.toLowerCase()) &&
                f.name.includes('medium')
            );
            if (food) popular.push(food);
        });

        return popular.slice(0, limit);
    }

    // Get all foods (paginated)
    getAllFoods(page = 1, limit = 50) {
        const start = (page - 1) * limit;
        return {
            foods: this.foods.slice(start, start + limit),
            total: this.foods.length,
            page,
            totalPages: Math.ceil(this.foods.length / limit)
        };
    }
}

// Singleton instance
const foodTemplateService = new FoodTemplateService();

module.exports = foodTemplateService;
