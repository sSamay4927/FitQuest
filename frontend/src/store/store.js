/**
 * Redux Store Configuration
 */

import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';

export const store = configureStore({
    reducer: {
        auth: authReducer,
        // Add more slices here as needed:
        // user: userReducer,
        // workout: workoutReducer,
        // nutrition: nutritionReducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: {
                // Ignore these action types for serialization check
                ignoredActions: ['auth/setCredentials'],
            },
        }),
    devTools: import.meta.env.DEV,
});

export default store;
