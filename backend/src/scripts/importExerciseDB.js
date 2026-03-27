/**
 * ExerciseDB Import Script
 * Fetches exercises + GIF URLs from ExerciseDB API (v1, free, open-source)
 * and upserts them into our MongoDB Exercise collection.
 *
 * Handles rate limiting by processing page-by-page and saving progress.
 * If interrupted, just run again — upserts are idempotent.
 *
 * Usage: node src/scripts/importExerciseDB.js
 */

const mongoose = require('mongoose');
const path = require('path');
const Exercise = require('../models/Exercise.model');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const API_BASE = 'https://exercisedb.dev/api/v1/exercises';

// Map ExerciseDB bodyParts → our category
const CATEGORY_MAP = {
    'back': 'strength', 'cardio': 'cardio', 'chest': 'strength',
    'lower arms': 'strength', 'lower legs': 'strength', 'neck': 'strength',
    'shoulders': 'strength', 'upper arms': 'strength', 'upper legs': 'strength',
    'waist': 'strength',
};

// Map ExerciseDB targetMuscles → our muscleGroup
const MUSCLE_MAP = {
    'abductors': 'glutes', 'abs': 'core', 'adductors': 'glutes',
    'biceps': 'biceps', 'calves': 'calves', 'cardiovascular system': 'full_body',
    'delts': 'shoulders', 'forearms': 'forearms', 'glutes': 'glutes',
    'hamstrings': 'hamstrings', 'lats': 'back', 'levator scapulae': 'back',
    'pectorals': 'chest', 'quads': 'quadriceps', 'serratus anterior': 'chest',
    'spine': 'core', 'traps': 'back', 'triceps': 'triceps', 'upper back': 'back',
};

// Map ExerciseDB equipments → our equipment enum
const EQUIPMENT_MAP = {
    'assisted': 'none', 'band': 'resistance_bands', 'barbell': 'barbell',
    'body weight': 'none', 'bosu ball': 'none', 'cable': 'cable_machine',
    'dumbbell': 'dumbbells', 'elliptical machine': 'cardio_machine',
    'ez barbell': 'barbell', 'hammer': 'dumbbells', 'kettlebell': 'kettlebell',
    'leverage machine': 'cable_machine', 'medicine ball': 'none',
    'olympic barbell': 'barbell', 'resistance band': 'resistance_bands',
    'roller': 'foam_roller', 'rope': 'cable_machine', 'skierg machine': 'cardio_machine',
    'sled machine': 'cable_machine', 'smith machine': 'barbell',
    'stability ball': 'none', 'stationary bike': 'cardio_machine',
    'stepmill machine': 'cardio_machine', 'tire': 'none', 'trap bar': 'barbell',
    'upper body ergometer': 'cardio_machine', 'weighted': 'dumbbells',
    'wheel roller': 'foam_roller',
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function mapExercise(exdb) {
    const bodyPart = (exdb.bodyParts || [])[0] || '';
    const target = (exdb.targetMuscles || [])[0] || '';
    const equip = (exdb.equipments || [])[0] || 'body weight';

    const category = CATEGORY_MAP[bodyPart] || 'strength';
    const primaryMuscle = MUSCLE_MAP[target] || 'full_body';
    const secondaryMuscles = (exdb.secondaryMuscles || [])
        .map(m => MUSCLE_MAP[m.toLowerCase()])
        .filter(Boolean);

    const muscleGroups = [...new Set([primaryMuscle, ...secondaryMuscles])];
    const equipment = [EQUIPMENT_MAP[equip] || 'none'];

    const instructions = (exdb.instructions || []).map((text, i) => ({
        step: i + 1,
        text: text.replace(/^Step:\d+\s*/i, '').trim(),
    }));

    return {
        name: exdb.name.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        description: `${exdb.name} targeting the ${target}. Body part: ${bodyPart}.`,
        category, muscleGroups, primaryMuscle,
        difficulty: 'beginner', equipment,
        exerciseType: category === 'cardio' ? 'duration' : 'reps',
        caloriesPerRep: 0.5, caloriesPerMinute: 5, xpPerSet: 10,
        gifUrl: exdb.gifUrl || null, videoUrl: null, thumbnailUrl: null,
        media: {
            gifUrl: exdb.gifUrl || null,
            source: 'exercisedb',
            sourceId: exdb.exerciseId,
            license: 'CC0',
        },
        instructions, tips: [], commonMistakes: [], safetyWarnings: [],
        isPublic: true,
    };
}

async function upsertBatch(exercises) {
    let created = 0, updated = 0, errors = 0;

    for (const exdb of exercises) {
        try {
            const mapped = mapExercise(exdb);
            const result = await Exercise.findOneAndUpdate(
                { name: { $regex: new RegExp(`^${mapped.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
                { $set: mapped },
                { upsert: true, new: true, setDefaultsOnInsert: true }
            );
            if (result.createdAt && result.updatedAt && result.createdAt.getTime() === result.updatedAt.getTime()) {
                created++;
            } else {
                updated++;
            }
        } catch (err) {
            errors++;
            if (errors <= 3) console.error(`    ❌ ${exdb.name}: ${err.message}`);
        }
    }

    return { created, updated, errors };
}

async function importExercises() {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fitquest');
    console.log('✅ Connected.\n');

    const LIMIT = 20; // Small batches to stay under rate limits
    const DELAY = 4000; // 4 seconds between API calls
    let offset = 0;
    let hasMore = true;
    let totalCreated = 0, totalUpdated = 0, totalErrors = 0;
    let consecutiveFailures = 0;

    console.log('📡 Fetching & importing exercises from ExerciseDB API...\n');

    while (hasMore) {
        const url = `${API_BASE}?limit=${LIMIT}&offset=${offset}`;

        try {
            const response = await fetch(url);

            if (response.status === 429) {
                consecutiveFailures++;
                if (consecutiveFailures >= 5) {
                    console.log(`\n⚠️  Hit hard rate limit after ${offset} exercises. Saving progress and stopping.`);
                    break;
                }
                const wait = consecutiveFailures * 10000; // 10s, 20s, 30s, 40s
                console.log(`  ⏳ Rate limited, waiting ${wait / 1000}s... (${consecutiveFailures}/5)`);
                await sleep(wait);
                continue; // Retry same offset
            }

            if (!response.ok) {
                throw new Error(`API returned ${response.status}`);
            }

            consecutiveFailures = 0;
            const json = await response.json();
            const exercises = json.data || [];

            if (exercises.length === 0) {
                hasMore = false;
                break;
            }

            // Import this batch immediately
            const result = await upsertBatch(exercises);
            totalCreated += result.created;
            totalUpdated += result.updated;
            totalErrors += result.errors;

            console.log(`  ✅ Page ${offset / LIMIT + 1}: imported ${exercises.length} exercises (${totalCreated + totalUpdated} total)`);

            if (exercises.length < LIMIT || !json.metadata?.nextPage) {
                hasMore = false;
            } else {
                offset += LIMIT;
                await sleep(DELAY);
            }
        } catch (err) {
            consecutiveFailures++;
            if (consecutiveFailures >= 5) {
                console.log(`\n⚠️  Too many errors. Saving progress and stopping.`);
                break;
            }
            console.error(`  ❌ Error at offset ${offset}: ${err.message}. Retrying...`);
            await sleep(10000);
        }
    }

    // Final stats
    const withGif = await Exercise.countDocuments({ gifUrl: { $ne: null } });
    const total = await Exercise.countDocuments();

    console.log('\n' + '='.repeat(50));
    console.log('📊 Import Summary:');
    console.log(`   ✅ Created: ${totalCreated}`);
    console.log(`   🔄 Updated: ${totalUpdated}`);
    console.log(`   ❌ Errors:  ${totalErrors}`);
    console.log(`\n🎯 GIF Coverage: ${withGif}/${total} exercises have demo GIFs (${((withGif / total) * 100).toFixed(1)}%)`);
    console.log('\n💡 If rate limited, run this script again to continue from where you left off.');
    console.log('🏁 Done.');

    await mongoose.disconnect();
}

importExercises().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
