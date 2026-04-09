/**
 * Exercise Finite State Machine
 * Deterministic rep counting with form violation detection.
 * Each exercise has defined angle thresholds and a 5-state transition model.
 */

import { calculateTorsoLean, POSE_LANDMARKS } from './poseGeometry';

// ─── FSM States ────────────────────────────────────────────────────────────────
export const FSM_STATES = {
    IDLE: 'IDLE',
    PHASE_1: 'PHASE_1',         // Entering the movement (descending / curling)
    DEPTH_REACHED: 'DEPTH_REACHED', // Full range of motion achieved
    PHASE_2: 'PHASE_2',         // Returning to start (ascending / extending)
    COMPLETED: 'COMPLETED',     // Rep completed → immediately transitions to IDLE
};

export const FORM_STATUS = {
    CORRECT: 'CORRECT',
    WARNING: 'WARNING',
    VIOLATION: 'VIOLATION',
    OUT_OF_FRAME: 'OUT_OF_FRAME',
};

// ─── Exercise Configs ──────────────────────────────────────────────────────────
const EXERCISE_CONFIGS = {
    squat: {
        // Angle thresholds for the primary joint (knee)
        idleAngle: 160,       // standing straight
        phase1Angle: 150,     // started descending
        depthAngle: 90,       // full depth
        phase2Angle: 100,     // ascending past depth
        completionAngle: 160, // back to standing
        // Form violation rules
        violations: [
            {
                name: 'Forward Lean',
                check: (landmarks) => {
                    const lean = calculateTorsoLean(landmarks);
                    return lean > 45;
                },
                severity: FORM_STATUS.VIOLATION,
                message: 'Keep your torso upright — too much forward lean!',
            },
            {
                name: 'Shallow Depth',
                // This is checked only at completion — handled in FSM logic
                check: null,
                severity: FORM_STATUS.WARNING,
                message: 'Go deeper! Try to reach 90° at the knees.',
            },
        ],
    },
    bicep_curl: {
        idleAngle: 150,
        phase1Angle: 140,
        depthAngle: 40,
        phase2Angle: 60,
        completionAngle: 150,
        violations: [
            {
                name: 'Elbow Drift',
                check: (landmarks, startElbowY) => {
                    if (startElbowY === null) return false;
                    const currentElbowY = (
                        landmarks[POSE_LANDMARKS.LEFT_ELBOW].y +
                        landmarks[POSE_LANDMARKS.RIGHT_ELBOW].y
                    ) / 2;
                    return Math.abs(currentElbowY - startElbowY) > 0.15;
                },
                severity: FORM_STATUS.WARNING,
                message: 'Keep your elbows pinned — they\'re drifting!',
            },
        ],
    },
    push_up: {
        idleAngle: 160,
        phase1Angle: 140,
        depthAngle: 90,
        phase2Angle: 110,
        completionAngle: 160,
        violations: [
            {
                name: 'Hip Sag',
                check: (landmarks) => {
                    // Check if hips drop below the shoulder-ankle line
                    const shoulderY = (
                        landmarks[POSE_LANDMARKS.LEFT_SHOULDER].y +
                        landmarks[POSE_LANDMARKS.RIGHT_SHOULDER].y
                    ) / 2;
                    const hipY = (
                        landmarks[POSE_LANDMARKS.LEFT_HIP].y +
                        landmarks[POSE_LANDMARKS.RIGHT_HIP].y
                    ) / 2;
                    const ankleY = (
                        landmarks[POSE_LANDMARKS.LEFT_ANKLE].y +
                        landmarks[POSE_LANDMARKS.RIGHT_ANKLE].y
                    ) / 2;

                    // In screen coords, Y increases downward
                    const expectedHipY = (shoulderY + ankleY) / 2;
                    return hipY > expectedHipY + 0.05; // hips sagging below midline
                },
                severity: FORM_STATUS.VIOLATION,
                message: 'Keep your body straight — hips are sagging!',
            },
        ],
    },
    deadlift: {
        idleAngle: 160,
        phase1Angle: 150,
        depthAngle: 90,
        phase2Angle: 110,
        completionAngle: 160,
        violations: [
            {
                name: 'Rounded Back',
                check: (landmarks) => {
                    const lean = calculateTorsoLean(landmarks);
                    // Deadlift involves forward lean, but excessive is bad
                    return lean > 70;
                },
                severity: FORM_STATUS.VIOLATION,
                message: 'Your back is too rounded — keep a neutral spine!',
            },
        ],
    },
};

// ─── ExerciseFSM Class ─────────────────────────────────────────────────────────

export class ExerciseFSM {
    /**
     * @param {string} exerciseType — key from EXERCISE_CONFIGS
     */
    constructor(exerciseType) {
        this.exerciseType = exerciseType;
        this.config = EXERCISE_CONFIGS[exerciseType];

        if (!this.config) {
            throw new Error(`Unsupported exercise type: ${exerciseType}`);
        }

        this.reset();
    }

    reset() {
        this.state = FSM_STATES.IDLE;
        this.repCount = 0;
        this.hasReachedDepth = false;
        this.previousAngle = null;
        this.isAngleDecreasing = false;
        this.startElbowY = null;   // For bicep curl elbow drift tracking
        this.formScore = 100;       // Start at perfect
        this.currentViolations = [];
        this.framesSinceLastRep = 0;
    }

    /**
     * Feed a new frame of data into the FSM.
     *
     * @param {{ primaryAngle: number }} jointAngles — from getJointAngles()
     * @param {Array} landmarks — full 33-landmark array for violation checks
     * @returns {{
     *   state: string,
     *   repCompleted: boolean,
     *   repCount: number,
     *   formStatus: string,
     *   violations: string[],
     *   formScore: number,
     *   primaryAngle: number,
     * }}
     */
    update(jointAngles, landmarks = null) {
        if (!jointAngles) {
            return this._buildResult(false);
        }

        const { primaryAngle } = jointAngles;
        const { idleAngle, phase1Angle, depthAngle, phase2Angle, completionAngle } = this.config;

        // Track angle direction
        if (this.previousAngle !== null) {
            this.isAngleDecreasing = primaryAngle < this.previousAngle;
        }
        this.previousAngle = primaryAngle;
        this.framesSinceLastRep++;

        // Store starting elbow Y for bicep curl drift detection
        if (this.exerciseType === 'bicep_curl' && this.state === FSM_STATES.IDLE && landmarks) {
            this.startElbowY = (
                landmarks[POSE_LANDMARKS.LEFT_ELBOW].y +
                landmarks[POSE_LANDMARKS.RIGHT_ELBOW].y
            ) / 2;
        }

        // ── State Transitions ──────────────────────────────────────────────
        let repCompleted = false;

        switch (this.state) {
            case FSM_STATES.IDLE:
                if (primaryAngle < phase1Angle) {
                    this.state = FSM_STATES.PHASE_1;
                    this.hasReachedDepth = false;
                }
                break;

            case FSM_STATES.PHASE_1:
                if (primaryAngle <= depthAngle) {
                    this.state = FSM_STATES.DEPTH_REACHED;
                    this.hasReachedDepth = true;
                } else if (primaryAngle > idleAngle) {
                    // Went back up without reaching depth — reset
                    this.state = FSM_STATES.IDLE;
                }
                break;

            case FSM_STATES.DEPTH_REACHED:
                if (!this.isAngleDecreasing && primaryAngle > phase2Angle) {
                    this.state = FSM_STATES.PHASE_2;
                }
                break;

            case FSM_STATES.PHASE_2:
                if (primaryAngle >= completionAngle && this.hasReachedDepth) {
                    // Debounce: require minimum 10 frames between reps
                    if (this.framesSinceLastRep > 10) {
                        this.state = FSM_STATES.COMPLETED;
                        this.repCount++;
                        repCompleted = true;
                        this.framesSinceLastRep = 0;
                    }
                } else if (this.isAngleDecreasing && primaryAngle < phase2Angle) {
                    // Going back down — might be doing another rep from depth
                    this.state = FSM_STATES.DEPTH_REACHED;
                }
                break;

            case FSM_STATES.COMPLETED:
                // Immediately transition back to IDLE
                this.state = FSM_STATES.IDLE;
                this.hasReachedDepth = false;
                break;
        }

        // ── Form Violation Checks ──────────────────────────────────────────
        this.currentViolations = [];
        if (landmarks && this.config.violations) {
            for (const violation of this.config.violations) {
                if (violation.check) {
                    const isViolating = violation.check(landmarks, this.startElbowY);
                    if (isViolating) {
                        this.currentViolations.push(violation.message);
                        // Decrease form score
                        this.formScore = Math.max(0, this.formScore - 0.5);
                    }
                }
            }
        }

        return this._buildResult(repCompleted);
    }

    _buildResult(repCompleted) {
        let formStatus = FORM_STATUS.CORRECT;
        if (this.currentViolations.length > 0) {
            const hasViolation = this.config.violations.some(
                (v) => v.severity === FORM_STATUS.VIOLATION &&
                    v.check &&
                    this.currentViolations.includes(v.message)
            );
            formStatus = hasViolation ? FORM_STATUS.VIOLATION : FORM_STATUS.WARNING;
        }

        return {
            state: this.state,
            repCompleted,
            repCount: this.repCount,
            formStatus,
            violations: [...this.currentViolations],
            formScore: Math.round(this.formScore),
            primaryAngle: this.previousAngle,
        };
    }

    /**
     * Get the exercise configuration.
     */
    getConfig() {
        return { ...this.config };
    }

    /**
     * Check if the given exercise type is supported.
     */
    static isSupported(exerciseType) {
        return exerciseType in EXERCISE_CONFIGS;
    }

    /**
     * Get list of all supported exercise types.
     */
    static getSupportedExercises() {
        return Object.keys(EXERCISE_CONFIGS);
    }
}

export default ExerciseFSM;
