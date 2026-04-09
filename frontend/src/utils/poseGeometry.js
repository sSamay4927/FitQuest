/**
 * Pose Geometry Utilities
 * Deterministic geometric analysis for body landmark coordinates.
 * All functions are pure — no React, no side effects — fully unit-testable.
 */

// ─── Landmark Index Constants ──────────────────────────────────────────────────
export const POSE_LANDMARKS = {
    NOSE: 0,
    LEFT_EYE_INNER: 1,
    LEFT_EYE: 2,
    LEFT_EYE_OUTER: 3,
    RIGHT_EYE_INNER: 4,
    RIGHT_EYE: 5,
    RIGHT_EYE_OUTER: 6,
    LEFT_EAR: 7,
    RIGHT_EAR: 8,
    MOUTH_LEFT: 9,
    MOUTH_RIGHT: 10,
    LEFT_SHOULDER: 11,
    RIGHT_SHOULDER: 12,
    LEFT_ELBOW: 13,
    RIGHT_ELBOW: 14,
    LEFT_WRIST: 15,
    RIGHT_WRIST: 16,
    LEFT_PINKY: 17,
    RIGHT_PINKY: 18,
    LEFT_INDEX: 19,
    RIGHT_INDEX: 20,
    LEFT_THUMB: 21,
    RIGHT_THUMB: 22,
    LEFT_HIP: 23,
    RIGHT_HIP: 24,
    LEFT_KNEE: 25,
    RIGHT_KNEE: 26,
    LEFT_ANKLE: 27,
    RIGHT_ANKLE: 28,
    LEFT_HEEL: 29,
    RIGHT_HEEL: 30,
    LEFT_FOOT_INDEX: 31,
    RIGHT_FOOT_INDEX: 32,
};

// Skeleton connection pairs for drawing
export const POSE_CONNECTIONS = [
    // Torso
    [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.RIGHT_SHOULDER],
    [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_HIP],
    [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_HIP],
    [POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.RIGHT_HIP],
    // Left arm
    [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_ELBOW],
    [POSE_LANDMARKS.LEFT_ELBOW, POSE_LANDMARKS.LEFT_WRIST],
    // Right arm
    [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_ELBOW],
    [POSE_LANDMARKS.RIGHT_ELBOW, POSE_LANDMARKS.RIGHT_WRIST],
    // Left leg
    [POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.LEFT_KNEE],
    [POSE_LANDMARKS.LEFT_KNEE, POSE_LANDMARKS.LEFT_ANKLE],
    // Right leg
    [POSE_LANDMARKS.RIGHT_HIP, POSE_LANDMARKS.RIGHT_KNEE],
    [POSE_LANDMARKS.RIGHT_KNEE, POSE_LANDMARKS.RIGHT_ANKLE],
];

// ─── Core Angle Calculation ────────────────────────────────────────────────────

/**
 * Calculate the interior angle at point B (the vertex) formed by points A–B–C.
 * Uses the vector dot-product formula:
 *   θ = arccos( (BA · BC) / (|BA| × |BC|) )
 *
 * @param {{ x: number, y: number }} pointA
 * @param {{ x: number, y: number }} pointB  — the vertex
 * @param {{ x: number, y: number }} pointC
 * @returns {number} Angle in degrees [0, 180]
 */
export function calculateAngle(pointA, pointB, pointC) {
    const BA = { x: pointA.x - pointB.x, y: pointA.y - pointB.y };
    const BC = { x: pointC.x - pointB.x, y: pointC.y - pointB.y };

    const dot = BA.x * BC.x + BA.y * BC.y;
    const magBA = Math.sqrt(BA.x ** 2 + BA.y ** 2);
    const magBC = Math.sqrt(BC.x ** 2 + BC.y ** 2);

    // Guard against zero-length vectors
    if (magBA === 0 || magBC === 0) return 0;

    const cosAngle = Math.max(-1, Math.min(1, dot / (magBA * magBC)));
    return (Math.acos(cosAngle) * 180) / Math.PI;
}

// ─── Joint Angle Extraction ────────────────────────────────────────────────────

/**
 * Exercise-to-joint mapping.
 * Each entry defines which landmarks form the angle triplet (A, B=vertex, C)
 * for left and right sides.
 */
const EXERCISE_JOINTS = {
    squat: {
        primary: 'knee',
        joints: {
            left: [POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.LEFT_KNEE, POSE_LANDMARKS.LEFT_ANKLE],
            right: [POSE_LANDMARKS.RIGHT_HIP, POSE_LANDMARKS.RIGHT_KNEE, POSE_LANDMARKS.RIGHT_ANKLE],
        },
        requiredLandmarks: [
            POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.RIGHT_HIP,
            POSE_LANDMARKS.LEFT_KNEE, POSE_LANDMARKS.RIGHT_KNEE,
            POSE_LANDMARKS.LEFT_ANKLE, POSE_LANDMARKS.RIGHT_ANKLE,
            POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.RIGHT_SHOULDER,
        ],
    },
    bicep_curl: {
        primary: 'elbow',
        joints: {
            left: [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_ELBOW, POSE_LANDMARKS.LEFT_WRIST],
            right: [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_ELBOW, POSE_LANDMARKS.RIGHT_WRIST],
        },
        requiredLandmarks: [
            POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.RIGHT_SHOULDER,
            POSE_LANDMARKS.LEFT_ELBOW, POSE_LANDMARKS.RIGHT_ELBOW,
            POSE_LANDMARKS.LEFT_WRIST, POSE_LANDMARKS.RIGHT_WRIST,
        ],
    },
    push_up: {
        primary: 'elbow',
        joints: {
            left: [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_ELBOW, POSE_LANDMARKS.LEFT_WRIST],
            right: [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_ELBOW, POSE_LANDMARKS.RIGHT_WRIST],
        },
        requiredLandmarks: [
            POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.RIGHT_SHOULDER,
            POSE_LANDMARKS.LEFT_ELBOW, POSE_LANDMARKS.RIGHT_ELBOW,
            POSE_LANDMARKS.LEFT_WRIST, POSE_LANDMARKS.RIGHT_WRIST,
            POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.RIGHT_HIP,
        ],
    },
    deadlift: {
        primary: 'hip',
        joints: {
            left: [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.LEFT_KNEE],
            right: [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_HIP, POSE_LANDMARKS.RIGHT_KNEE],
        },
        requiredLandmarks: [
            POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.RIGHT_SHOULDER,
            POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.RIGHT_HIP,
            POSE_LANDMARKS.LEFT_KNEE, POSE_LANDMARKS.RIGHT_KNEE,
        ],
    },
};

/**
 * Get computed joint angles for a given exercise type.
 * Returns the averaged angle across both sides.
 *
 * @param {Array<{ x: number, y: number, visibility: number }>} landmarks — 33 landmarks
 * @param {string} exerciseType — key from EXERCISE_JOINTS
 * @returns {{ primaryAngle: number, leftAngle: number, rightAngle: number } | null}
 */
export function getJointAngles(landmarks, exerciseType) {
    const config = EXERCISE_JOINTS[exerciseType];
    if (!config || !landmarks || landmarks.length < 33) return null;

    const { joints } = config;

    const leftAngle = calculateAngle(
        landmarks[joints.left[0]],
        landmarks[joints.left[1]],
        landmarks[joints.left[2]],
    );

    const rightAngle = calculateAngle(
        landmarks[joints.right[0]],
        landmarks[joints.right[1]],
        landmarks[joints.right[2]],
    );

    return {
        primaryAngle: (leftAngle + rightAngle) / 2,
        leftAngle,
        rightAngle,
    };
}

/**
 * Get the exercise joint configuration (for external use by FSM).
 */
export function getExerciseConfig(exerciseType) {
    return EXERCISE_JOINTS[exerciseType] || null;
}

// ─── Visibility Check ──────────────────────────────────────────────────────────

/**
 * Check whether all required landmarks are sufficiently visible.
 *
 * @param {Array<{ visibility: number }>} landmarks
 * @param {number[]} requiredIndices — landmark indices to check
 * @param {number} threshold — minimum visibility score (default 0.5)
 * @returns {boolean}
 */
export function checkVisibility(landmarks, requiredIndices, threshold = 0.5) {
    if (!landmarks || landmarks.length < 33) return false;

    return requiredIndices.every(
        (idx) => landmarks[idx] && landmarks[idx].visibility >= threshold,
    );
}

// ─── Torso Lean Calculation ────────────────────────────────────────────────────

/**
 * Calculate the forward lean angle of the torso.
 * Measured as the angle between the shoulder-midpoint → hip-midpoint vector
 * and the vertical (straight-up) vector.
 *
 * @param {Array<{ x: number, y: number }>} landmarks
 * @returns {number} Lean angle in degrees (0 = perfectly upright)
 */
export function calculateTorsoLean(landmarks) {
    if (!landmarks || landmarks.length < 33) return 0;

    const shoulderMid = {
        x: (landmarks[POSE_LANDMARKS.LEFT_SHOULDER].x + landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].x) / 2,
        y: (landmarks[POSE_LANDMARKS.LEFT_SHOULDER].y + landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].y) / 2,
    };

    const hipMid = {
        x: (landmarks[POSE_LANDMARKS.LEFT_HIP].x + landmarks[POSE_LANDMARKS.RIGHT_HIP].x) / 2,
        y: (landmarks[POSE_LANDMARKS.LEFT_HIP].y + landmarks[POSE_LANDMARKS.RIGHT_HIP].y) / 2,
    };

    // Torso vector (hip → shoulder): note y is inverted in screen coords
    const torso = {
        x: shoulderMid.x - hipMid.x,
        y: hipMid.y - shoulderMid.y, // flip Y so that "up" is positive
    };

    // Vertical reference vector (straight up)
    const vertical = { x: 0, y: 1 };

    const dot = torso.x * vertical.x + torso.y * vertical.y;
    const mag = Math.sqrt(torso.x ** 2 + torso.y ** 2);

    if (mag === 0) return 0;

    const cosAngle = Math.max(-1, Math.min(1, dot / mag));
    return (Math.acos(cosAngle) * 180) / Math.PI;
}

/**
 * Normalize an exercise name string to a key that matches EXERCISE_JOINTS.
 * e.g. "Barbell Squats" → "squat", "Bicep Curl" → "bicep_curl"
 */
export function normalizeExerciseName(name) {
    if (!name) return null;
    const lower = name.toLowerCase();

    if (lower.includes('squat')) return 'squat';
    if (lower.includes('curl')) return 'bicep_curl';
    if (lower.includes('push') && lower.includes('up')) return 'push_up';
    if (lower.includes('pushup')) return 'push_up';
    if (lower.includes('deadlift')) return 'deadlift';

    return null; // exercise not supported for form analysis
}
