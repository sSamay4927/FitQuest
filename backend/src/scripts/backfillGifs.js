/**
 * Backfill Script — Match old seed exercises with ExerciseDB GIFs
 * Finds exercises without gifUrl and copies the GIF from matching ExerciseDB exercises
 *
 * Usage: node src/scripts/backfillGifs.js
 */
const mongoose = require('mongoose');
const path = require('path');
const Exercise = require('../models/Exercise.model');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Manual name mappings for known seed exercises → ExerciseDB names
// NOTE: These must match the EXACT exercise names in the DB (case-insensitive).
// ExerciseDB imports are Title Cased via importExerciseDB.js.
const MANUAL_MAP = {
    'Push-ups': 'push-up',
    'Bench Press': 'barbell bench press',
    'Dumbbell Flyes': 'dumbbell fly',
    'Incline Push-ups': 'incline push-up',
    'Diamond Push-ups': 'diamond push-up',
    'Pull-ups': 'pull-up',
    'Bent Over Rows': 'barbell bent over row',
    'Lat Pulldowns': 'cable lat pulldown',
    'Deadlift': 'barbell deadlift',
    'Overhead Press': 'barbell overhead press',
    'Lateral Raises': 'dumbbell lateral raise',
    'Face Pulls': 'cable face pull',
    'Bicep Curls': 'dumbbell bicep curl',
    'Tricep Dips': 'tricep dip',
    'Skull Crushers': 'barbell skull crusher',
    'Hammer Curls': 'dumbbell hammer curl',
    'Squats': 'barbell squat',
    'Lunges': 'dumbbell lunge',
    'Romanian Deadlift': 'barbell romanian deadlift',
    'Calf Raises': 'standing calf raise',
    'Glute Bridges': 'glute bridge',
    'Leg Press': 'sled leg press',
    'Plank': 'front plank',
    'Crunches': 'crunch',
    'Mountain Climbers': 'mountain climber',
    'Leg Raises': 'lying leg raise',
    'Running': 'stationary bike run',      // ExerciseDB doesn't have plain "running"
    'Jumping Jacks': 'box jumps',           // ExerciseDB doesn't have "jumping jack(s)"
    'High Knees': 'high knee',
    'Burpees': 'burpee',
    'Jump Rope': 'jump rope',
    'Cycling': 'cycle cross trainer',       // ExerciseDB names it differently
    'Box Jumps': 'box jump',
    'Battle Ropes': 'battle rope',
    'Yoga Sun Salutation': null,
    'Downward Dog': null,
    'Warrior Poses': null,
    'Hamstring Stretch': 'standing hamstring stretch',
    'Hip Flexor Stretch': 'hip flexor stretch',
    'Shoulder Stretch': 'shoulder stretch',
    'Foam Rolling': 'roller back stretch',  // ExerciseDB calls it "roller ..."
};


async function backfill() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Find all exercises without gifUrl
    const noGif = await Exercise.find({ $or: [{ gifUrl: null }, { gifUrl: '' }, { gifUrl: { $exists: false } }] })
        .select('name gifUrl');

    console.log(`📋 Found ${noGif.length} exercises without gifUrl\n`);

    let fixed = 0;
    let notFound = 0;

    for (const ex of noGif) {
        // Try manual mapping first
        const manualName = MANUAL_MAP[ex.name];

        let donor = null;

        if (manualName === null) {
            // Explicitly no match available
            console.log(`  ⏭️  "${ex.name}" — no equivalent in ExerciseDB`);
            notFound++;
            continue;
        }

        if (manualName) {
            // Find by manual mapping
            donor = await Exercise.findOne({
                name: { $regex: new RegExp(`^${manualName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
                gifUrl: { $ne: null }
            }).select('name gifUrl media instructions');
        }

        // Fuzzy fallback: search by keywords
        if (!donor) {
            const keywords = ex.name
                .replace(/[-_]/g, ' ')
                .split(/\s+/)
                .filter(w => w.length > 2);

            for (const kw of keywords) {
                donor = await Exercise.findOne({
                    _id: { $ne: ex._id },
                    name: { $regex: kw, $options: 'i' },
                    gifUrl: { $ne: null }
                }).select('name gifUrl media instructions');
                if (donor) break;
            }
        }

        if (donor) {
            await Exercise.updateOne(
                { _id: ex._id },
                {
                    $set: {
                        gifUrl: donor.gifUrl,
                        'media.gifUrl': donor.gifUrl,
                        'media.source': 'exercisedb',
                    }
                }
            );
            console.log(`  ✅ "${ex.name}" → copied GIF from "${donor.name}"`);
            fixed++;
        } else {
            console.log(`  ❌ "${ex.name}" → no match found`);
            notFound++;
        }
    }

    // Final stats
    const total = await Exercise.countDocuments();
    const withGif = await Exercise.countDocuments({ gifUrl: { $ne: null } });

    console.log('\n' + '='.repeat(50));
    console.log(`📊 Fixed: ${fixed} | Not found: ${notFound}`);
    console.log(`🎯 GIF Coverage: ${withGif}/${total} (${((withGif / total) * 100).toFixed(1)}%)`);

    await mongoose.disconnect();
    console.log('🏁 Done.');
}

backfill().catch(console.error);
