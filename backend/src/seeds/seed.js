/**
 * Main Seed Script
 * Seeds the database with initial data
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const mongoose = require('mongoose');
const logger = require('../utils/logger');

// Import models
const User = require('../models/User.model');
const Exercise = require('../models/Exercise.model');
const Workout = require('../models/Workout.model');

// Import seed data
const usersData = require('./users.seed');
const exercisesData = require('./exercises.seed');
const workoutsData = require('./workouts.seed');

const seedDatabase = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/fitquest');
        logger.info('🎮 Connected to MongoDB for seeding');

        // Clear existing data
        logger.info('🧹 Clearing existing data...');
        await User.deleteMany({});
        await Exercise.deleteMany({});
        await Workout.deleteMany({});
        logger.info('✅ Existing data cleared');

        // Seed Exercises
        logger.info('💪 Seeding exercises...');
        const createdExercises = await Exercise.insertMany(exercisesData);
        logger.info(`✅ Created ${createdExercises.length} exercises`);

        // Create exercise name to ID map
        const exerciseMap = {};
        createdExercises.forEach((ex) => {
            exerciseMap[ex.name] = ex._id;
        });

        // Seed Workouts (with exercise references)
        logger.info('🏋️ Seeding workouts...');
        const workoutsToCreate = workoutsData.map((workout) => {
            const exercises = workout.exercises.map((ex, index) => ({
                exercise: exerciseMap[ex.exerciseName],
                order: index + 1,
                sets: ex.sets,
                reps: ex.reps,
                duration: ex.duration,
                restBetweenSets: ex.restBetweenSets || 60,
                notes: ex.notes,
            })).filter((ex) => ex.exercise); // Filter out exercises that weren't found

            return {
                ...workout,
                exercises,
                isPublic: true,
                isTemplate: true,
            };
        });

        const createdWorkouts = await Workout.insertMany(workoutsToCreate);
        logger.info(`✅ Created ${createdWorkouts.length} workouts`);

        // Seed Users
        logger.info('👤 Seeding users...');
        for (const userData of usersData) {
            const user = new User(userData);
            await user.save(); // This will trigger the password hashing
        }
        logger.info(`✅ Created ${usersData.length} users`);

        // Summary
        logger.info('═══════════════════════════════════════════');
        logger.info('   🎮 DATABASE SEEDING COMPLETE! 🎮');
        logger.info('═══════════════════════════════════════════');
        logger.info(`   📊 Exercises: ${createdExercises.length}`);
        logger.info(`   🏋️ Workouts: ${createdWorkouts.length}`);
        logger.info(`   👤 Users: ${usersData.length}`);
        logger.info('═══════════════════════════════════════════');
        logger.info('   Demo Accounts:');
        logger.info('   - admin@fitquest.com / Admin123!');
        logger.info('   - warrior@fitquest.com / Demo123!');
        logger.info('   - ninja@fitquest.com / Demo123!');
        logger.info('   - monk@fitquest.com / Demo123!');
        logger.info('═══════════════════════════════════════════');

        // Close connection
        await mongoose.connection.close();
        logger.info('🎮 Seeding complete. Connection closed.');
        process.exit(0);
    } catch (error) {
        logger.error(`💀 Seeding failed: ${error.message}`);
        console.error(error);
        process.exit(1);
    }
};

// Run the seed script
seedDatabase();
