/**
 * PoseOverlay Component
 * Canvas overlay that draws the skeleton on top of the webcam feed.
 * Renders landmarks and connections color-coded by form status.
 */

import React, { useRef, useEffect } from 'react';
import { POSE_CONNECTIONS, POSE_LANDMARKS } from '../../../utils/poseGeometry';

const FORM_COLORS = {
    CORRECT: '#10b981',    // green
    WARNING: '#f59e0b',    // yellow
    VIOLATION: '#ef4444',  // red
    OUT_OF_FRAME: '#6b7280', // gray
};

// Landmark indices that are "important" joints — draw them larger
const KEY_JOINTS = new Set([
    POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.RIGHT_SHOULDER,
    POSE_LANDMARKS.LEFT_ELBOW, POSE_LANDMARKS.RIGHT_ELBOW,
    POSE_LANDMARKS.LEFT_WRIST, POSE_LANDMARKS.RIGHT_WRIST,
    POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.RIGHT_HIP,
    POSE_LANDMARKS.LEFT_KNEE, POSE_LANDMARKS.RIGHT_KNEE,
    POSE_LANDMARKS.LEFT_ANKLE, POSE_LANDMARKS.RIGHT_ANKLE,
]);

const PoseOverlay = ({ landmarks, formStatus = 'CORRECT', width, height }) => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, width, height);

        if (!landmarks || landmarks.length < 33) return;

        const color = FORM_COLORS[formStatus] || FORM_COLORS.CORRECT;

        // ── Draw Connections ───────────────────────────────────────────
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Add glow effect
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;

        for (const [startIdx, endIdx] of POSE_CONNECTIONS) {
            const start = landmarks[startIdx];
            const end = landmarks[endIdx];

            if (!start || !end) continue;
            if (start.visibility < 0.3 || end.visibility < 0.3) continue;

            ctx.beginPath();
            // MediaPipe returns normalized [0-1] coords — scale to canvas size
            // Mirror X for selfie view
            ctx.moveTo((1 - start.x) * width, start.y * height);
            ctx.lineTo((1 - end.x) * width, end.y * height);
            ctx.stroke();
        }

        // ── Draw Landmarks ─────────────────────────────────────────────
        ctx.shadowBlur = 0;

        for (let i = 0; i < landmarks.length; i++) {
            const lm = landmarks[i];
            if (!lm || lm.visibility < 0.3) continue;

            const x = (1 - lm.x) * width; // mirrored
            const y = lm.y * height;
            const isKeyJoint = KEY_JOINTS.has(i);
            const radius = isKeyJoint ? 6 : 3;

            // Outer circle
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, 2 * Math.PI);
            ctx.fill();

            // Inner white dot for key joints
            if (isKeyJoint) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(x, y, 2, 0, 2 * Math.PI);
                ctx.fill();
            }
        }
    }, [landmarks, formStatus, width, height]);

    return (
        <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className="pose-overlay__canvas"
        />
    );
};

export default PoseOverlay;
