/**
 * Auth Context
 * Manages user authentication state
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import authService from '../services/authService';
import { setCredentials, logout as logoutAction, selectCurrentUser, selectIsAuthenticated } from '../store/slices/authSlice';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const user = useSelector(selectCurrentUser);
    const isAuthenticated = useSelector(selectIsAuthenticated);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Check for existing token on mount
    useEffect(() => {
        const initializeAuth = async () => {
            const token = localStorage.getItem('accessToken');

            if (token) {
                try {
                    // Verify token by getting current user
                    const userData = await authService.getMe();
                    dispatch(setCredentials({ user: userData.data.user, accessToken: token }));
                } catch (err) {
                    // Token invalid, clear it
                    localStorage.removeItem('accessToken');
                    dispatch(logoutAction());
                }
            }

            setLoading(false);
        };

        initializeAuth();
    }, [dispatch]);

    const login = async (email, password) => {
        setError(null);
        setLoading(true);

        try {
            const response = await authService.login(email, password);
            const { user, accessToken } = response.data;

            localStorage.setItem('accessToken', accessToken);
            dispatch(setCredentials({ user, accessToken }));

            toast.success(response.message || `⚔️ Welcome back, ${user.username}!`);
            navigate('/dashboard');

            return { success: true };
        } catch (err) {
            const details = err.response?.data?.details;
            const errorMessage = details?.length
                ? details.map((d) => d.message).join('. ')
                : err.response?.data?.error || 'Login failed';
            setError(errorMessage);
            toast.error(errorMessage);
            return { success: false, error: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    const register = async (userData) => {
        setError(null);
        setLoading(true);

        try {
            const response = await authService.register(userData);
            const { user, accessToken } = response.data;

            localStorage.setItem('accessToken', accessToken);
            dispatch(setCredentials({ user, accessToken }));

            toast.success(response.message || '🎮 Welcome to FIT QUEST!');
            navigate('/dashboard');

            return { success: true };
        } catch (err) {
            const details = err.response?.data?.details;
            const errorMessage = details?.length
                ? details.map((d) => d.message).join('. ')
                : err.response?.data?.error || 'Registration failed';
            setError(errorMessage);
            toast.error(errorMessage);
            return { success: false, error: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    const logout = async () => {
        try {
            await authService.logout();
        } catch (err) {
            // Ignore logout errors
        } finally {
            localStorage.removeItem('accessToken');
            dispatch(logoutAction());
            toast.success('👋 Quest paused. See you next time!');
            navigate('/');
        }
    };

    const forgotPassword = async (email) => {
        setError(null);
        setLoading(true);

        try {
            const response = await authService.forgotPassword(email);
            toast.success(response.message);
            return { success: true };
        } catch (err) {
            const errorMessage = err.response?.data?.error || 'Failed to send reset email';
            setError(errorMessage);
            toast.error(errorMessage);
            return { success: false, error: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    const value = {
        user,
        isAuthenticated,
        loading,
        error,
        login,
        register,
        logout,
        forgotPassword,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
