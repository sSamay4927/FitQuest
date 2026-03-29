/**
 * Auth Slice
 * Redux state management for authentication
 */

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    loading: false,
    error: null,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setCredentials: (state, action) => {
            const { user, accessToken } = action.payload;
            state.user = user;
            state.accessToken = accessToken;
            state.isAuthenticated = true;
            state.error = null;
        },
        logout: (state) => {
            state.user = null;
            state.accessToken = null;
            state.isAuthenticated = false;
            state.error = null;
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        },
        setError: (state, action) => {
            state.error = action.payload;
            state.loading = false;
        },
        updateUser: (state, action) => {
            if (state.user) {
                state.user = { ...state.user, ...action.payload };
            }
        },
        updateRetroProfile: (state, action) => {
            if (state.user) {
                state.user.retroProfile = {
                    ...state.user.retroProfile,
                    ...action.payload,
                };
            }
        },
        addXP: (state, action) => {
            if (state.user?.retroProfile) {
                const { xp, levelUp } = action.payload;
                state.user.retroProfile.xp += xp;
                state.user.retroProfile.totalXPEarned += xp;

                if (levelUp) {
                    state.user.retroProfile.level = levelUp.level;
                    state.user.retroProfile.xpToNextLevel = levelUp.xpToNextLevel;
                }
            }
        },
        updateStreak: (state, action) => {
            if (state.user) {
                state.user.currentStreak = action.payload.currentStreak;
                if (action.payload.longestStreak) {
                    state.user.longestStreak = action.payload.longestStreak;
                }
            }
        },
        addBadge: (state, action) => {
            if (state.user) {
                state.user.badges = [...(state.user.badges || []), action.payload];
            }
        },
    },
});

export const {
    setCredentials,
    logout,
    setLoading,
    setError,
    updateUser,
    updateRetroProfile,
    addXP,
    updateStreak,
    addBadge,
} = authSlice.actions;

// Selectors
export const selectCurrentUser = (state) => state.auth.user;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectAuthLoading = (state) => state.auth.loading;
export const selectAuthError = (state) => state.auth.error;
export const selectRetroProfile = (state) => state.auth.user?.retroProfile;
export const selectUserLevel = (state) => state.auth.user?.retroProfile?.level || 1;
export const selectUserXP = (state) => state.auth.user?.retroProfile?.xp || 0;
export const selectCurrentStreak = (state) => state.auth.user?.currentStreak || 0;

export default authSlice.reducer;
