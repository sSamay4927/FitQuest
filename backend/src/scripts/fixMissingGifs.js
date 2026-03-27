/**
 * Fix the wrong GIF URL assigned to Jumping Jacks.
 * Use "Star Jump (male)" GIF which is the same movement as jumping jacks.
 * Also fix Running and Cycling with better matches.
 */
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const Exercise = require('../models/Exercise.model');

const FIXES = {
    'Jumping Jacks': 'https://static.exercisedb.dev/media/HtfCpfi.gif',   // Star Jump (male) — same as jumping jacks
    'Running': 'https://static.exercisedb.dev/media/H1PESYI.gif',    // Stationary Bike Run
    'Cycling': 'https://static.exercisedb.dev/media/XSCHmiI.gif',    // Cycle Cross Trainer
    'Foam Rolling': 'https://static.exercisedb.dev/media/isofgzg.gif',    // Roller Back Stretch
};

async function fix() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected\n');

    for (const [name, gifUrl] of Object.entries(FIXES)) {
        const result = await Exercise.updateOne(
            { name: name },
            { $set: { gifUrl, 'media.gifUrl': gifUrl, 'media.source': 'exercisedb' } }
        );
        console.log(`  ${result.modifiedCount > 0 ? '✅' : '⏭️ '} "${name}" → ${gifUrl}`);
    }

    console.log('\n🏁 Done.');
    await mongoose.disconnect();
}

fix().catch(console.error);
