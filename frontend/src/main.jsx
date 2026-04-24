/**
 * React Entry Point
 * Main.jsx - Application bootstrap
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import App from './App';
import { store } from './store/store';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';

// Import global styles
import './assets/styles/global.css';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <Provider store={store}>
            <BrowserRouter>
                <ThemeProvider>
                    <AuthProvider>
                        <App />
                        <Toaster
                            position="top-right"
                            toastOptions={{
                                duration: 4000,
                                style: {
                                    background: 'var(--bg-card)',
                                    color: 'var(--text-primary)',
                                    border: '4px solid var(--border-color)',
                                    fontFamily: 'var(--font-retro)',
                                    fontSize: '18px',
                                },
                                success: {
                                    iconTheme: {
                                        primary: 'var(--color-stamina-green)',
                                        secondary: 'var(--color-black)',
                                    },
                                },
                                error: {
                                    iconTheme: {
                                        primary: 'var(--color-health-red)',
                                        secondary: 'var(--color-black)',
                                    },
                                },
                            }}
                        />
                    </AuthProvider>
                </ThemeProvider>
            </BrowserRouter>
        </Provider>
    </React.StrictMode>
);
