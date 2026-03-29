/**
 * Auth Service
 * API calls for authentication
 */

import api from './api';

const authService = {
    /**
     * Register a new user
     */
    register: async (userData) => {
        const response = await api.post('/auth/register', userData);
        return response.data;
    },

    /**
     * Login user
     */
    login: async (email, password) => {
        const response = await api.post('/auth/login', { email, password });
        return response.data;
    },

    /**
     * Logout user
     */
    logout: async () => {
        const response = await api.post('/auth/logout');
        return response.data;
    },

    /**
     * Refresh access token
     */
    refreshToken: async () => {
        const response = await api.post('/auth/refresh');
        return response.data;
    },

    /**
     * Request password reset
     */
    forgotPassword: async (email) => {
        const response = await api.post('/auth/forgot-password', { email });
        return response.data;
    },

    /**
     * Reset password with token
     */
    resetPassword: async (token, password, confirmPassword) => {
        const response = await api.post(`/auth/reset-password/${token}`, {
            password,
            confirmPassword,
        });
        return response.data;
    },

    /**
     * Get current user
     */
    getMe: async () => {
        const response = await api.get('/auth/me');
        return response.data;
    },

    /**
     * Change password
     */
    changePassword: async (currentPassword, newPassword) => {
        const response = await api.post('/auth/change-password', {
            currentPassword,
            newPassword,
        });
        return response.data;
    },
};

export default authService;
