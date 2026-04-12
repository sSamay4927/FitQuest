/**
 * usePoseAnalysis Hook
 * Encapsulates MediaPipe PoseLandmarker lifecycle in LIVE_STREAM mode.
 * Processes webcam frames via requestAnimationFrame and exposes landmarks.
 */

import { useRef, useState, useCallback, useEffect } from 'react';

const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

/**
 * @returns {{
 *   landmarks: Array | null,
 *   isReady: boolean,
 *   isProcessing: boolean,
 *   error: string | null,
 *   startAnalysis: (videoEl: HTMLVideoElement) => Promise<void>,
 *   stopAnalysis: () => void,
 * }}
 */
export function usePoseAnalysis() {
    const [isReady, setIsReady] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState(null);

    const landmarksRef = useRef(null);
    const [landmarks, setLandmarks] = useState(null);

    const poseLandmarkerRef = useRef(null);
    const animationFrameRef = useRef(null);
    const videoRef = useRef(null);
    const lastTimestampRef = useRef(-1);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            cancelAnimationFrame(animationFrameRef.current);
            if (poseLandmarkerRef.current) {
                poseLandmarkerRef.current.close();
                poseLandmarkerRef.current = null;
            }
        };
    }, []);

    /**
     * Initialize the PoseLandmarker and start frame processing.
     * @param {HTMLVideoElement} videoEl — must already be playing with a camera stream
     */
    const startAnalysis = useCallback(async (videoEl) => {
        if (!videoEl) {
            setError('No video element provided');
            return;
        }

        setError(null);
        videoRef.current = videoEl;

        try {
            // Dynamic import to avoid loading the heavy WASM at initial page load
            const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');

            const vision = await FilesetResolver.forVisionTasks(WASM_CDN);

            const poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
                baseOptions: {
                    modelAssetPath: MODEL_URL,
                    delegate: 'GPU',
                },
                runningMode: 'LIVE_STREAM',
                numPoses: 1,
                resultListener: (result) => {
                    if (result.landmarks && result.landmarks.length > 0) {
                        landmarksRef.current = result.landmarks[0];
                        setLandmarks(result.landmarks[0]);
                    } else {
                        landmarksRef.current = null;
                        setLandmarks(null);
                    }
                },
            });

            poseLandmarkerRef.current = poseLandmarker;
            setIsReady(true);
            setIsProcessing(true);

            // Start the inference loop
            const processFrame = () => {
                const video = videoRef.current;

                if (!video || video.paused || video.ended || !poseLandmarkerRef.current) {
                    setIsProcessing(false);
                    return;
                }

                if (video.readyState >= 2) { // HAVE_CURRENT_DATA
                    const now = performance.now();
                    // MediaPipe requires strictly increasing timestamps
                    if (now > lastTimestampRef.current) {
                        try {
                            poseLandmarkerRef.current.detectForVideo(video, now);
                        } catch (e) {
                            // Silently skip frames that fail (e.g., rapid tab switches)
                        }
                        lastTimestampRef.current = now;
                    }
                }

                animationFrameRef.current = requestAnimationFrame(processFrame);
            };

            animationFrameRef.current = requestAnimationFrame(processFrame);

        } catch (err) {
            console.error('PoseLandmarker initialization failed:', err);
            setError(err.message || 'Failed to initialize pose analysis');
            setIsReady(false);
            setIsProcessing(false);
        }
    }, []);

    /**
     * Stop processing and release resources.
     */
    const stopAnalysis = useCallback(() => {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;

        if (poseLandmarkerRef.current) {
            poseLandmarkerRef.current.close();
            poseLandmarkerRef.current = null;
        }

        landmarksRef.current = null;
        setLandmarks(null);
        setIsProcessing(false);
        setIsReady(false);
        lastTimestampRef.current = -1;
    }, []);

    return {
        landmarks,
        landmarksRef,
        isReady,
        isProcessing,
        error,
        startAnalysis,
        stopAnalysis,
    };
}

export default usePoseAnalysis;
