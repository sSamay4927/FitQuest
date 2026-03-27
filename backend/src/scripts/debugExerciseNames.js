/**
 * Debug script — check exercise name mismatches
 * Usage: node src/scripts/debugExerciseNames.js
 */
const mongoose = require('mongoose');
const path = require('path');
const Exercise = require('../models/Exercise.model');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

async function debug() {
    await mongoose.connect(process.env.MONGO_URI);

    // Check exercises that the seed created (no gifUrl)
    const noGif = await Exercise.find({ gifUrl: null }).select('name').limit(20);
    console.log(`\n📋 Exercises WITHOUT gifUrl (${noGif.length} shown):`);
    noGif.forEach(e => console.log(`  - "${e.name}"`));

    // Check if there are similar exercises WITH gifUrl
    console.log('\n🔍 Searching for matching exercises WITH gifUrl...\n');
    for (const ex of noGif.slice(0, 10)) {
        // Search using first word
        const keyword = ex.name.split(/[\s-]+/)[0];
        const matches = await Exercise.find({
            name: { $regex: keyword, $options: 'i' },
            gifUrl: { $ne: null }
        }).select('name gifUrl').limit(3);

        if (matches.length > 0) {
            console.log(`  "${ex.name}" → possible matches:`);
            matches.forEach(m => console.log(`    ✅ "${m.name}" (has GIF)`));
        } else {
            console.log(`  "${ex.name}" → ❌ no matching exercise with GIF found`);
        }
    }

    // Count overall stats
    const total = await Exercise.countDocuments();
    const withGif = await Exercise.countDocuments({ gifUrl: { $ne: null } });
    const withoutGif = await Exercise.countDocuments({ $or: [{ gifUrl: null }, { gifUrl: '' }] });
    console.log(`\n📊 Total: ${total} | With GIF: ${withGif} | Without GIF: ${withoutGif}`);

    await mongoose.disconnect();
}

debug().catch(console.error);
