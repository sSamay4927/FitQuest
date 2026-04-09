/**
 * Unit Tests for poseGeometry.js
 * Tests the geometric math engine used for biomechanical analysis.
 */

import { describe, it, expect } from 'vitest';
import {
    calculateAngle,
    checkVisibility,
    calculateTorsoLean,
    getJointAngles,
    normalizeExerciseName,
    POSE_LANDMARKS,
} from './poseGeometry';

// ─── calculateAngle ────────────────────────────────────────────────────────────

describe('calculateAngle', () => {
    it('returns 90° for a perfect right angle', () => {
        const A = { x: 0, y: 1 };
        const B = { x: 0, y: 0 }; // vertex
        const C = { x: 1, y: 0 };
        const angle = calculateAngle(A, B, C);
        expect(angle).toBeCloseTo(90, 0);
    });

    it('returns 180° for collinear points', () => {
        const A = { x: -1, y: 0 };
        const B = { x: 0, y: 0 };
        const C = { x: 1, y: 0 };
        const angle = calculateAngle(A, B, C);
        expect(angle).toBeCloseTo(180, 0);
    });

    it('returns 0° for coincident vectors (same direction)', () => {
        const A = { x: 1, y: 0 };
        const B = { x: 0, y: 0 };
        const C = { x: 2, y: 0 }; // same direction as A from B
        const angle = calculateAngle(A, B, C);
        expect(angle).toBeCloseTo(0, 0);
    });

    it('returns 0° for zero-length vectors', () => {
        const A = { x: 0, y: 0 };
        const B = { x: 0, y: 0 };
        const C = { x: 1, y: 0 };
        const angle = calculateAngle(A, B, C);
        expect(angle).toBe(0);
    });

    it('handles negative coordinates correctly', () => {
        const A = { x: -1, y: -1 };
        const B = { x: 0, y: 0 };
        const C = { x: 1, y: -1 };
        const angle = calculateAngle(A, B, C);
        expect(angle).toBeCloseTo(90, 0);
    });

    it('returns 60° for equilateral triangle vertices', () => {
        const A = { x: 0, y: 0 };
        const B = { x: 1, y: 0 };
        const C = { x: 0.5, y: Math.sqrt(3) / 2 };
        const angle = calculateAngle(A, B, C);
        expect(angle).toBeCloseTo(60, 0);
    });

    it('returns 45° for a 45-degree angle', () => {
        const A = { x: 1, y: 0 };
        const B = { x: 0, y: 0 };
        const C = { x: 1, y: 1 };
        const angle = calculateAngle(A, B, C);
        expect(angle).toBeCloseTo(45, 0);
    });
});

// ─── checkVisibility ───────────────────────────────────────────────────────────

describe('checkVisibility', () => {
    const makeLandmarks = (visibilities) =>
        visibilities.map((v) => ({ x: 0, y: 0, visibility: v }));

    it('returns true when all required landmarks meet threshold', () => {
        const landmarks = makeLandmarks(Array(33).fill(0.8));
        const result = checkVisibility(landmarks, [11, 12, 23, 24], 0.5);
        expect(result).toBe(true);
    });

    it('returns false when any required landmark is below threshold', () => {
        const vis = Array(33).fill(0.8);
        vis[23] = 0.3; // left hip below threshold
        const landmarks = makeLandmarks(vis);
        const result = checkVisibility(landmarks, [11, 12, 23, 24], 0.5);
        expect(result).toBe(false);
    });

    it('returns false for null landmarks', () => {
        expect(checkVisibility(null, [11, 12], 0.5)).toBe(false);
    });

    it('returns false for empty landmarks array', () => {
        expect(checkVisibility([], [11, 12], 0.5)).toBe(false);
    });

    it('uses default threshold of 0.5', () => {
        const vis = Array(33).fill(0.5);
        const landmarks = makeLandmarks(vis);
        expect(checkVisibility(landmarks, [11, 12])).toBe(true);

        vis[11] = 0.49;
        const landmarks2 = makeLandmarks(vis);
        expect(checkVisibility(landmarks2, [11, 12])).toBe(false);
    });
});

// ─── calculateTorsoLean ────────────────────────────────────────────────────────

describe('calculateTorsoLean', () => {
    const createLandmarks = (shoulderMid, hipMid) => {
        const lms = Array(33).fill(null).map(() => ({ x: 0, y: 0, visibility: 1 }));
        // Shoulders
        lms[POSE_LANDMARKS.LEFT_SHOULDER] = { x: shoulderMid.x - 0.1, y: shoulderMid.y, visibility: 1 };
        lms[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: shoulderMid.x + 0.1, y: shoulderMid.y, visibility: 1 };
        // Hips
        lms[POSE_LANDMARKS.LEFT_HIP] = { x: hipMid.x - 0.1, y: hipMid.y, visibility: 1 };
        lms[POSE_LANDMARKS.RIGHT_HIP] = { x: hipMid.x + 0.1, y: hipMid.y, visibility: 1 };
        return lms;
    };

    it('returns ~0° for perfectly upright posture', () => {
        // Shoulder directly above hip (same X)
        // In screen coords: shoulder.y < hip.y (higher on screen = lower y)
        const landmarks = createLandmarks({ x: 0.5, y: 0.3 }, { x: 0.5, y: 0.6 });
        const lean = calculateTorsoLean(landmarks);
        expect(lean).toBeCloseTo(0, 0);
    });

    it('returns ~45° for a 45° forward lean', () => {
        // Shoulder shifted forward (in x) by the same distance as the height difference
        const landmarks = createLandmarks({ x: 0.8, y: 0.3 }, { x: 0.5, y: 0.6 });
        const lean = calculateTorsoLean(landmarks);
        expect(lean).toBeCloseTo(45, 0);
    });

    it('returns 0 for null landmarks', () => {
        expect(calculateTorsoLean(null)).toBe(0);
    });
});

// ─── getJointAngles ────────────────────────────────────────────────────────────

describe('getJointAngles', () => {
    const makeFullLandmarks = () => {
        const lms = Array(33).fill(null).map(() => ({ x: 0.5, y: 0.5, visibility: 1 }));
        // Set up a squat position with ~90° knee angle
        lms[POSE_LANDMARKS.LEFT_HIP] = { x: 0.4, y: 0.4, visibility: 1 };
        lms[POSE_LANDMARKS.LEFT_KNEE] = { x: 0.4, y: 0.6, visibility: 1 };
        lms[POSE_LANDMARKS.LEFT_ANKLE] = { x: 0.6, y: 0.6, visibility: 1 };
        lms[POSE_LANDMARKS.RIGHT_HIP] = { x: 0.6, y: 0.4, visibility: 1 };
        lms[POSE_LANDMARKS.RIGHT_KNEE] = { x: 0.6, y: 0.6, visibility: 1 };
        lms[POSE_LANDMARKS.RIGHT_ANKLE] = { x: 0.8, y: 0.6, visibility: 1 };
        return lms;
    };

    it('returns joint angles for a supported exercise', () => {
        const landmarks = makeFullLandmarks();
        const result = getJointAngles(landmarks, 'squat');
        expect(result).not.toBeNull();
        expect(result).toHaveProperty('primaryAngle');
        expect(result).toHaveProperty('leftAngle');
        expect(result).toHaveProperty('rightAngle');
        expect(typeof result.primaryAngle).toBe('number');
    });

    it('returns null for unsupported exercise', () => {
        const landmarks = makeFullLandmarks();
        const result = getJointAngles(landmarks, 'backflip');
        expect(result).toBeNull();
    });

    it('returns null for null landmarks', () => {
        expect(getJointAngles(null, 'squat')).toBeNull();
    });

    it('returns averaged angle between left and right sides', () => {
        const landmarks = makeFullLandmarks();
        const result = getJointAngles(landmarks, 'squat');
        expect(result.primaryAngle).toBeCloseTo(
            (result.leftAngle + result.rightAngle) / 2, 5
        );
    });
});

// ─── normalizeExerciseName ─────────────────────────────────────────────────────

describe('normalizeExerciseName', () => {
    it('maps squat variations to "squat"', () => {
        expect(normalizeExerciseName('Barbell Squats')).toBe('squat');
        expect(normalizeExerciseName('Goblet Squat')).toBe('squat');
    });

    it('maps curl variations to "bicep_curl"', () => {
        expect(normalizeExerciseName('Bicep Curl')).toBe('bicep_curl');
        expect(normalizeExerciseName('Barbell Curls')).toBe('bicep_curl');
    });

    it('maps push-up variations to "push_up"', () => {
        expect(normalizeExerciseName('Push-ups')).toBe('push_up');
        expect(normalizeExerciseName('Wide Push Up')).toBe('push_up');
    });

    it('maps deadlift variations to "deadlift"', () => {
        expect(normalizeExerciseName('Deadlift')).toBe('deadlift');
        expect(normalizeExerciseName('Romanian Deadlifts')).toBe('deadlift');
    });

    it('returns null for unsupported exercises', () => {
        expect(normalizeExerciseName('Plank')).toBeNull();
        expect(normalizeExerciseName('Running')).toBeNull();
    });

    it('returns null for null/empty input', () => {
        expect(normalizeExerciseName(null)).toBeNull();
        expect(normalizeExerciseName('')).toBeNull();
    });
});
