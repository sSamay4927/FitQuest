/**
 * Food Seed Data
 * Common foods for nutrition tracking
 */

const foods = [
    // Proteins
    { name: 'Chicken Breast', category: 'Protein', calories: 165, protein: 31, carbs: 0, fat: 3.6, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍗', statBoost: 'STR' },
    { name: 'Salmon', category: 'Protein', calories: 208, protein: 20, carbs: 0, fat: 13, servingSize: 100, servingUnit: 'g', retroPowerUp: '🐟', statBoost: 'VIT' },
    { name: 'Eggs', category: 'Protein', calories: 155, protein: 13, carbs: 1.1, fat: 11, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥚', statBoost: 'STR' },
    { name: 'Greek Yogurt', category: 'Dairy', calories: 100, protein: 17, carbs: 6, fat: 0.7, servingSize: 170, servingUnit: 'g', retroPowerUp: '🥛', statBoost: 'VIT' },
    { name: 'Beef Steak', category: 'Protein', calories: 271, protein: 26, carbs: 0, fat: 18, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥩', statBoost: 'STR' },
    { name: 'Tuna', category: 'Protein', calories: 132, protein: 28, carbs: 0, fat: 1, servingSize: 100, servingUnit: 'g', retroPowerUp: '🐟', statBoost: 'DEX' },
    { name: 'Tofu', category: 'Protein', calories: 76, protein: 8, carbs: 1.9, fat: 4.8, servingSize: 100, servingUnit: 'g', retroPowerUp: '🧈', statBoost: 'VIT' },

    // Carbs
    { name: 'Brown Rice', category: 'Carbs', calories: 112, protein: 2.6, carbs: 24, fat: 0.9, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍚', statBoost: 'END' },
    { name: 'Oatmeal', category: 'Carbs', calories: 68, protein: 2.4, carbs: 12, fat: 1.4, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥣', statBoost: 'END' },
    { name: 'Sweet Potato', category: 'Carbs', calories: 86, protein: 1.6, carbs: 20, fat: 0.1, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍠', statBoost: 'END' },
    { name: 'Whole Wheat Bread', category: 'Carbs', calories: 247, protein: 13, carbs: 41, fat: 3.4, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍞', statBoost: 'END' },
    { name: 'Quinoa', category: 'Carbs', calories: 120, protein: 4.4, carbs: 21, fat: 1.9, servingSize: 100, servingUnit: 'g', retroPowerUp: '🌾', statBoost: 'VIT' },
    { name: 'Pasta', category: 'Carbs', calories: 131, protein: 5, carbs: 25, fat: 1.1, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍝', statBoost: 'END' },

    // Vegetables
    { name: 'Broccoli', category: 'Vegetables', calories: 34, protein: 2.8, carbs: 7, fat: 0.4, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥦', statBoost: 'VIT' },
    { name: 'Spinach', category: 'Vegetables', calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥬', statBoost: 'STR' },
    { name: 'Carrots', category: 'Vegetables', calories: 41, protein: 0.9, carbs: 10, fat: 0.2, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥕', statBoost: 'DEX' },
    { name: 'Bell Peppers', category: 'Vegetables', calories: 31, protein: 1, carbs: 6, fat: 0.3, servingSize: 100, servingUnit: 'g', retroPowerUp: '🫑', statBoost: 'VIT' },
    { name: 'Tomatoes', category: 'Vegetables', calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍅', statBoost: 'VIT' },

    // Fruits
    { name: 'Banana', category: 'Fruits', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍌', statBoost: 'END' },
    { name: 'Apple', category: 'Fruits', calories: 52, protein: 0.3, carbs: 14, fat: 0.2, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍎', statBoost: 'VIT' },
    { name: 'Orange', category: 'Fruits', calories: 47, protein: 0.9, carbs: 12, fat: 0.1, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍊', statBoost: 'VIT' },
    { name: 'Blueberries', category: 'Fruits', calories: 57, protein: 0.7, carbs: 14, fat: 0.3, servingSize: 100, servingUnit: 'g', retroPowerUp: '🫐', statBoost: 'DEX' },
    { name: 'Strawberries', category: 'Fruits', calories: 32, protein: 0.7, carbs: 7.7, fat: 0.3, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍓', statBoost: 'VIT' },

    // Fats
    { name: 'Avocado', category: 'Fats', calories: 160, protein: 2, carbs: 9, fat: 15, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥑', statBoost: 'VIT' },
    { name: 'Almonds', category: 'Fats', calories: 579, protein: 21, carbs: 22, fat: 50, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥜', statBoost: 'STR' },
    { name: 'Olive Oil', category: 'Fats', calories: 884, protein: 0, carbs: 0, fat: 100, servingSize: 100, servingUnit: 'ml', retroPowerUp: '🫒', statBoost: 'VIT' },
    { name: 'Peanut Butter', category: 'Fats', calories: 588, protein: 25, carbs: 20, fat: 50, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥜', statBoost: 'STR' },

    // Dairy
    { name: 'Milk', category: 'Dairy', calories: 42, protein: 3.4, carbs: 5, fat: 1, servingSize: 100, servingUnit: 'ml', retroPowerUp: '🥛', statBoost: 'VIT' },
    { name: 'Cheese', category: 'Dairy', calories: 402, protein: 25, carbs: 1.3, fat: 33, servingSize: 100, servingUnit: 'g', retroPowerUp: '🧀', statBoost: 'STR' },
    { name: 'Cottage Cheese', category: 'Dairy', calories: 98, protein: 11, carbs: 3.4, fat: 4.3, servingSize: 100, servingUnit: 'g', retroPowerUp: '🥛', statBoost: 'STR' },

    // Beverages
    { name: 'Coffee (black)', category: 'Beverages', calories: 2, protein: 0.3, carbs: 0, fat: 0, servingSize: 240, servingUnit: 'ml', retroPowerUp: '☕', statBoost: 'DEX' },
    { name: 'Green Tea', category: 'Beverages', calories: 2, protein: 0, carbs: 0, fat: 0, servingSize: 240, servingUnit: 'ml', retroPowerUp: '🍵', statBoost: 'VIT' },
    { name: 'Protein Shake', category: 'Beverages', calories: 120, protein: 25, carbs: 3, fat: 1, servingSize: 300, servingUnit: 'ml', retroPowerUp: '🥤', statBoost: 'STR' },

    // Snacks
    { name: 'Protein Bar', category: 'Snacks', calories: 200, protein: 20, carbs: 22, fat: 7, servingSize: 60, servingUnit: 'g', retroPowerUp: '🍫', statBoost: 'STR' },
    { name: 'Rice Cakes', category: 'Snacks', calories: 35, protein: 0.7, carbs: 7.3, fat: 0.3, servingSize: 9, servingUnit: 'g', retroPowerUp: '🍘', statBoost: 'END' },
    { name: 'Dark Chocolate', category: 'Snacks', calories: 546, protein: 5, carbs: 60, fat: 31, servingSize: 100, servingUnit: 'g', retroPowerUp: '🍫', statBoost: 'DEX' },
];

module.exports = foods;
