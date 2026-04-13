/**
 * Active Workout Page
 * Live workout session with exercise tracking
 */

import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { addXP } from '../../store/slices/authSlice';
import { normalizeExerciseName } from '../../utils/poseGeometry';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import ErrorBoundary from '../../components/common/ErrorBoundary/ErrorBoundary';
import toast from 'react-hot-toast';
import './ActiveWorkoutPage.css';

// Lazy load the Exercise Demo Modal
const ExerciseDemoModal = lazy(() =>
    import('../../components/workout/ExerciseDemoModal/ExerciseDemoModal')
);

// Lazy load the Form Analyzer
const FormAnalyzer = lazy(() =>
    import('../../components/workout/FormAnalyzer/FormAnalyzer')
);

const ActiveWorkoutPage = () => {
    const { workoutId } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [workout, setWorkout] = useState(null);
    const [logId, setLogId] = useState(null);
    const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
    const [currentSetIndex, setCurrentSetIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [sessionStarted, setSessionStarted] = useState(false);
    const [timer, setTimer] = useState(0);
    const [isResting, setIsResting] = useState(false);
    const [restTimer, setRestTimer] = useState(0);
    const [comboMultiplier, setComboMultiplier] = useState(1);
    const [totalSets, setTotalSets] = useState(0);
    const [completedExercises, setCompletedExercises] = useState([]);

    // Exercise Demo Modal State
    const [showDemo, setShowDemo] = useState(false);

    // Form Analyzer State
    const [formAnalyzerEnabled, setFormAnalyzerEnabled] = useState(false);
    const [demoExercise, setDemoExercise] = useState(null);

    const openDemo = (exercise) => {
        setDemoExercise(exercise);
        setShowDemo(true);
    };

    const closeDemo = () => {
        setShowDemo(false);
        setDemoExercise(null);
    };

    // Form Analyzer handlers
    const handleRepComplete = useCallback((data) => {
        setSetData((prev) => ({ ...prev, reps: data.repCount }));
        dispatch(addXP({ xp: 5 }));
        if (data.formScore >= 80) {
            toast.success(`✅ Rep ${data.repCount}! Form: ${data.formScore}%`, { duration: 1500, icon: '💪' });
        } else {
            toast(`Rep ${data.repCount} — form needs work (${data.formScore}%)`, { icon: '⚠️', duration: 2000 });
        }
    }, [dispatch]);

    const handleFormWarning = useCallback((msg) => {
        // Throttled in FSM — just show the latest violation
    }, []);


    const [setData, setSetData] = useState({
        reps: 0,
        weight: 0,
    });

    useEffect(() => {
        fetchWorkout();
    }, [workoutId]);

    useEffect(() => {
        let interval;
        if (sessionStarted && !isResting) {
            interval = setInterval(() => setTimer((t) => t + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [sessionStarted, isResting]);

    useEffect(() => {
        let interval;
        if (isResting && restTimer > 0) {
            interval = setInterval(() => {
                setRestTimer((t) => {
                    if (t <= 1) {
                        setIsResting(false);
                        toast('⚔️ Break over! Let\'s go!', { icon: '💪' });
                        return 0;
                    }
                    return t - 1;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isResting, restTimer]);

    const fetchWorkout = async () => {
        try {
            const response = await api.get(`/workouts/${workoutId}`);
            setWorkout(response.data.data.workout);
        } catch (error) {
            toast.error('Failed to load workout');
            navigate('/workouts');
        } finally {
            setLoading(false);
        }
    };

    const startSession = async () => {
        try {
            const response = await api.post('/workout-logs/start', { workoutId });
            setLogId(response.data.data.logId);
            setSessionStarted(true);
            toast.success(response.data.message);
        } catch (error) {
            toast.error('Failed to start workout');
        }
    };

    const logSet = async () => {
        if (!setData.reps) {
            toast.error('Enter reps completed!');
            return;
        }

        try {
            const response = await api.post(`/workout-logs/${logId}/sets`, {
                exerciseIndex: currentExerciseIndex,
                ...setData,
            });

            setTotalSets(response.data.data.totalSets);
            setComboMultiplier(response.data.data.comboMultiplier);

            if (response.data.message.includes('COMBO')) {
                toast.success(response.data.message, { icon: '🔥' });
            }

            const exercise = workout.exercises[currentExerciseIndex];
            if (currentSetIndex + 1 < exercise.sets) {
                setCurrentSetIndex((i) => i + 1);
                startRest(exercise.rest || 60);
            } else {
                await completeExercise();
            }

            setSetData({ reps: 0, weight: 0 });
        } catch (error) {
            toast.error('Failed to log set');
        }
    };

    const completeExercise = async () => {
        try {
            const response = await api.post(`/workout-logs/${logId}/exercises/${currentExerciseIndex}/complete`);
            setCompletedExercises([...completedExercises, currentExerciseIndex]);
            toast.success(response.data.message);

            if (currentExerciseIndex + 1 < workout.exercises.length) {
                setCurrentExerciseIndex((i) => i + 1);
                setCurrentSetIndex(0);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const startRest = (seconds) => {
        setIsResting(true);
        setRestTimer(seconds);
    };

    const skipRest = () => {
        setIsResting(false);
        setRestTimer(0);
    };

    const completeWorkout = async () => {
        try {
            const response = await api.post(`/workout-logs/${logId}/complete`, {
                rating: 5,
                feeling: 'Great',
            });

            toast.success(response.data.message, { duration: 5000 });
            navigate('/dashboard');
        } catch (error) {
            toast.error('Failed to complete workout');
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    if (loading) return <LoadingSpinner fullScreen message="Loading quest..." />;

    const currentExercise = workout?.exercises?.[currentExerciseIndex];
    const exerciseKey = normalizeExerciseName(currentExercise?.exercise?.name);
    const progress = ((completedExercises.length / (workout?.exercises?.length || 1)) * 100) || 0;

    const requiresWeight = (() => {
        const ex = currentExercise?.exercise;
        if (!ex) return true;
        
        if (['cardio', 'yoga', 'stretching'].includes(ex.category)) return false;
        
        if (ex.equipment && ex.equipment.length > 0) {
            const hasWeightEquip = ex.equipment.some(eq => 
                !['none', 'cardio_machine', 'yoga_mat', 'foam_roller'].includes(eq)
            );
            return hasWeightEquip;
        }
        
        return true;
    })();

    if (!loading && !workout) {
        return <div className="text-center p-4">Workout not found</div>;
    }

    return (
        <div className="active-workout">
            <div className="container">
                {!sessionStarted ? (
                    <motion.div
                        className="workout-preview pixel-card"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <h1 className="workout-preview__title">
                            {workout?.retroTheme?.questName || workout?.name}
                        </h1>
                        {workout?.retroTheme?.bossName && (
                            <p className="workout-preview__boss">
                                👹 Boss: {workout.retroTheme.bossName}
                            </p>
                        )}
                        <p className="workout-preview__desc">{workout?.description}</p>

                        <div className="workout-preview__meta">
                            <span>🏋️ {workout?.exercises.length} exercises</span>
                            <span>⏱️ ~{workout?.estimatedDuration} min</span>
                            <span>✨ {workout?.xpReward} XP</span>
                        </div>

                        <div className="workout-preview__exercises">
                            <h3>📜 Quest Log</h3>
                            {workout?.exercises?.map((ex, i) => (
                                <div key={i} className="workout-preview__exercise">
                                    <span>{ex.exercise?.pixelArtRef || '🏋️'}</span>
                                    <span>{ex.exercise?.name}</span>
                                    <span>{ex.sets} x {ex.reps || ex.duration + 's'}</span>
                                </div>
                            ))}
                        </div>

                        <PixelButton variant="success" size="large" fullWidth onClick={startSession}>
                            ⚔️ Start Quest
                        </PixelButton>
                    </motion.div>
                ) : (
                    <div className="workout-session">
                        {/* Header */}
                        <div className="session-header">
                            <div className="session-timer">
                                <span className="session-timer__label">TIME</span>
                                <span className="session-timer__value">{formatTime(timer)}</span>
                            </div>
                            <div className="session-combo">
                                <span className="session-combo__label">COMBO</span>
                                <span className="session-combo__value">x{comboMultiplier.toFixed(1)}</span>
                            </div>
                            <div className="session-progress">
                                <span className="session-progress__label">PROGRESS</span>
                                <div className="session-progress__bar">
                                    <motion.div
                                        className="session-progress__fill"
                                        animate={{ width: `${progress}%` }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Rest Timer */}
                        <AnimatePresence>
                            {isResting && (
                                <motion.div
                                    className="rest-overlay"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                >
                                    <div className="rest-content pixel-card">
                                        <h2>💤 REST</h2>
                                        <div className="rest-timer">{restTimer}s</div>
                                        <p>Catch your breath, warrior!</p>
                                        <PixelButton variant="warning" onClick={skipRest}>
                                            Skip Rest →
                                        </PixelButton>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Current Exercise */}
                        <motion.div
                            className="current-exercise pixel-card"
                            key={currentExerciseIndex}
                            initial={{ opacity: 0, x: 50 }}
                            animate={{ opacity: 1, x: 0 }}
                        >
                            <div className="exercise-header">
                                <span
                                    className="exercise-icon exercise-icon--clickable"
                                    onClick={() => openDemo(currentExercise?.exercise)}
                                    title="View Exercise Demo"
                                >
                                    {currentExercise?.exercise?.pixelArtRef || '🏋️'}
                                </span>
                                <div className="exercise-info">
                                    <h2 className="exercise-name">{currentExercise?.exercise?.name}</h2>
                                    <p className="exercise-target">
                                        {currentExercise?.sets} sets × {currentExercise?.reps || currentExercise?.duration + 's'}
                                    </p>
                                </div>
                                {exerciseKey && (
                                    <button
                                        className={`form-check-btn ${formAnalyzerEnabled ? 'form-check-btn--active' : ''}`}
                                        onClick={() => setFormAnalyzerEnabled(!formAnalyzerEnabled)}
                                        title={formAnalyzerEnabled ? 'Disable Form Check' : 'Enable Form Check'}
                                    >
                                        📸 {formAnalyzerEnabled ? 'Stop' : 'Form Check'}
                                    </button>
                                )}
                            </div>

                            {/* Form Analyzer */}
                            <ErrorBoundary>
                                <Suspense fallback={<LoadingSpinner message="Loading form analyzer..." />}>
                                    <AnimatePresence>
                                        {formAnalyzerEnabled && exerciseKey && (
                                            <FormAnalyzer
                                                exerciseName={currentExercise?.exercise?.name}
                                                onRepComplete={handleRepComplete}
                                                onFormWarning={handleFormWarning}
                                                enabled={formAnalyzerEnabled}
                                            />
                                        )}
                                    </AnimatePresence>
                                </Suspense>
                            </ErrorBoundary>

                            <div className="exercise-sets">
                                {Array.from({ length: currentExercise?.sets || 0 }).map((_, i) => (
                                    <div
                                        key={i}
                                        className={`set-indicator ${i < currentSetIndex ? 'set-indicator--done' : ''} ${i === currentSetIndex ? 'set-indicator--active' : ''}`}
                                    >
                                        {i < currentSetIndex ? '✓' : i + 1}
                                    </div>
                                ))}
                            </div>

                            <div className="set-input">
                                <div className="set-input__group">
                                    <label>{currentExercise?.duration ? 'Duration (s)' : 'Reps'}</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={setData.reps || ''}
                                        onChange={(e) => setSetData({ ...setData, reps: parseInt(e.target.value) || 0 })}
                                        placeholder={currentExercise?.reps || currentExercise?.duration || 10}
                                    />
                                </div>
                                {requiresWeight && (
                                    <div className="set-input__group">
                                        <label>Weight (kg)</label>
                                        <input
                                            type="number"
                                            className="form-input"
                                            value={setData.weight || ''}
                                            onChange={(e) => setSetData({ ...setData, weight: parseFloat(e.target.value) || 0 })}
                                            placeholder="0"
                                        />
                                    </div>
                                )}
                            </div>

                            <PixelButton variant="success" size="large" fullWidth onClick={logSet}>
                                ✓ Log Set {currentSetIndex + 1}
                            </PixelButton>
                        </motion.div>

                        {/* Exercise List */}
                        <div className="exercise-list pixel-card">
                            <h3>📜 Exercises</h3>
                            {workout?.exercises?.map((ex, i) => (
                                <div
                                    key={i}
                                    className={`exercise-item ${completedExercises.includes(i) ? 'exercise-item--done' : ''} ${i === currentExerciseIndex ? 'exercise-item--active' : ''}`}
                                >
                                    <span className="exercise-item__status">
                                        {completedExercises.includes(i) ? '✓' : i === currentExerciseIndex ? '▶' : '○'}
                                    </span>
                                    <span className="exercise-item__name">{ex.exercise?.name}</span>
                                </div>
                            ))}
                        </div>

                        {/* Complete Button */}
                        {completedExercises.length === (workout?.exercises?.length || 0) && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                            >
                                <PixelButton variant="warning" size="large" fullWidth onClick={completeWorkout}>
                                    🏆 Complete Quest
                                </PixelButton>
                            </motion.div>
                        )}
                    </div>
                )}
            </div>

            {/* Exercise Demo Modal */}
            <ErrorBoundary>
                <Suspense fallback={<LoadingSpinner fullScreen message="Loading exercise demo..." />}>
                    {showDemo && (
                        <ExerciseDemoModal
                            isOpen={showDemo}
                            exercise={demoExercise}
                            onClose={closeDemo}
                        />
                    )}
                </Suspense>
            </ErrorBoundary>
        </div>
    );
};

export default ActiveWorkoutPage;
