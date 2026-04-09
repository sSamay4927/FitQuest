/**
 * Unit Tests for exerciseFSM.js
 * Tests the Finite State Machine rep counting and form violation logic.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ExerciseFSM, FSM_STATES, FORM_STATUS } from './exerciseFSM';
import { POSE_LANDMARKS } from './poseGeometry';

// Helper: simulate a frame update with a given primary angle
const updateWith = (fsm, angle, landmarks = null) =>
    fsm.update({ primaryAngle: angle, leftAngle: angle, rightAngle: angle }, landmarks);

// Helper: create minimal landmarks for violation checks
const createLandmarks = (overrides = {}) => {
    const lms = Array(33).fill(null).map(() => ({ x: 0.5, y: 0.5, visibility: 1 }));
    // Set sensible defaults for torso
    lms[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.4, y: 0.3, visibility: 1 };
    lms[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 0.6, y: 0.3, visibility: 1 };
    lms[POSE_LANDMARKS.LEFT_HIP] = { x: 0.4, y: 0.5, visibility: 1 };
    lms[POSE_LANDMARKS.RIGHT_HIP] = { x: 0.6, y: 0.5, visibility: 1 };
    lms[POSE_LANDMARKS.LEFT_ELBOW] = { x: 0.35, y: 0.4, visibility: 1 };
    lms[POSE_LANDMARKS.RIGHT_ELBOW] = { x: 0.65, y: 0.4, visibility: 1 };
    lms[POSE_LANDMARKS.LEFT_ANKLE] = { x: 0.4, y: 0.8, visibility: 1 };
    lms[POSE_LANDMARKS.RIGHT_ANKLE] = { x: 0.6, y: 0.8, visibility: 1 };

    // Apply overrides
    for (const [idx, val] of Object.entries(overrides)) {
        lms[parseInt(idx)] = { ...lms[parseInt(idx)], ...val };
    }
    return lms;
};

// ─── Squat FSM ─────────────────────────────────────────────────────────────────

describe('ExerciseFSM — Squat', () => {
    let fsm;

    beforeEach(() => {
        fsm = new ExerciseFSM('squat');
    });

    it('starts in IDLE state with 0 reps', () => {
        expect(fsm.state).toBe(FSM_STATES.IDLE);
        expect(fsm.repCount).toBe(0);
    });

    it('counts a full ROM squat as exactly 1 rep', () => {
        // Standing → descending → depth → ascending → standing
        const angles = [170, 160, 150, 140, 120, 100, 85, 80, 85, 100, 120, 140, 160, 165];
        let totalReps = 0;

        for (const angle of angles) {
            const result = updateWith(fsm, angle);
            if (result.repCompleted) totalReps++;
        }

        expect(totalReps).toBe(1);
        expect(fsm.repCount).toBe(1);
    });

    it('does NOT count a partial ROM squat (never reaches depth)', () => {
        // Descend to 100° but never reach 90°
        const angles = [170, 155, 140, 120, 100, 105, 120, 140, 160, 170];
        let totalReps = 0;

        for (const angle of angles) {
            const result = updateWith(fsm, angle);
            if (result.repCompleted) totalReps++;
        }

        expect(totalReps).toBe(0);
        expect(fsm.repCount).toBe(0);
    });

    it('counts multiple valid reps correctly', () => {
        const singleRep = [170, 150, 130, 110, 85, 80, 90, 110, 130, 150, 165];
        let totalReps = 0;

        // Do 3 reps
        for (let rep = 0; rep < 3; rep++) {
            for (const angle of singleRep) {
                const result = updateWith(fsm, angle);
                if (result.repCompleted) totalReps++;
            }
        }

        expect(totalReps).toBe(3);
        expect(fsm.repCount).toBe(3);
    });

    it('detects forward lean violation', () => {
        // Create landmarks with excessive forward lean (shoulder far ahead of hip)
        const lms = createLandmarks();
        // Move shoulders way forward
        lms[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.9, y: 0.3, visibility: 1 };
        lms[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 1.1, y: 0.3, visibility: 1 };

        updateWith(fsm, 150, lms); // Enter PHASE_1
        const result = updateWith(fsm, 100, lms); // During squat

        expect(result.violations.length).toBeGreaterThan(0);
        expect(result.formStatus).toBe(FORM_STATUS.VIOLATION);
    });

    it('reports CORRECT form status when form is good', () => {
        const lms = createLandmarks(); // defaults = upright posture
        const result = updateWith(fsm, 170, lms);
        expect(result.formStatus).toBe(FORM_STATUS.CORRECT);
    });

    it('resets state after COMPLETED', () => {
        // Complete a full rep
        const angles = [170, 150, 130, 110, 85, 80, 90, 110, 130, 150, 165];
        for (const angle of angles) {
            updateWith(fsm, angle);
        }

        // After COMPLETED, should transition to IDLE
        const result = updateWith(fsm, 170);
        expect(result.state).toBe(FSM_STATES.IDLE);
    });
});

// ─── Bicep Curl FSM ────────────────────────────────────────────────────────────

describe('ExerciseFSM — Bicep Curl', () => {
    let fsm;

    beforeEach(() => {
        fsm = new ExerciseFSM('bicep_curl');
    });

    it('counts a full bicep curl correctly', () => {
        const angles = [160, 150, 130, 100, 70, 35, 30, 40, 70, 100, 130, 155];
        let totalReps = 0;

        for (const angle of angles) {
            const result = updateWith(fsm, angle);
            if (result.repCompleted) totalReps++;
        }

        expect(totalReps).toBe(1);
    });

    it('does not count partial curl', () => {
        // Only goes to 50°, never reaches 40°
        const angles = [160, 140, 120, 80, 50, 55, 80, 120, 155];
        let totalReps = 0;

        for (const angle of angles) {
            const result = updateWith(fsm, angle);
            if (result.repCompleted) totalReps++;
        }

        expect(totalReps).toBe(0);
    });
});

// ─── Static Methods ────────────────────────────────────────────────────────────

describe('ExerciseFSM — Static Methods', () => {
    it('isSupported returns true for supported exercises', () => {
        expect(ExerciseFSM.isSupported('squat')).toBe(true);
        expect(ExerciseFSM.isSupported('bicep_curl')).toBe(true);
        expect(ExerciseFSM.isSupported('push_up')).toBe(true);
        expect(ExerciseFSM.isSupported('deadlift')).toBe(true);
    });

    it('isSupported returns false for unsupported exercises', () => {
        expect(ExerciseFSM.isSupported('backflip')).toBe(false);
        expect(ExerciseFSM.isSupported('')).toBe(false);
    });

    it('getSupportedExercises returns all exercise types', () => {
        const exercises = ExerciseFSM.getSupportedExercises();
        expect(exercises).toContain('squat');
        expect(exercises).toContain('bicep_curl');
        expect(exercises).toContain('push_up');
        expect(exercises).toContain('deadlift');
    });

    it('throws for unsupported exercise type', () => {
        expect(() => new ExerciseFSM('backflip')).toThrow('Unsupported exercise type');
    });
});

// ─── Form Score ────────────────────────────────────────────────────────────────

describe('ExerciseFSM — Form Score', () => {
    it('starts at 100', () => {
        const fsm = new ExerciseFSM('squat');
        const result = updateWith(fsm, 170);
        expect(result.formScore).toBe(100);
    });

    it('decreases on violations', () => {
        const fsm = new ExerciseFSM('squat');
        const lms = createLandmarks();
        // Excessive forward lean
        lms[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.9, y: 0.3, visibility: 1 };
        lms[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 1.1, y: 0.3, visibility: 1 };

        // Run several frames with violations
        for (let i = 0; i < 20; i++) {
            updateWith(fsm, 100, lms);
        }

        const result = updateWith(fsm, 100, lms);
        expect(result.formScore).toBeLessThan(100);
    });

    it('never goes below 0', () => {
        const fsm = new ExerciseFSM('squat');
        const lms = createLandmarks();
        lms[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.9, y: 0.3, visibility: 1 };
        lms[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 1.1, y: 0.3, visibility: 1 };

        // Run many frames with violations
        for (let i = 0; i < 500; i++) {
            updateWith(fsm, 100, lms);
        }

        const result = updateWith(fsm, 100, lms);
        expect(result.formScore).toBeGreaterThanOrEqual(0);
    });
});

// ─── Null Input Handling ───────────────────────────────────────────────────────

describe('ExerciseFSM — Edge Cases', () => {
    it('handles null joint angles gracefully', () => {
        const fsm = new ExerciseFSM('squat');
        const result = fsm.update(null);
        expect(result.state).toBe(FSM_STATES.IDLE);
        expect(result.repCompleted).toBe(false);
    });

    it('reset() clears all state', () => {
        const fsm = new ExerciseFSM('squat');
        // Simulate some reps
        const angles = [170, 150, 130, 85, 110, 130, 165];
        for (const a of angles) updateWith(fsm, a);

        fsm.reset();
        expect(fsm.repCount).toBe(0);
        expect(fsm.state).toBe(FSM_STATES.IDLE);
        expect(fsm.formScore).toBe(100);
    });
});
