/**
 * FormAnalyzer Component
 * Real-time biomechanical form correction using MediaPipe PoseLandmarker.
 * Wraps webcam, PoseOverlay, and FSM logic into a toggleable overlay.
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import usePoseAnalysis from '../../../hooks/usePoseAnalysis';
import PoseOverlay from '../PoseOverlay/PoseOverlay';
import { getJointAngles, checkVisibility, getExerciseConfig, normalizeExerciseName } from '../../../utils/poseGeometry';
import { ExerciseFSM, FORM_STATUS } from '../../../utils/exerciseFSM';
import './FormAnalyzer.css';

// Success chime — short retro beep via Web Audio API
const playSuccessSound = () => {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = 'square'; // retro sound
        osc.frequency.setValueAtTime(880, ctx.currentTime);        // A5
        osc.frequency.setValueAtTime(1108.73, ctx.currentTime + 0.08); // C#6
        osc.frequency.setValueAtTime(1318.51, ctx.currentTime + 0.16); // E6

        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.3);
    } catch {
        // Audio not available — silent fallback
    }
};

const VIDEO_WIDTH = 640;
const VIDEO_HEIGHT = 480;

const FormAnalyzer = ({ exerciseName, onRepComplete, onFormWarning, enabled = true }) => {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const fsmRef = useRef(null);

    const { landmarks, isReady, isProcessing, error, startAnalysis, stopAnalysis } = usePoseAnalysis();

    const [cameraReady, setCameraReady] = useState(false);
    const [formResult, setFormResult] = useState(null);
    const [outOfFrame, setOutOfFrame] = useState(false);
    const [cameraError, setCameraError] = useState(null);

    // Normalize exercise name to FSM key
    const exerciseKey = normalizeExerciseName(exerciseName);
    const isSupported = exerciseKey && ExerciseFSM.isSupported(exerciseKey);

    // ── Initialize FSM ─────────────────────────────────────────────────────
    useEffect(() => {
        if (isSupported) {
            fsmRef.current = new ExerciseFSM(exerciseKey);
        }
        return () => {
            fsmRef.current = null;
        };
    }, [exerciseKey, isSupported]);

    // ── Start Camera ───────────────────────────────────────────────────────
    const startCamera = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'user',
                    width: { ideal: VIDEO_WIDTH },
                    height: { ideal: VIDEO_HEIGHT },
                },
                audio: false,
            });

            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.onloadeddata = () => {
                    setCameraReady(true);
                    startAnalysis(videoRef.current);
                };
            }
        } catch (err) {
            console.error('Camera access denied:', err);
            setCameraError(
                err.name === 'NotAllowedError'
                    ? 'Camera permission denied. Please allow camera access.'
                    : 'Could not access camera. Make sure no other app is using it.'
            );
        }
    }, [startAnalysis]);

    // ── Stop Camera ────────────────────────────────────────────────────────
    const stopCamera = useCallback(() => {
        stopAnalysis();
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setCameraReady(false);
        setFormResult(null);
        setOutOfFrame(false);
    }, [stopAnalysis]);

    // ── Auto-start/stop on enable toggle ───────────────────────────────────
    useEffect(() => {
        if (enabled && isSupported) {
            startCamera();
        }
        return () => {
            stopCamera();
        };
    }, [enabled, isSupported]);

    // ── Process landmarks through FSM ──────────────────────────────────────
    useEffect(() => {
        if (!landmarks || !fsmRef.current || !isSupported) return;

        // Check visibility
        const config = getExerciseConfig(exerciseKey);
        if (!config) return;

        const visible = checkVisibility(landmarks, config.requiredLandmarks, 0.5);

        if (!visible) {
            setOutOfFrame(true);
            setFormResult((prev) => prev ? { ...prev, formStatus: FORM_STATUS.OUT_OF_FRAME } : null);
            return;
        }

        setOutOfFrame(false);

        // Calculate joint angles
        const jointAngles = getJointAngles(landmarks, exerciseKey);
        if (!jointAngles) return;

        // Update FSM
        const result = fsmRef.current.update(jointAngles, landmarks);
        setFormResult(result);

        // Handle rep completion
        if (result.repCompleted) {
            playSuccessSound();
            onRepComplete?.({
                repCount: result.repCount,
                formScore: result.formScore,
                violations: result.violations,
            });
        }

        // Handle form warnings
        if (result.violations.length > 0) {
            onFormWarning?.(result.violations[0]);
        }
    }, [landmarks, exerciseKey, isSupported, onRepComplete, onFormWarning]);

    // ── Render ──────────────────────────────────────────────────────────────

    if (!isSupported) {
        return (
            <div className="form-analyzer form-analyzer--unsupported">
                <div className="form-analyzer__badge">
                    <span>🤖</span>
                    <span>Form analysis not available for this exercise</span>
                </div>
            </div>
        );
    }

    if (cameraError) {
        return (
            <div className="form-analyzer form-analyzer--error">
                <div className="form-analyzer__badge form-analyzer__badge--error">
                    <span>📸</span>
                    <span>{cameraError}</span>
                </div>
            </div>
        );
    }

    const formStatus = formResult?.formStatus || FORM_STATUS.CORRECT;

    return (
        <motion.div
            className="form-analyzer"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
        >
            {/* Camera + Overlay Container */}
            <div className="form-analyzer__viewport">
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="form-analyzer__video"
                />

                {cameraReady && landmarks && (
                    <PoseOverlay
                        landmarks={landmarks}
                        formStatus={formStatus}
                        width={VIDEO_WIDTH}
                        height={VIDEO_HEIGHT}
                    />
                )}

                {/* Loading State */}
                {!cameraReady && !cameraError && (
                    <div className="form-analyzer__loading">
                        <div className="form-analyzer__loading-spinner" />
                        <span>Initializing camera...</span>
                    </div>
                )}

                {cameraReady && !isReady && (
                    <div className="form-analyzer__loading">
                        <div className="form-analyzer__loading-spinner" />
                        <span>Loading AI model...</span>
                    </div>
                )}

                {/* Out of Frame Warning */}
                <AnimatePresence>
                    {outOfFrame && (
                        <motion.div
                            className="form-analyzer__out-of-frame"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            <span className="out-of-frame__icon">⚠️</span>
                            <span className="out-of-frame__text">Step back — body not fully visible</span>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* HUD */}
            <div className="form-analyzer__hud">
                <div className="hud__item hud__reps">
                    <span className="hud__label">REPS</span>
                    <span className="hud__value">{formResult?.repCount || 0}</span>
                </div>

                <div className={`hud__item hud__form-score hud__form-score--${formStatus.toLowerCase()}`}>
                    <span className="hud__label">FORM</span>
                    <span className="hud__value">{formResult?.formScore ?? 100}%</span>
                </div>

                <div className="hud__item hud__state">
                    <span className="hud__label">STATE</span>
                    <span className="hud__value hud__value--small">
                        {formResult?.state || 'IDLE'}
                    </span>
                </div>

                <div className={`hud__item hud__angle`}>
                    <span className="hud__label">ANGLE</span>
                    <span className="hud__value">
                        {formResult?.primaryAngle ? `${Math.round(formResult.primaryAngle)}°` : '—'}
                    </span>
                </div>
            </div>

            {/* Form Violations Banner */}
            <AnimatePresence>
                {formResult?.violations?.length > 0 && (
                    <motion.div
                        className="form-analyzer__violation-banner"
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 20, opacity: 0 }}
                    >
                        ⚠️ {formResult.violations[0]}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default FormAnalyzer;
