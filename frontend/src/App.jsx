/**
 * App Component
 * Root component with routing and real-time features
 */

import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { initSocket, disconnectSocket } from './services/socket';

import Navbar from './components/common/Navbar/Navbar';
import Footer from './components/common/Footer/Footer';
import LoadingSpinner from './components/common/LoadingSpinner/LoadingSpinner';

// Lazy load pages
const LandingPage = lazy(() => import('./pages/LandingPage/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage/DashboardPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage/ProfilePage'));
const WorkoutsPage = lazy(() => import('./pages/WorkoutsPage/WorkoutsPage'));
const ActiveWorkoutPage = lazy(() => import('./pages/ActiveWorkoutPage/ActiveWorkoutPage'));
const ProgressPage = lazy(() => import('./pages/ProgressPage/ProgressPage'));
const NutritionPage = lazy(() => import('./pages/NutritionPage/NutritionPage'));
const CommunityPage = lazy(() => import('./pages/CommunityPage/CommunityPage'));
const PricingPage = lazy(() => import('./pages/PricingPage/PricingPage'));
const ChallengesPage = lazy(() => import('./pages/ChallengesPage/ChallengesPage'));
const LeaguesPage = lazy(() => import('./pages/LeaguesPage/LeaguesPage'));

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return <LoadingSpinner fullScreen message="Checking authentication..." />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return children;
};

function App() {
    const { isAuthenticated, user } = useAuth();

    // Initialize socket connection when authenticated
    useEffect(() => {
        if (isAuthenticated) {
            const token = localStorage.getItem('accessToken');
            if (token) {
                initSocket(token);
            }
        } else {
            disconnectSocket();
        }

        return () => disconnectSocket();
    }, [isAuthenticated]);

    return (
        <div className="app">
            <Navbar />
            <main className="main-content">
                <Suspense fallback={<LoadingSpinner fullScreen message="Loading..." />}>
                    <Routes>
                        {/* Public Routes */}
                        <Route
                            path="/"
                            element={
                                isAuthenticated ? (
                                    <Navigate to="/dashboard" replace />
                                ) : (
                                    <LandingPage />
                                )
                            }
                        />
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route path="/pricing" element={<PricingPage />} />

                        {/* Protected Routes */}
                        <Route
                            path="/dashboard"
                            element={
                                <ProtectedRoute>
                                    <DashboardPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/profile"
                            element={
                                <ProtectedRoute>
                                    <ProfilePage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/workouts"
                            element={
                                <ProtectedRoute>
                                    <WorkoutsPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/workouts/:workoutId"
                            element={
                                <ProtectedRoute>
                                    <ActiveWorkoutPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/progress"
                            element={
                                <ProtectedRoute>
                                    <ProgressPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/nutrition"
                            element={
                                <ProtectedRoute>
                                    <NutritionPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/community"
                            element={
                                <ProtectedRoute>
                                    <CommunityPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/challenges"
                            element={
                                <ProtectedRoute>
                                    <ChallengesPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/leagues"
                            element={
                                <ProtectedRoute>
                                    <LeaguesPage />
                                </ProtectedRoute>
                            }
                        />

                        {/* Fallback */}
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </Suspense>
            </main>
            <Footer />
        </div>
    );
}

export default App;
