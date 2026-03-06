/**
 * User Model
 * Complete user schema with profile, body metrics, subscription, and retro profile
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { Schema } = mongoose;

const userSchema = new Schema({
    // --- CORE ACCOUNT FIELDS ---
    username: {
        type: String,
        required: [true, 'Username is required'],
        unique: true,
        trim: true,
        minlength: [3, 'Username must be at least 3 characters'],
        maxlength: [20, 'Username cannot exceed 20 characters'],
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [8, 'Password must be at least 8 characters'],
        select: false, // Don't include password in queries by default
    },
    profilePicture: {
        type: String,
        default: '',
    },

    // --- PERSONAL INFO ---
    firstName: {
        type: String,
        trim: true,
        maxlength: 50,
    },
    lastName: {
        type: String,
        trim: true,
        maxlength: 50,
    },
    dateOfBirth: {
        type: Date,
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other'],
    },

    // --- FITNESS PROFILE ---
    fitnessLevel: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced'],
        default: 'beginner',
    },
    primaryGoal: {
        type: String,
        enum: ['weight_loss', 'muscle_gain', 'endurance', 'maintenance', 'rehabilitation'],
    },

    // --- BODY METRICS HISTORY ---
    bodyMetrics: [{
        date: {
            type: Date,
            default: Date.now,
        },
        weight: Number, // kg
        height: Number, // cm
        bodyFat: Number, // percentage
        muscleMass: Number, // kg
        measurements: {
            chest: Number,
            waist: Number,
            hips: Number,
            arms: Number,
            thighs: Number,
        },
    }],

    // --- WORKOUT PREFERENCES ---
    preferredWorkoutTypes: [{
        type: String,
    }],
    workoutDays: [{
        type: Number, // 0 (Sunday) - 6 (Saturday)
        min: 0,
        max: 6,
    }],

    // --- NUTRITION SETTINGS ---
    dailyCalorieTarget: {
        type: Number,
        min: 1000,
        max: 10000,
    },
    macroSplit: {
        protein: { type: Number, default: 30 }, // percentage
        carbs: { type: Number, default: 40 },
        fats: { type: Number, default: 30 },
    },

    // --- SUBSCRIPTION ---
    subscription: {
        tier: {
            type: String,
            enum: ['free', 'premium', 'coach'],
            default: 'free',
        },
        startDate: Date,
        endDate: Date,
        stripeCustomerId: String,
        stripeSubscriptionId: String,
        paymentMethod: String,
        autoRenew: {
            type: Boolean,
            default: true,
        },
    },

    // --- SOCIAL ---
    followers: [{
        type: Schema.Types.ObjectId,
        ref: 'User',
    }],
    following: [{
        type: Schema.Types.ObjectId,
        ref: 'User',
    }],

    // --- ACHIEVEMENTS/BADGES ---
    badges: [{
        name: String,
        icon: String,
        description: String,
        earnedAt: {
            type: Date,
            default: Date.now,
        },
    }],

    // --- STREAK TRACKING ---
    currentStreak: {
        type: Number,
        default: 0,
    },
    longestStreak: {
        type: Number,
        default: 0,
    },
    lastActivityDate: {
        type: Date,
    },

    // --- SETTINGS ---
    settings: {
        theme: {
            type: String,
            enum: ['light', 'dark', 'retro'],
            default: 'retro',
        },
        notifications: {
            workoutReminders: { type: Boolean, default: true },
            mealReminders: { type: Boolean, default: true },
            progressUpdates: { type: Boolean, default: true },
            social: { type: Boolean, default: true },
            pushEnabled: { type: Boolean, default: false },
        },
        privacy: {
            profileVisibility: {
                type: String,
                enum: ['public', 'private', 'followers'],
                default: 'public',
            },
            progressVisibility: { type: Boolean, default: true },
            activityVisibility: { type: Boolean, default: true },
        },
        units: {
            weight: { type: String, enum: ['kg', 'lbs'], default: 'kg' },
            height: { type: String, enum: ['cm', 'ft'], default: 'cm' },
        },
    },

    // --- RETRO GAMING PROFILE (FIT QUEST) ---
    retroProfile: {
        characterClass: {
            type: String,
            enum: ['Warrior', 'Monk', 'Ninja', 'Mage'],
        },
        level: {
            type: Number,
            default: 1,
            min: 1,
        },
        xp: {
            type: Number,
            default: 0,
            min: 0,
        },
        xpToNextLevel: {
            type: Number,
            default: 100,
        },
        stats: {
            STR: { type: Number, default: 5 }, // Strength
            DEX: { type: Number, default: 5 }, // Dexterity
            END: { type: Number, default: 5 }, // Endurance
            VIT: { type: Number, default: 5 }, // Vitality
        },
        totalWorkoutsCompleted: {
            type: Number,
            default: 0,
        },
        totalXPEarned: {
            type: Number,
            default: 0,
        },
        inventory: [{
            itemId: { type: Schema.Types.ObjectId, ref: 'Item' },
            quantity: { type: Number, default: 1 },
            equipped: { type: Boolean, default: false },
        }],
        equippedGear: {
            weapon: { type: Schema.Types.ObjectId, ref: 'Item' },
            armor: { type: Schema.Types.ObjectId, ref: 'Item' },
            accessory: { type: Schema.Types.ObjectId, ref: 'Item' },
        },
        questLog: [{
            questId: { type: Schema.Types.ObjectId, ref: 'Quest' },
            progress: { type: Number, default: 0 },
            completed: { type: Boolean, default: false },
            completedAt: Date,
        }],
        currentLocation: {
            type: String,
            default: 'strength_forest',
        },
        unlockedLocations: [{
            type: String,
        }],
    },

    // --- PASSWORD RESET ---
    passwordResetToken: String,
    passwordResetExpire: Date,

    // --- REFRESH TOKEN ---
    refreshToken: {
        type: String,
        select: false,
    },

    // --- TIMESTAMPS ---
    createdAt: {
        type: Date,
        default: Date.now,
    },
    lastLogin: {
        type: Date,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

// --- INDEXES ---
// Note: email and username already have unique: true which creates indexes
userSchema.index({ 'retroProfile.level': -1 });
userSchema.index({ currentStreak: -1 });

// --- VIRTUALS ---
userSchema.virtual('fullName').get(function () {
    if (this.firstName && this.lastName) {
        return `${this.firstName} ${this.lastName}`;
    }
    return this.firstName || this.lastName || this.username;
});

userSchema.virtual('followerCount').get(function () {
    return this.followers?.length || 0;
});

userSchema.virtual('followingCount').get(function () {
    return this.following?.length || 0;
});

// --- PRE-SAVE MIDDLEWARE ---
userSchema.pre('save', async function (next) {
    // Only hash password if it's been modified
    if (!this.isModified('password')) {
        return next();
    }

    // Hash password with bcrypt
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// --- INSTANCE METHODS ---

/**
 * Compare provided password with stored hash
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

/**
 * Initialize retro profile with character class base stats
 */
userSchema.methods.initializeRetroProfile = function (characterClass) {
    const classStats = {
        Warrior: { STR: 8, DEX: 5, END: 6, VIT: 6 },
        Monk: { STR: 5, DEX: 7, END: 6, VIT: 7 },
        Ninja: { STR: 5, DEX: 8, END: 7, VIT: 5 },
        Mage: { STR: 4, DEX: 6, END: 8, VIT: 7 },
    };

    this.retroProfile = {
        characterClass,
        level: 1,
        xp: 0,
        xpToNextLevel: 100,
        stats: classStats[characterClass] || { STR: 5, DEX: 5, END: 5, VIT: 5 },
        unlockedLocations: ['strength_forest'],
        currentLocation: 'strength_forest',
    };
};

/**
 * Add XP and handle level up
 */
userSchema.methods.addXP = function (xpAmount) {
    this.retroProfile.xp += xpAmount;
    this.retroProfile.totalXPEarned += xpAmount;

    // Check for level up
    while (this.retroProfile.xp >= this.retroProfile.xpToNextLevel) {
        this.retroProfile.xp -= this.retroProfile.xpToNextLevel;
        this.retroProfile.level += 1;

        // Increase XP requirement for next level (exponential curve)
        this.retroProfile.xpToNextLevel = Math.floor(100 * Math.pow(1.5, this.retroProfile.level - 1));

        // Bonus stat points on level up
        this.retroProfile.stats.STR += 1;
        this.retroProfile.stats.DEX += 1;
        this.retroProfile.stats.END += 1;
        this.retroProfile.stats.VIT += 1;
    }

    return {
        level: this.retroProfile.level,
        xp: this.retroProfile.xp,
        xpToNextLevel: this.retroProfile.xpToNextLevel,
    };
};

/**
 * Update streak based on activity
 */
userSchema.methods.updateStreak = function () {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!this.lastActivityDate) {
        this.currentStreak = 1;
    } else {
        const lastActivity = new Date(this.lastActivityDate);
        lastActivity.setHours(0, 0, 0, 0);

        const diffDays = Math.floor((today - lastActivity) / (1000 * 60 * 60 * 24));

        if (diffDays === 0) {
            // Same day, no change
        } else if (diffDays === 1) {
            // Consecutive day
            this.currentStreak += 1;
        } else {
            // Streak broken
            this.currentStreak = 1;
        }
    }

    // Update longest streak if needed
    if (this.currentStreak > this.longestStreak) {
        this.longestStreak = this.currentStreak;
    }

    this.lastActivityDate = new Date();
    return this.currentStreak;
};

module.exports = mongoose.model('User', userSchema);
