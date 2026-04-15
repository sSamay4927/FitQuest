/**
 * Nutrition Page
 * Daily meal and macro tracking
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import HydrationTracker from '../../components/nutrition/HydrationTracker';
import toast from 'react-hot-toast';
import './NutritionPage.css';

const NutritionPage = () => {
    const [log, setLog] = useState(null);
    const [progress, setProgress] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedMeal, setSelectedMeal] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [popularFoods, setPopularFoods] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [editedFood, setEditedFood] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '' });

    const mealTypes = [
        { type: 'Breakfast', icon: '🌅', time: '6:00 - 10:00' },
        { type: 'Lunch', icon: '🌞', time: '11:00 - 14:00' },
        { type: 'Dinner', icon: '🌙', time: '18:00 - 21:00' },
        { type: 'Snack', icon: '🍿', time: 'Anytime' },
    ];

    useEffect(() => {
        fetchTodayLog();
        fetchPopularFoods();
    }, []);

    useEffect(() => {
        const delaySearch = setTimeout(() => {
            if (searchQuery.length >= 2) {
                searchFoodTemplates();
            } else {
                setSearchResults([]);
            }
        }, 300);

        return () => clearTimeout(delaySearch);
    }, [searchQuery]);

    const fetchTodayLog = async () => {
        try {
            const response = await api.get('/nutrition/today');
            setLog(response.data.data.log);
            setProgress(response.data.data.progress);
        } catch (error) {
            console.error('Failed to fetch nutrition log:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchPopularFoods = async () => {
        try {
            const response = await api.get('/food-templates/popular');
            setPopularFoods(response.data.data.foods || []);
        } catch (error) {
            console.error('Failed to fetch popular foods:', error);
        }
    };

    const searchFoodTemplates = async () => {
        setSearching(true);
        try {
            const response = await api.get(`/food-templates/search?q=${searchQuery}`);
            setSearchResults(response.data.data.foods || []);
        } catch (error) {
            console.error('Search failed:', error);
        } finally {
            setSearching(false);
        }
    };

    const selectFoodTemplate = (food) => {
        setSelectedTemplate(food);
        setEditedFood({
            name: food.name,
            calories: Math.round(food.calories),
            protein: Math.round(food.protein),
            carbs: Math.round(food.carbs),
            fat: Math.round(food.fat)
        });
    };

    const addFoodFromTemplate = async (e) => {
        e.preventDefault();
        const data = {
            name: editedFood.name,
            calories: parseInt(editedFood.calories) || 0,
            protein: parseInt(editedFood.protein) || 0,
            carbs: parseInt(editedFood.carbs) || 0,
            fat: parseInt(editedFood.fat) || 0,
        };

        try {
            await api.post(`/nutrition/meals/${selectedMeal}`, data);
            toast.success('Food logged!');
            setSelectedMeal(null);
            setSelectedTemplate(null);
            setSearchQuery('');
            setEditedFood({ name: '', calories: '', protein: '', carbs: '', fat: '' });
            fetchTodayLog();
        } catch (error) {
            toast.error('Failed to add food');
        }
    };

    const addQuickFood = async (e) => {
        e.preventDefault();
        const form = e.target;
        const data = {
            name: form.name.value,
            calories: parseInt(form.calories.value) || 0,
            protein: parseInt(form.protein.value) || 0,
            carbs: parseInt(form.carbs.value) || 0,
            fat: parseInt(form.fat.value) || 0,
        };

        try {
            await api.post(`/nutrition/meals/${selectedMeal}`, data);
            toast.success('Food logged!');
            setSelectedMeal(null);
            fetchTodayLog();
        } catch (error) {
            toast.error('Failed to add food');
        }
    };

    const removeFood = async (mealType, foodIndex) => {
        try {
            await api.delete(`/nutrition/meals/${mealType}/${foodIndex}`);
            toast.success('Food removed');
            fetchTodayLog();
        } catch (error) {
            toast.error('Failed to remove food');
        }
    };

    const logWater = async () => {
        try {
            const response = await api.post('/nutrition/water', { glasses: 1 });
            toast.success(response.data.message);
            fetchTodayLog();
        } catch (error) {
            toast.error('Failed to log water');
        }
    };

    if (loading) return <LoadingSpinner fullScreen message="Loading nutrition..." />;

    const getMealFoods = (mealType) => {
        const meal = log?.meals?.find((m) => m.type === mealType);
        return meal?.foods || [];
    };

    const getMealCalories = (mealType) => {
        return getMealFoods(mealType).reduce((sum, f) => sum + (f.calories || 0), 0);
    };

    return (
        <div className="nutrition-page">
            <div className="container">
                <h1 className="nutrition-title">🍽️ Power-Ups</h1>

                {/* Dashboard Row - Macros + Hydration side by side */}
                <div className="nutrition-dashboard-row">
                    {/* Macro Progress */}
                    <div className="macro-dashboard pixel-card">
                        <div className="macro-main">
                            <div className="calories-ring">
                                <svg viewBox="0 0 100 100" className="calories-svg">
                                    <circle
                                        cx="50"
                                        cy="50"
                                        r="45"
                                        fill="none"
                                        stroke="var(--bg-input)"
                                        strokeWidth="8"
                                    />
                                    <motion.circle
                                        cx="50"
                                        cy="50"
                                        r="45"
                                        fill="none"
                                        stroke="var(--color-xp-yellow)"
                                        strokeWidth="8"
                                        strokeLinecap="square"
                                        strokeDasharray={`${(progress?.calories || 0) * 2.83} 283`}
                                        transform="rotate(-90 50 50)"
                                        initial={{ strokeDasharray: '0 283' }}
                                        animate={{ strokeDasharray: `${Math.min((progress?.calories || 0), 100) * 2.83} 283` }}
                                    />
                                </svg>
                                <div className="calories-text">
                                    <span className="calories-current">{log?.totals?.calories || 0}</span>
                                    <span className="calories-goal">/ {log?.goals?.calories || 2000}</span>
                                    <span className="calories-label">kcal</span>
                                </div>
                            </div>
                        </div>

                        <div className="macro-bars">
                            <MacroBar label="Protein" current={log?.totals?.protein || 0} goal={log?.goals?.protein || 150} color="var(--color-health-red)" emoji="🥩" />
                            <MacroBar label="Carbs" current={log?.totals?.carbs || 0} goal={log?.goals?.carbs || 250} color="var(--color-xp-yellow)" emoji="🍞" />
                            <MacroBar label="Fat" current={log?.totals?.fat || 0} goal={log?.goals?.fat || 65} color="var(--color-special-purple)" emoji="🥑" />
                        </div>
                    </div>

                    {/* Hydration Tracker - Compact */}
                    <HydrationTracker
                        compact={true}
                        onWaterLog={(amount) => {
                            console.log('Logged water:', amount);
                            fetchTodayLog();
                        }}
                    />
                </div>

                {/* Meals */}
                <div className="meals-grid">
                    {mealTypes.map((meal) => (
                        <motion.div
                            key={meal.type}
                            className="meal-card pixel-card"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <div className="meal-header">
                                <span className="meal-icon">{meal.icon}</span>
                                <div className="meal-info">
                                    <h3 className="meal-name">{meal.type}</h3>
                                    <span className="meal-time">{meal.time}</span>
                                </div>
                                <span className="meal-calories">{getMealCalories(meal.type)} kcal</span>
                            </div>

                            <div className="meal-foods">
                                {getMealFoods(meal.type).map((food, i) => (
                                    <div key={i} className="food-item">
                                        <span className="food-name">{food.food?.name || food.customName}</span>
                                        <span className="food-cals">{food.calories} kcal</span>
                                        <button className="food-remove" onClick={() => removeFood(meal.type, i)}>×</button>
                                    </div>
                                ))}
                                {getMealFoods(meal.type).length === 0 && (
                                    <p className="meal-empty">No foods logged</p>
                                )}
                            </div>

                            <PixelButton
                                variant="ghost"
                                size="small"
                                fullWidth
                                onClick={() => setSelectedMeal(meal.type)}
                            >
                                + Add Food
                            </PixelButton>
                        </motion.div>
                    ))}
                </div>

                {/* Add Food Modal */}
                <AnimatePresence>
                    {selectedMeal && (
                        <motion.div
                            className="modal-overlay"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => { setSelectedMeal(null); setSelectedTemplate(null); }}
                        >
                            <motion.div
                                className="modal-content pixel-card"
                                initial={{ scale: 0.9 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0.9 }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <h2 className="modal-title">Add to {selectedMeal}</h2>

                                {/* If a template is selected, show edit form */}
                                {selectedTemplate ? (
                                    <div className="template-edit">
                                        <h4 className="template-edit__title">📝 Edit & Add</h4>
                                        <form className="quick-form" onSubmit={addFoodFromTemplate}>
                                            <input
                                                value={editedFood.name}
                                                onChange={(e) => setEditedFood({ ...editedFood, name: e.target.value })}
                                                placeholder="Food name"
                                                className="form-input"
                                                required
                                            />
                                            <div className="quick-form__row">
                                                <div className="form-field">
                                                    <label className="form-label">Calories</label>
                                                    <input
                                                        value={editedFood.calories}
                                                        onChange={(e) => setEditedFood({ ...editedFood, calories: e.target.value })}
                                                        type="number"
                                                        className="form-input"
                                                    />
                                                </div>
                                                <div className="form-field">
                                                    <label className="form-label">Protein (g)</label>
                                                    <input
                                                        value={editedFood.protein}
                                                        onChange={(e) => setEditedFood({ ...editedFood, protein: e.target.value })}
                                                        type="number"
                                                        className="form-input"
                                                    />
                                                </div>
                                            </div>
                                            <div className="quick-form__row">
                                                <div className="form-field">
                                                    <label className="form-label">Carbs (g)</label>
                                                    <input
                                                        value={editedFood.carbs}
                                                        onChange={(e) => setEditedFood({ ...editedFood, carbs: e.target.value })}
                                                        type="number"
                                                        className="form-input"
                                                    />
                                                </div>
                                                <div className="form-field">
                                                    <label className="form-label">Fat (g)</label>
                                                    <input
                                                        value={editedFood.fat}
                                                        onChange={(e) => setEditedFood({ ...editedFood, fat: e.target.value })}
                                                        type="number"
                                                        className="form-input"
                                                    />
                                                </div>
                                            </div>
                                            <div className="template-edit__actions">
                                                <PixelButton type="submit" variant="success" fullWidth>
                                                    ✓ Add Food
                                                </PixelButton>
                                                <PixelButton
                                                    type="button"
                                                    variant="ghost"
                                                    onClick={() => setSelectedTemplate(null)}
                                                    fullWidth
                                                >
                                                    ← Back to Search
                                                </PixelButton>
                                            </div>
                                        </form>
                                    </div>
                                ) : (
                                    <>
                                        {/* Search Box */}
                                        <div className="search-box">
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder="🔍 Search foods (e.g., Chicken, Rice, Paneer...)"
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                autoFocus
                                            />
                                        </div>

                                        {searching && <p className="search-status">Searching...</p>}

                                        {/* Search Results */}
                                        {searchResults.length > 0 && (
                                            <div className="search-results">
                                                <h4 className="search-results__title">Search Results</h4>
                                                {searchResults.map((food) => (
                                                    <div
                                                        key={food.id}
                                                        className="search-result"
                                                        onClick={() => selectFoodTemplate(food)}
                                                    >
                                                        <span className="search-result__icon">🍽️</span>
                                                        <div className="search-result__info">
                                                            <span className="search-result__name">{food.name}</span>
                                                            <span className="search-result__brand">{food.cuisine}</span>
                                                        </div>
                                                        <span className="search-result__cals">{Math.round(food.calories)} kcal</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* Popular Foods - Show when no search query */}
                                        {!searchQuery && popularFoods.length > 0 && (
                                            <div className="popular-foods">
                                                <h4 className="popular-foods__title">⚡ Quick Select</h4>
                                                <div className="popular-foods__grid">
                                                    {popularFoods.map((food) => (
                                                        <div
                                                            key={food.id}
                                                            className="popular-food-chip"
                                                            onClick={() => selectFoodTemplate(food)}
                                                        >
                                                            {food.name.split(' ')[0]}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Manual Quick Add */}
                                        <div className="quick-add">
                                            <h4>✏️ Manual Entry</h4>
                                            <form className="quick-form" onSubmit={addQuickFood}>
                                                <input name="name" placeholder="Food name" className="form-input" required />
                                                <div className="quick-form__row">
                                                    <input name="calories" placeholder="Calories" type="number" className="form-input" />
                                                    <input name="protein" placeholder="Protein (g)" type="number" className="form-input" />
                                                </div>
                                                <div className="quick-form__row">
                                                    <input name="carbs" placeholder="Carbs (g)" type="number" className="form-input" />
                                                    <input name="fat" placeholder="Fat (g)" type="number" className="form-input" />
                                                </div>
                                                <PixelButton type="submit" variant="success" fullWidth>
                                                    Add Food
                                                </PixelButton>
                                            </form>
                                        </div>
                                    </>
                                )}

                                <PixelButton variant="ghost" onClick={() => { setSelectedMeal(null); setSelectedTemplate(null); }}>
                                    Cancel
                                </PixelButton>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

// Macro Progress Bar Component
const MacroBar = ({ label, current, goal, color, emoji }) => {
    const percent = Math.min((current / goal) * 100, 100);

    return (
        <div className="macro-bar">
            <div className="macro-bar__header">
                <span>{emoji} {label}</span>
                <span>{current}g / {goal}g</span>
            </div>
            <div className="macro-bar__track">
                <motion.div
                    className="macro-bar__fill"
                    style={{ backgroundColor: color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${percent}%` }}
                />
            </div>
        </div>
    );
};

export default NutritionPage;
